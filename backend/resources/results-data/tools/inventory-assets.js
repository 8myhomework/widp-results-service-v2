const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const REPOSITORY_ROOT = path.resolve(__dirname, "../../../..");
const ASSET_ROOT = path.join(REPOSITORY_ROOT, "src", "assets");
const BASELINE_DIRECTORY = path.join(REPOSITORY_ROOT, "docs", "baselines");
const INVENTORY_PATH = path.join(
  BASELINE_DIRECTORY,
  "source-asset-inventory.json"
);
const SUMMARY_PATH = path.join(
  BASELINE_DIRECTORY,
  "source-asset-inventory.md"
);
const CHECK_MODE = process.argv.includes("--check");

/**
 * Converts an absolute path into a stable, slash-separated repository path.
 *
 * @param {string} absolutePath Path contained by the repository.
 * @returns {string} Repository-relative path suitable for hashing and manifests.
 */
function toRepositoryPath(absolutePath) {
  return path.relative(REPOSITORY_ROOT, absolutePath).split(path.sep).join("/");
}

/**
 * Recursively lists files in deterministic name order without modifying them.
 *
 * @param {string} directory Directory to inspect.
 * @returns {string[]} Absolute file paths.
 */
function listFiles(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name, "en"))
    .flatMap((entry) => {
      const absolutePath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(absolutePath) : [absolutePath];
    });
}

/**
 * Tests whether bytes decode as strict UTF-8.
 *
 * @param {Buffer} buffer File content.
 * @returns {boolean} Whether decoding succeeds without replacement characters.
 */
function isValidUtf8(buffer) {
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Conservatively identifies BOM-marked Unicode, strict UTF-8, or unknown
 * single-byte content. This does not attempt to diagnose historical mojibake.
 *
 * @param {Buffer} buffer File content.
 * @returns {"utf-8-bom"|"utf-16le-bom"|"utf-16be-bom"|"utf-8"|"unknown-single-byte"} Detected encoding class.
 */
function detectEncoding(buffer) {
  if (buffer.length >= 3 && buffer.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))) {
    return "utf-8-bom";
  }
  if (buffer.length >= 2 && buffer.subarray(0, 2).equals(Buffer.from([0xff, 0xfe]))) {
    return "utf-16le-bom";
  }
  if (buffer.length >= 2 && buffer.subarray(0, 2).equals(Buffer.from([0xfe, 0xff]))) {
    return "utf-16be-bom";
  }
  if (isValidUtf8(buffer)) {
    return "utf-8";
  }
  return "unknown-single-byte";
}

/**
 * Calculates the content fingerprint used by the immutable asset baseline.
 *
 * @param {Buffer|string} buffer Content to hash.
 * @returns {string} Lowercase hexadecimal SHA-256 digest.
 */
function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function increment(counter, key) {
  counter[key] = (counter[key] || 0) + 1;
}

function countByPathSegment(entries, allowedValues) {
  const counts = {};
  for (const entry of entries) {
    const segments = entry.path.split("/");
    const value = allowedValues.find((candidate) => segments.includes(candidate));
    increment(counts, value || "Unclassified");
  }
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * Builds the deterministic source-asset inventory entirely in memory.
 *
 * The aggregate hash covers both paths and content hashes, so additions,
 * removals, renames, and byte changes are all observable.
 *
 * @returns {object} Inventory document ready for deterministic serialization.
 * @throws {Error} When the configured asset root does not exist.
 */
function buildInventory() {
  if (!fs.existsSync(ASSET_ROOT)) {
    throw new Error(`Asset root does not exist: ${ASSET_ROOT}`);
  }

  const entries = listFiles(ASSET_ROOT).map((absolutePath) => {
    const content = fs.readFileSync(absolutePath);
    return {
      path: toRepositoryPath(absolutePath),
      bytes: content.length,
      encoding: detectEncoding(content),
      sha256: sha256(content),
    };
  });

  entries.sort((left, right) => left.path.localeCompare(right.path, "en"));

  const aggregateHash = crypto.createHash("sha256");
  for (const entry of entries) {
    aggregateHash.update(entry.path, "utf8");
    aggregateHash.update("\0", "utf8");
    aggregateHash.update(entry.sha256, "ascii");
    aggregateHash.update("\n", "utf8");
  }

  const encodings = {};
  const extensions = {};
  for (const entry of entries) {
    increment(encodings, entry.encoding);
    increment(extensions, path.posix.extname(entry.path).toLowerCase() || "[none]");
  }

  return {
    schemaVersion: 1,
    algorithm: "sha256",
    root: "src/assets",
    aggregateSha256: aggregateHash.digest("hex"),
    summary: {
      fileCount: entries.length,
      totalBytes: entries.reduce((total, entry) => total + entry.bytes, 0),
      encodings: Object.fromEntries(Object.entries(encodings).sort()),
      extensions: Object.fromEntries(Object.entries(extensions).sort()),
      classes: countByPathSegment(entries, ["ClassA", "ClassC"]),
      languages: countByPathSegment(entries, ["English", "Portuguese", "Spanish"]),
      ageGroups: countByPathSegment(entries, ["Adult", "Youth"]),
      genders: countByPathSegment(entries, ["Female", "Male"]),
    },
    files: entries,
  };
}

function renderTable(values) {
  return Object.entries(values)
    .map(([key, count]) => `| ${key} | ${count} |`)
    .join("\n");
}

/**
 * Renders the review-friendly Markdown companion to the JSON inventory.
 *
 * @param {object} inventory Generated inventory document.
 * @returns {string} Deterministic Markdown summary.
 */
function renderSummary(inventory) {
  const summary = inventory.summary;
  return `# Source Asset Inventory Baseline

This report is generated by \`npm run inventory:assets\`. The inventory is read-only with respect to \`src/assets\`; it records the exact bytes currently present so later normalization work can prove that protected source content was not lost or silently changed.

## Baseline Identity

| Property | Value |
| --- | --- |
| Schema version | ${inventory.schemaVersion} |
| Hash algorithm | ${inventory.algorithm} |
| Asset root | \`${inventory.root}\` |
| Files | ${summary.fileCount} |
| Total bytes | ${summary.totalBytes} |
| Aggregate SHA-256 | \`${inventory.aggregateSha256}\` |

The aggregate checksum includes each repository-relative path and its content checksum. It therefore changes when a file is added, removed, renamed, or modified.

## Detected Encodings

| Encoding | Files |
| --- | ---: |
${renderTable(summary.encodings)}

Encoding detection is deliberately conservative. A file reported as \`utf-8\` is byte-valid UTF-8; that does not prove its displayed text is free of historical mojibake. \`unknown-single-byte\` means the bytes are not valid UTF-8 and no BOM identifies a Unicode encoding.

## File Extensions

| Extension | Files |
| --- | ---: |
${renderTable(summary.extensions)}

## Path Coverage

### Classes

| Class | Files |
| --- | ---: |
${renderTable(summary.classes)}

### Languages

| Language | Files |
| --- | ---: |
${renderTable(summary.languages)}

### Age Groups

| Age group | Files |
| --- | ---: |
${renderTable(summary.ageGroups)}

### Genders

| Gender | Files |
| --- | ---: |
${renderTable(summary.genders)}

\`Unclassified\` records are expected for shared overview or category-introduction assets whose paths do not contain every profile dimension. They remain part of the protected baseline.

## Verification

Run \`npm run inventory:assets:check\` to recalculate the inventory in memory and fail if either generated baseline file differs. The check never rewrites the baseline.
`;
}

function serializeInventory(inventory) {
  return `${JSON.stringify(inventory, null, 2)}\n`;
}

/**
 * Verifies one generated baseline without writing to disk.
 *
 * @param {string} filePath Baseline file to verify.
 * @param {string} expectedContent Deterministically regenerated content.
 * @throws {Error} When the baseline is missing or stale.
 */
function assertMatches(filePath, expectedContent) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Baseline file is missing: ${toRepositoryPath(filePath)}`);
  }
  const actualContent = fs.readFileSync(filePath, "utf8");
  if (actualContent !== expectedContent) {
    throw new Error(
      `Baseline is stale: ${toRepositoryPath(filePath)}. Run npm run inventory:assets and review the changes.`
    );
  }
}

/**
 * Generates baseline reports or verifies them when invoked with `--check`.
 *
 * This function never writes within `src/assets`. Normal mode writes only the
 * generated files under `docs/baselines`; check mode performs no writes.
 */
function main() {
  const inventory = buildInventory();
  const inventoryContent = serializeInventory(inventory);
  const summaryContent = renderSummary(inventory);

  if (CHECK_MODE) {
    assertMatches(INVENTORY_PATH, inventoryContent);
    assertMatches(SUMMARY_PATH, summaryContent);
    console.log(
      `Verified ${inventory.summary.fileCount} source assets (${inventory.aggregateSha256}).`
    );
    return;
  }

  fs.mkdirSync(BASELINE_DIRECTORY, { recursive: true });
  fs.writeFileSync(INVENTORY_PATH, inventoryContent, "utf8");
  fs.writeFileSync(SUMMARY_PATH, summaryContent, "utf8");
  console.log(
    `Inventoried ${inventory.summary.fileCount} source assets (${inventory.aggregateSha256}).`
  );
  console.log(`Wrote ${toRepositoryPath(INVENTORY_PATH)}.`);
  console.log(`Wrote ${toRepositoryPath(SUMMARY_PATH)}.`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
