import * as fs from "node:fs";
import * as path from "node:path";
import {
  AssetMigrationManifest,
  AssetMigrationRecord,
  ContentKind,
  normalizeSourceContent,
  sha256,
} from "./asset-migration-manifest";

export const CONTENT_VERSION = "1.0.0";

type SourceProvenance = {
  path: string;
  checksum: string;
  encoding: string;
  disposition: AssetMigrationRecord["disposition"];
  selected: boolean;
};

export type CatalogIndexRecord = {
  key: string;
  kind: Exclude<ContentKind, "non-content">;
  path: string;
  targetGender: AssetMigrationRecord["targetGender"];
  outputChecksum: string;
  sources: SourceProvenance[];
};

export type CatalogPlan = {
  contentVersion: string;
  catalogChecksum: string;
  files: Map<string, string>;
  records: CatalogIndexRecord[];
};

type SourceLoader = (relativePath: string) => Buffer;

const REPOSITORY_ROOT = path.resolve(process.cwd());
const ASSET_ROOT = path.join(REPOSITORY_ROOT, "src", "assets");
const MANIFEST_PATH = path.join(
  REPOSITORY_ROOT,
  "docs",
  "baselines",
  "asset-migration-manifest.json"
);
const SOURCE_INVENTORY_PATH = path.join(
  REPOSITORY_ROOT,
  "docs",
  "baselines",
  "source-asset-inventory.json"
);
const CATALOG_PARENT = path.join(REPOSITORY_ROOT, "generated", "content");
const CATALOG_ROOT = path.join(CATALOG_PARENT, CONTENT_VERSION);
const STAGING_ROOT = path.join(
  REPOSITORY_ROOT,
  "tmp",
  `content-catalog-${CONTENT_VERSION}`
);
const CHECK_MODE = process.argv.includes("--check");

/**
 * Resolves a manifest path beneath an approved root without permitting path
 * traversal or absolute-path injection.
 *
 * @param root - Absolute trusted directory.
 * @param relativePath - Slash-separated manifest path.
 * @returns Absolute path contained by `root`.
 * @throws {Error} When the path is absolute, empty, or escapes the root.
 */
export function resolveContainedPath(
  root: string,
  relativePath: string
): string {
  if (!relativePath || path.isAbsolute(relativePath)) {
    throw new Error(`Unsafe catalog path: ${JSON.stringify(relativePath)}`);
  }
  const normalizedRelative = relativePath.split("/").join(path.sep);
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(resolvedRoot, normalizedRelative);
  if (
    resolved !== resolvedRoot &&
    !resolved.startsWith(`${resolvedRoot}${path.sep}`)
  ) {
    throw new Error(`Catalog path escapes its root: ${relativePath}`);
  }
  return resolved;
}

function provenanceForKey(
  manifest: AssetMigrationManifest,
  canonicalKey: string
): SourceProvenance[] {
  return manifest.records
    .filter((record) => record.canonicalKey === canonicalKey)
    .map((record) => ({
      path: record.originalPath,
      checksum: record.sourceChecksum,
      encoding: record.detectedEncoding,
      disposition: record.disposition,
      selected: record.selectedForCatalog,
    }))
    .sort((left, right) => left.path.localeCompare(right.path, "en"));
}

/**
 * Compiles selected manifest records into a deterministic in-memory catalog.
 *
 * Every source checksum and normalized-content checksum is verified before a
 * file enters the plan. The function performs no filesystem writes.
 *
 * @param manifest - Approved schema-version 2 migration manifest.
 * @param loadSource - Trusted loader for repository-relative source paths.
 * @returns Canonical files, index records, and aggregate catalog checksum.
 * @throws {Error} For unresolved records, checksum drift, or key/path collisions.
 */
export function buildCatalogPlan(
  manifest: AssetMigrationManifest,
  loadSource: SourceLoader
): CatalogPlan {
  if (manifest.schemaVersion !== 2) {
    throw new Error(`Unsupported manifest schema: ${manifest.schemaVersion}`);
  }
  if (manifest.summary.unresolvedRecordCount !== 0) {
    throw new Error(
      `Manifest contains ${manifest.summary.unresolvedRecordCount} unresolved records.`
    );
  }

  const selected = manifest.records.filter(
    (record) => record.selectedForCatalog
  );
  if (selected.length !== manifest.summary.selectedRecordCount) {
    throw new Error("Manifest selected-record count does not match its summary.");
  }

  const files = new Map<string, string>();
  const keys = new Set<string>();
  const records: CatalogIndexRecord[] = [];

  for (const record of selected) {
    if (
      !record.canonicalKey ||
      !record.canonicalPath ||
      record.contentKind === "non-content"
    ) {
      throw new Error(`Selected record is incomplete: ${record.originalPath}`);
    }
    if (keys.has(record.canonicalKey)) {
      throw new Error(`Selected canonical key is duplicated: ${record.canonicalKey}`);
    }
    if (files.has(record.canonicalPath.toLowerCase())) {
      throw new Error(
        `Selected canonical path collides case-insensitively: ${record.canonicalPath}`
      );
    }

    const source = loadSource(record.originalPath);
    if (sha256(source) !== record.sourceChecksum) {
      throw new Error(`Source checksum changed: ${record.originalPath}`);
    }
    const compiledText = normalizeSourceContent(
      source,
      record.detectedEncoding
    );
    const outputChecksum = sha256(compiledText);
    if (outputChecksum !== record.normalizedContentChecksum) {
      throw new Error(`Normalized content changed: ${record.originalPath}`);
    }
    new TextDecoder("utf-8", { fatal: true }).decode(
      Buffer.from(compiledText, "utf8")
    );

    keys.add(record.canonicalKey);
    files.set(record.canonicalPath.toLowerCase(), compiledText);
    records.push({
      key: record.canonicalKey,
      kind: record.contentKind,
      path: record.canonicalPath,
      targetGender: record.targetGender,
      outputChecksum,
      sources: provenanceForKey(manifest, record.canonicalKey),
    });
  }

  records.sort((left, right) => left.key.localeCompare(right.key, "en"));
  const aggregate = records
    .map((record) => `${record.key}\0${record.path}\0${record.outputChecksum}\n`)
    .join("");

  return {
    contentVersion: CONTENT_VERSION,
    catalogChecksum: sha256(aggregate),
    files,
    records,
  };
}

function listFiles(directory: string): string[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name, "en"))
    .flatMap((entry) => {
      const absolutePath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(absolutePath) : [absolutePath];
    });
}

/**
 * Verifies every protected source path and checksum against the committed
 * baseline, including files not selected for the catalog.
 *
 * @returns Aggregate baseline checksum recorded by the inventory.
 * @throws {Error} When a source is added, removed, renamed, or changed.
 */
export function verifySourceBaseline(): string {
  const inventory = JSON.parse(fs.readFileSync(SOURCE_INVENTORY_PATH, "utf8")) as {
    aggregateSha256: string;
    files: Array<{ path: string; sha256: string }>;
  };
  const actualPaths = listFiles(ASSET_ROOT)
    .map((absolutePath) =>
      path.relative(REPOSITORY_ROOT, absolutePath).split(path.sep).join("/")
    )
    .sort();
  const expectedPaths = inventory.files.map((file) => file.path).sort();
  if (JSON.stringify(actualPaths) !== JSON.stringify(expectedPaths)) {
    throw new Error("Protected source asset paths differ from the baseline.");
  }
  for (const file of inventory.files) {
    const absolutePath = resolveContainedPath(REPOSITORY_ROOT, file.path);
    if (sha256(fs.readFileSync(absolutePath)) !== file.sha256) {
      throw new Error(`Protected source asset changed: ${file.path}`);
    }
  }
  return inventory.aggregateSha256;
}

function serialize(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function generatedMetadata(
  plan: CatalogPlan,
  manifest: AssetMigrationManifest,
  sourceBaselineChecksum: string
): Map<string, string> {
  const profileCount = plan.records.filter(
    (record) => record.kind === "area-profile"
  ).length;
  const supportingCount = plan.records.length - profileCount;
  const result = new Map<string, string>();
  result.set(
    "catalog-index.json",
    serialize({
      schemaVersion: 1,
      contentVersion: plan.contentVersion,
      catalogChecksum: plan.catalogChecksum,
      records: plan.records,
    })
  );
  result.set(
    "migration-log.json",
    serialize({
      schemaVersion: 1,
      contentVersion: plan.contentVersion,
      sourceRoot: manifest.sourceRoot,
      sourceBaselineChecksum,
      manifestSchemaVersion: manifest.schemaVersion,
      catalogChecksum: plan.catalogChecksum,
      sourceFileCount: manifest.summary.sourceFileCount,
      selectedRecordCount: plan.records.length,
      areaProfileCount: profileCount,
      supportingContentCount: supportingCount,
      redundantProvenanceCount: manifest.summary.dispositionCounts.redundant,
      excludedSourceCount: manifest.summary.dispositionCounts.excluded,
      unresolvedRecordCount: manifest.summary.unresolvedRecordCount,
    })
  );
  return result;
}

function expectedOutputFiles(
  plan: CatalogPlan,
  metadata: Map<string, string>
): Map<string, string> {
  const output = new Map<string, string>();
  for (const record of plan.records) {
    const content = plan.files.get(record.path.toLowerCase());
    if (content === undefined) throw new Error(`Missing planned content: ${record.path}`);
    output.set(record.path, content);
  }
  for (const [relativePath, content] of metadata) {
    output.set(relativePath, content);
  }
  return output;
}

function verifyOutputTree(
  root: string,
  expected: Map<string, string>
): void {
  const actualFiles = listFiles(root)
    .map((absolutePath) =>
      path.relative(root, absolutePath).split(path.sep).join("/")
    )
    .sort();
  const expectedFiles = [...expected.keys()].sort();
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedFiles)) {
    throw new Error("Staged catalog file list does not match the approved plan.");
  }
  for (const [relativePath, content] of expected) {
    const absolutePath = resolveContainedPath(root, relativePath);
    if (fs.readFileSync(absolutePath, "utf8") !== content) {
      throw new Error(`Staged catalog content differs: ${relativePath}`);
    }
  }
}

function writeOutputTree(root: string, expected: Map<string, string>): void {
  for (const [relativePath, content] of expected) {
    const absolutePath = resolveContainedPath(root, relativePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, content, "utf8");
  }
}

/**
 * Builds or verifies the immutable versioned catalog. A pre-existing version is
 * never overwritten; divergent output fails and requires a new content version.
 */
function main(): void {
  const sourceBaselineChecksum = verifySourceBaseline();
  const manifest = JSON.parse(
    fs.readFileSync(MANIFEST_PATH, "utf8")
  ) as AssetMigrationManifest;
  const plan = buildCatalogPlan(manifest, (relativePath) =>
    fs.readFileSync(resolveContainedPath(ASSET_ROOT, relativePath))
  );
  const metadata = generatedMetadata(plan, manifest, sourceBaselineChecksum);
  const expected = expectedOutputFiles(plan, metadata);

  if (CHECK_MODE || fs.existsSync(CATALOG_ROOT)) {
    verifyOutputTree(CATALOG_ROOT, expected);
    verifySourceBaseline();
    console.log(
      `Verified content catalog ${CONTENT_VERSION}: ${plan.records.length} records (${plan.catalogChecksum}).`
    );
    return;
  }

  const resolvedStaging = path.resolve(STAGING_ROOT);
  const resolvedTmp = path.resolve(REPOSITORY_ROOT, "tmp");
  if (!resolvedStaging.startsWith(`${resolvedTmp}${path.sep}`)) {
    throw new Error("Refusing to use a staging directory outside repository tmp.");
  }
  fs.rmSync(resolvedStaging, { recursive: true, force: true });
  fs.mkdirSync(resolvedStaging, { recursive: true });
  writeOutputTree(resolvedStaging, expected);
  verifyOutputTree(resolvedStaging, expected);
  verifySourceBaseline();

  fs.mkdirSync(CATALOG_PARENT, { recursive: true });
  fs.renameSync(resolvedStaging, CATALOG_ROOT);
  verifyOutputTree(CATALOG_ROOT, expected);
  console.log(
    `Staged content catalog ${CONTENT_VERSION}: ${plan.records.length} records (${plan.catalogChecksum}).`
  );
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
