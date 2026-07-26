import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { resolveContainedPath } from "../stage-content-catalog-helpers/catalog-files";
import {
  SOURCE_CATALOG_CHECKSUM,
  SOURCE_CONTENT_VERSION,
  STRUCTURED_CONTENT_VERSION,
  TextCatalogIndex,
  buildStructuredCatalogPlan,
  buildStructuredOutput,
} from "./structured-catalog-plan";

const REPOSITORY_ROOT = path.resolve(process.cwd());
const SOURCE_ROOT = path.join(
  REPOSITORY_ROOT,
  "generated",
  "content",
  SOURCE_CONTENT_VERSION
);
const sourceIndex = JSON.parse(
  fs.readFileSync(path.join(SOURCE_ROOT, "catalog-index.json"), "utf8")
) as TextCatalogIndex;

function buildPlan() {
  return buildStructuredCatalogPlan(sourceIndex, (relativePath) =>
    fs.readFileSync(resolveContainedPath(SOURCE_ROOT, relativePath), "utf8")
  );
}

test("builds every structured record with deterministic metadata", () => {
  const plan = buildPlan();
  const output = buildStructuredOutput(plan);

  assert.equal(plan.contentVersion, STRUCTURED_CONTENT_VERSION);
  assert.equal(plan.sourceCatalogChecksum, SOURCE_CATALOG_CHECKSUM);
  assert.equal(plan.records.length, 1276);
  assert.equal(plan.emptyRecordCount, 2);
  assert.equal(plan.mergedSectionCount, 1205);
  assert.equal(output.size, 1278);
  assert.equal(new Set(plan.records.map((record) => record.key)).size, 1276);
  assert.equal(
    new Set(plan.records.map((record) => record.path.toLowerCase())).size,
    1276
  );
  assert.ok(plan.records.every((record) => record.path.endsWith(".json")));
  assert.ok(plan.blockCount > 0);
});

test("emits strict JSON content without legacy markup", () => {
  const plan = buildPlan();
  for (const record of plan.records) {
    const serialized = plan.files.get(record.path.toLowerCase());
    assert.ok(serialized);
    const content = JSON.parse(serialized) as {
      blocks: Array<{
        headline: string;
        paragraph: string;
        attributes: string[];
      }>;
    };
    assert.equal(content.blocks.length, record.blockCount);
    assert.ok(!/<\/?[a-z][^>]*>/i.test(serialized));
    assert.ok(!serialized.includes("\uFFFD"));
  }
});

test("fails closed when source catalog content drifts", () => {
  assert.throws(
    () => buildStructuredCatalogPlan(sourceIndex, () => "changed"),
    /checksum changed/
  );
});

test("rejects an unapproved source catalog checksum", () => {
  const changed = { ...sourceIndex, catalogChecksum: "0".repeat(64) };
  assert.throws(
    () => buildStructuredCatalogPlan(changed, () => ""),
    /not the approved baseline/
  );
});
