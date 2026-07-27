import * as fs from "node:fs";
import * as path from "node:path";
import { sha256 } from "../../resources/results-data/tools/asset-migration-manifest";
import {
  ProfileContentBlock,
  assertProfileContentBlocks,
} from "../../resources/results-data/tools/content-normalizer/content-block-contract";

/** Approved structured result-content catalog version. */
export const STRUCTURED_CONTENT_VERSION = "2.0.0";
const CATALOG_CHECKSUM =
  "16f2e3aa85c25b402843c77e99197db5c2a3dac812cb6c162f3c7177c6f67248";

type CatalogIndexRecord = {
  key: string;
  kind: string;
  path: string;
  targetGender: string | null;
  outputChecksum: string;
  blockCount: number;
};

type CatalogIndex = {
  schemaVersion: number;
  contentVersion: string;
  catalogChecksum: string;
  records: CatalogIndexRecord[];
};

export type StructuredContentRecord = {
  schemaVersion: 1;
  contentVersion: string;
  key: string;
  kind: string;
  targetGender: string | null;
  source: {
    contentVersion: string;
    path: string;
    checksum: string;
  };
  blocks: ProfileContentBlock[];
};

type ContentLoader = (relativePath: string) => string;

function resolveIndexedPath(root: string, relativePath: string): string {
  if (!relativePath || path.isAbsolute(relativePath)) {
    throw new Error(`Unsafe structured catalog path: ${relativePath}`);
  }
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(
    resolvedRoot,
    relativePath.split("/").join(path.sep)
  );
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Structured catalog path escapes root: ${relativePath}`);
  }
  return resolved;
}

function validateContentRecord(
  value: unknown,
  indexed: CatalogIndexRecord
): StructuredContentRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Structured content is not an object: ${indexed.key}`);
  }
  const record = value as Record<string, unknown>;
  const source = record["source"];
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    throw new Error(`Structured content source is invalid: ${indexed.key}`);
  }
  if (
    record["schemaVersion"] !== 1 ||
    record["contentVersion"] !== STRUCTURED_CONTENT_VERSION ||
    record["key"] !== indexed.key ||
    record["kind"] !== indexed.kind ||
    record["targetGender"] !== indexed.targetGender
  ) {
    throw new Error(`Structured content metadata differs: ${indexed.key}`);
  }
  assertProfileContentBlocks(record["blocks"]);
  if (record["blocks"].length !== indexed.blockCount) {
    throw new Error(`Structured content block count differs: ${indexed.key}`);
  }
  return value as StructuredContentRecord;
}

/**
 * Provides checksum-verified exact-key access to the structured content catalog.
 *
 * Missing keys return `null` without path, suffix, language, gender, or
 * filename fallback. Catalog corruption and duplicate keys fail closed.
 */
export class ResultContentRepository {
  private readonly recordsByKey: ReadonlyMap<string, CatalogIndexRecord>;
  private readonly cache = new Map<string, StructuredContentRecord>();

  constructor(
    index: CatalogIndex,
    private readonly loadContent: ContentLoader
  ) {
    if (
      index.schemaVersion !== 1 ||
      index.contentVersion !== STRUCTURED_CONTENT_VERSION ||
      index.catalogChecksum !== CATALOG_CHECKSUM
    ) {
      throw new Error("Structured catalog index is not the approved version.");
    }
    const records = new Map<string, CatalogIndexRecord>();
    for (const record of index.records) {
      if (records.has(record.key)) {
        throw new Error(`Duplicate structured catalog key: ${record.key}`);
      }
      records.set(record.key, record);
    }
    if (records.size !== 1276) {
      throw new Error(`Unexpected structured catalog size: ${records.size}`);
    }
    this.recordsByKey = records;
  }

  /**
   * Loads the approved catalog from a trusted directory.
   *
   * @param catalogRoot - Absolute or repository-relative `2.0.0` directory.
   * @returns Checksum-verifying exact content repository.
   */
  static fromDirectory(catalogRoot: string): ResultContentRepository {
    const root = path.resolve(catalogRoot);
    const indexPath = resolveIndexedPath(root, "catalog-index.json");
    const index = JSON.parse(fs.readFileSync(indexPath, "utf8")) as CatalogIndex;
    return new ResultContentRepository(index, (relativePath) =>
      fs.readFileSync(resolveIndexedPath(root, relativePath), "utf8")
    );
  }

  /**
   * Resolves one case-sensitive canonical key without fallback.
   *
   * @param key - Exact profile or supporting-content key.
   * @returns A defensive copy of the record, or `null` when absent.
   */
  getExact(key: string): StructuredContentRecord | null {
    const indexed = this.recordsByKey.get(key);
    if (!indexed) return null;

    let record = this.cache.get(key);
    if (!record) {
      const serialized = this.loadContent(indexed.path);
      if (sha256(serialized) !== indexed.outputChecksum) {
        throw new Error(`Structured content checksum changed: ${indexed.key}`);
      }
      record = validateContentRecord(JSON.parse(serialized), indexed);
      this.cache.set(key, record);
    }
    return structuredClone(record);
  }
}
