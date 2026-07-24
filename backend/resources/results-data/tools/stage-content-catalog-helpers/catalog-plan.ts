import {
  AssetMigrationManifest,
  AssetMigrationRecord,
  ContentKind,
  normalizeSourceContent,
  sha256,
} from "../asset-migration-manifest";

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
 * @throws {Error} For unresolved records, checksum drift, or collisions.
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
