import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { assertProfileContentBlocks } from "./content-block-contract";
import { parseLegacyContent } from "./legacy-content-parser";
import { assertNarrativeParity } from "./narrative-parity";
import { applyStructuralRepairs } from "./structural-repairs";

test("combines a Portuguese summary heading with its numbered attributes", () => {
  const source =
    "<p>Sumário de fraquezas POTENCIAIS:</p>" +
    "<p>1. Primeira.<br>2. Segunda.</p>";
  const parsed = parseLegacyContent(source);

  assert.deepEqual(applyStructuralRepairs(parsed), [
    {
      headline: "Sumário de fraquezas POTENCIAIS",
      paragraph: "",
      attributes: ["1. Primeira.", "2. Segunda."],
    },
  ]);
});

test("combines equivalent Class C characteristic sections", () => {
  const source =
    "<p>KEY CHARACTERISTICS:</p>" +
    "<p>1. Independent.<br>2. Determined.</p>";

  assert.deepEqual(applyStructuralRepairs(parseLegacyContent(source)), [
    {
      headline: "KEY CHARACTERISTICS",
      paragraph: "",
      attributes: ["1. Independent.", "2. Determined."],
    },
  ]);
});

test("does not merge headings with prose or unrelated lists", () => {
  const blocks = [
    { headline: "HEADING", paragraph: "", attributes: [] },
    { headline: "", paragraph: "Prose.", attributes: [] },
    { headline: "", paragraph: "", attributes: ["1. Separate."] },
  ];

  assert.deepEqual(applyStructuralRepairs(blocks), blocks);
  assert.notStrictEqual(applyStructuralRepairs(blocks), blocks);
});

test("repairs all catalog records without changing narrative", () => {
  const repositoryRoot = path.resolve(process.cwd());
  const catalogRoot = path.join(
    repositoryRoot,
    "generated",
    "content",
    "1.0.0"
  );
  const index = JSON.parse(
    fs.readFileSync(path.join(catalogRoot, "catalog-index.json"), "utf8")
  ) as { records: Array<{ key: string; path: string }> };

  assert.equal(index.records.length, 1276);
  let mergedSectionCount = 0;
  let affectedRecordCount = 0;
  for (const record of index.records) {
    const source = fs.readFileSync(
      path.join(catalogRoot, ...record.path.split("/")),
      "utf8"
    );
    const parsed = parseLegacyContent(source);
    const repaired = applyStructuralRepairs(parsed);
    const mergedForRecord = parsed.length - repaired.length;
    mergedSectionCount += mergedForRecord;
    if (mergedForRecord > 0) affectedRecordCount += 1;

    assert.doesNotThrow(
      () => assertProfileContentBlocks(repaired),
      `Invalid repaired blocks for ${record.key}`
    );
    assert.doesNotThrow(
      () => assertNarrativeParity(source, repaired),
      `Narrative changed during repair for ${record.key}`
    );
  }

  assert.equal(mergedSectionCount, 1205);
  assert.equal(affectedRecordCount, 613);
});
