import * as fs from "node:fs";
import * as path from "node:path";
import {
  AssetMigrationManifest,
  sha256,
} from "../asset-migration-manifest";
import { CatalogPlan } from "./catalog-plan";

type SourceBaselineOptions = {
  repositoryRoot: string;
  assetRoot: string;
  inventoryPath: string;
};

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
 * @param options - Trusted repository paths used for verification.
 * @returns Aggregate baseline checksum recorded by the inventory.
 * @throws {Error} When a source is added, removed, renamed, or changed.
 */
export function verifySourceBaseline(options: SourceBaselineOptions): string {
  const inventory = JSON.parse(
    fs.readFileSync(options.inventoryPath, "utf8")
  ) as {
    aggregateSha256: string;
    files: Array<{ path: string; sha256: string }>;
  };
  const actualPaths = listFiles(options.assetRoot)
    .map((absolutePath) =>
      path.relative(options.repositoryRoot, absolutePath).split(path.sep).join("/")
    )
    .sort();
  const expectedPaths = inventory.files.map((file) => file.path).sort();
  if (JSON.stringify(actualPaths) !== JSON.stringify(expectedPaths)) {
    throw new Error("Protected source asset paths differ from the baseline.");
  }
  for (const file of inventory.files) {
    const absolutePath = resolveContainedPath(options.repositoryRoot, file.path);
    if (sha256(fs.readFileSync(absolutePath)) !== file.sha256) {
      throw new Error(`Protected source asset changed: ${file.path}`);
    }
  }
  return inventory.aggregateSha256;
}

function serialize(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

/**
 * Produces the exact canonical content and metadata files for a catalog.
 *
 * @param plan - Validated in-memory catalog.
 * @param manifest - Approved source manifest.
 * @param sourceBaselineChecksum - Verified aggregate source checksum.
 * @returns Repository-relative output paths and their expected UTF-8 content.
 */
export function buildExpectedOutput(
  plan: CatalogPlan,
  manifest: AssetMigrationManifest,
  sourceBaselineChecksum: string
): Map<string, string> {
  const profileCount = plan.records.filter(
    (record) => record.kind === "area-profile"
  ).length;
  const output = new Map<string, string>();
  for (const record of plan.records) {
    const content = plan.files.get(record.path.toLowerCase());
    if (content === undefined) {
      throw new Error(`Missing planned content: ${record.path}`);
    }
    output.set(record.path, content);
  }
  output.set(
    "catalog-index.json",
    serialize({
      schemaVersion: 1,
      contentVersion: plan.contentVersion,
      catalogChecksum: plan.catalogChecksum,
      records: plan.records,
    })
  );
  output.set(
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
      supportingContentCount: plan.records.length - profileCount,
      redundantProvenanceCount: manifest.summary.dispositionCounts.redundant,
      excludedSourceCount: manifest.summary.dispositionCounts.excluded,
      unresolvedRecordCount: manifest.summary.unresolvedRecordCount,
    })
  );
  return output;
}

/** Verifies the exact file set and contents of a generated catalog. */
export function verifyOutputTree(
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

/** Writes a validated catalog plan beneath its trusted staging root. */
export function writeOutputTree(
  root: string,
  expected: Map<string, string>
): void {
  for (const [relativePath, content] of expected) {
    const absolutePath = resolveContainedPath(root, relativePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, content, "utf8");
  }
}
