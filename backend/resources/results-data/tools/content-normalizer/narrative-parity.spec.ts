import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { parseLegacyContent } from "./legacy-content-parser";
import {
  assertNarrativeParity,
  blockNarrativeTokens,
  sourceNarrativeTokens,
} from "./narrative-parity";

test("treats legacy markup and structural punctuation as formatting", () => {
  const source =
    "<p>STRENGTHS:</p><p>1. First trait.<br>2. Second trait.</p>";
  const blocks = parseLegacyContent(source);

  assert.deepEqual(sourceNarrativeTokens(source), [
    "STRENGTHS",
    "1",
    "First",
    "trait",
    "2",
    "Second",
    "trait",
  ]);
  assert.deepEqual(blockNarrativeTokens(blocks), sourceNarrativeTokens(source));
  assert.doesNotThrow(() => assertNarrativeParity(source, blocks));
});

test("detects missing, added, reordered, and rewritten narrative", () => {
  const source = "<p>Original narrative text.</p>";

  assert.throws(
    () =>
      assertNarrativeParity(source, [
        { headline: "", paragraph: "Original text.", attributes: [] },
      ]),
    /token 1/
  );
  assert.throws(
    () =>
      assertNarrativeParity(source, [
        {
          headline: "",
          paragraph: "Original added narrative text.",
          attributes: [],
        },
      ]),
    /token 1/
  );
  assert.throws(
    () =>
      assertNarrativeParity(source, [
        { headline: "", paragraph: "Narrative Original text.", attributes: [] },
      ]),
    /token 0/
  );
  assert.throws(
    () =>
      assertNarrativeParity(source, [
        { headline: "", paragraph: "Original rewritten text.", attributes: [] },
      ]),
    /token 1/
  );
});

test("preserves entity text and approved empty content", () => {
  const source = "<p>One &amp; two.</p>";
  assert.doesNotThrow(() =>
    assertNarrativeParity(source, parseLegacyContent(source))
  );
  assert.doesNotThrow(() => assertNarrativeParity("", []));
});

test("proves narrative parity for all selected catalog records", () => {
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
  for (const record of index.records) {
    const source = fs.readFileSync(
      path.join(catalogRoot, ...record.path.split("/")),
      "utf8"
    );
    assert.doesNotThrow(
      () => assertNarrativeParity(source, parseLegacyContent(source)),
      `Narrative changed for ${record.key}`
    );
  }
});
