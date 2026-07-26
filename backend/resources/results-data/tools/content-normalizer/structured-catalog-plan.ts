import { sha256 } from "../asset-migration-manifest";
import { ProfileContentBlock } from "./content-block-contract";
import { parseLegacyContent } from "./legacy-content-parser";
import { assertNarrativeParity } from "./narrative-parity";
import { applyStructuralRepairs } from "./structural-repairs";

export const SOURCE_CONTENT_VERSION = "1.0.0";
export const STRUCTURED_CONTENT_VERSION = "2.0.0";
export const SOURCE_CATALOG_CHECKSUM =
  "5c7a3438356edc67110a8f8e20d2b2793a4d9da09f85b39a89ac5524811a255b";

type TextCatalogRecord = {
  key: string;
  kind: string;
  path: string;
  targetGender: string | null;
  outputChecksum: string;
};

export type TextCatalogIndex = {
  schemaVersion: number;
  contentVersion: string;
  catalogChecksum: string;
  records: TextCatalogRecord[];
};

export type StructuredCatalogIndexRecord = {
  key: string;
  kind: string;
  path: string;
  targetGender: string | null;
  sourcePath: string;
  sourceChecksum: string;
  outputChecksum: string;
  blockCount: number;
};

export type StructuredCatalogPlan = {
  contentVersion: string;
  sourceCatalogChecksum: string;
  catalogChecksum: string;
  files: Map<string, string>;
  records: StructuredCatalogIndexRecord[];
  blockCount: number;
  emptyRecordCount: number;
  mergedSectionCount: number;
};

type SourceLoader = (relativePath: string) => string;

function serialize(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function structuredPath(sourcePath: string): string {
  if (!sourcePath.endsWith(".txt")) {
    throw new Error(`Structured source path must end in .txt: ${sourcePath}`);
  }
  return `${sourcePath.slice(0, -4)}.json`;
}

/**
 * Compiles the immutable text catalog into deterministic structured JSON.
 *
 * Every source checksum, strict block shape, and lexical narrative sequence is
 * verified before a record enters the plan.
 *
 * @param index - Validated text-catalog index.
 * @param loadSource - Trusted loader for text-catalog relative paths.
 * @returns Structured files, index records, counts, and aggregate checksum.
 */
export function buildStructuredCatalogPlan(
  index: TextCatalogIndex,
  loadSource: SourceLoader
): StructuredCatalogPlan {
  if (index.schemaVersion !== 1) {
    throw new Error(`Unsupported text catalog schema: ${index.schemaVersion}`);
  }
  if (index.contentVersion !== SOURCE_CONTENT_VERSION) {
    throw new Error(`Unsupported source content version: ${index.contentVersion}`);
  }
  if (index.catalogChecksum !== SOURCE_CATALOG_CHECKSUM) {
    throw new Error("Source catalog checksum is not the approved baseline.");
  }
  if (index.records.length !== 1276) {
    throw new Error(`Unexpected source record count: ${index.records.length}`);
  }

  const files = new Map<string, string>();
  const keys = new Set<string>();
  const records: StructuredCatalogIndexRecord[] = [];
  let blockCount = 0;
  let emptyRecordCount = 0;
  let mergedSectionCount = 0;

  for (const record of index.records) {
    if (keys.has(record.key)) {
      throw new Error(`Duplicate source catalog key: ${record.key}`);
    }
    const source = loadSource(record.path);
    if (sha256(source) !== record.outputChecksum) {
      throw new Error(`Text catalog checksum changed: ${record.path}`);
    }

    const parsed = parseLegacyContent(source);
    const blocks = applyStructuralRepairs(parsed);
    assertNarrativeParity(source, blocks);
    const outputPath = structuredPath(record.path);
    const content = serialize({
      schemaVersion: 1,
      contentVersion: STRUCTURED_CONTENT_VERSION,
      key: record.key,
      kind: record.kind,
      targetGender: record.targetGender,
      source: {
        contentVersion: SOURCE_CONTENT_VERSION,
        path: record.path,
        checksum: record.outputChecksum,
      },
      blocks,
    });
    const outputChecksum = sha256(content);

    if (files.has(outputPath.toLowerCase())) {
      throw new Error(`Structured output path collision: ${outputPath}`);
    }
    keys.add(record.key);
    files.set(outputPath.toLowerCase(), content);
    records.push({
      key: record.key,
      kind: record.kind,
      path: outputPath,
      targetGender: record.targetGender,
      sourcePath: record.path,
      sourceChecksum: record.outputChecksum,
      outputChecksum,
      blockCount: blocks.length,
    });
    blockCount += blocks.length;
    if (blocks.length === 0) emptyRecordCount += 1;
    mergedSectionCount += parsed.length - blocks.length;
  }

  records.sort((left, right) => left.key.localeCompare(right.key, "en"));
  const aggregate = records
    .map((record) => `${record.key}\0${record.path}\0${record.outputChecksum}\n`)
    .join("");

  return {
    contentVersion: STRUCTURED_CONTENT_VERSION,
    sourceCatalogChecksum: index.catalogChecksum,
    catalogChecksum: sha256(aggregate),
    files,
    records,
    blockCount,
    emptyRecordCount,
    mergedSectionCount,
  };
}

/**
 * Adds deterministic index and migration metadata to a structured plan.
 *
 * @param plan - Validated structured catalog plan.
 * @returns Exact relative output paths and UTF-8 JSON contents.
 */
export function buildStructuredOutput(
  plan: StructuredCatalogPlan
): Map<string, string> {
  const output = new Map<string, string>();
  for (const record of plan.records) {
    const content = plan.files.get(record.path.toLowerCase());
    if (content === undefined) {
      throw new Error(`Missing structured content: ${record.path}`);
    }
    output.set(record.path, content);
  }
  output.set(
    "catalog-index.json",
    serialize({
      schemaVersion: 1,
      contentVersion: plan.contentVersion,
      sourceContentVersion: SOURCE_CONTENT_VERSION,
      sourceCatalogChecksum: plan.sourceCatalogChecksum,
      catalogChecksum: plan.catalogChecksum,
      records: plan.records,
    })
  );
  output.set(
    "migration-log.json",
    serialize({
      schemaVersion: 1,
      contentVersion: plan.contentVersion,
      sourceContentVersion: SOURCE_CONTENT_VERSION,
      sourceCatalogChecksum: plan.sourceCatalogChecksum,
      catalogChecksum: plan.catalogChecksum,
      recordCount: plan.records.length,
      blockCount: plan.blockCount,
      emptyRecordCount: plan.emptyRecordCount,
      mergedSectionCount: plan.mergedSectionCount,
      narrativeParityVerified: true,
    })
  );
  return output;
}
