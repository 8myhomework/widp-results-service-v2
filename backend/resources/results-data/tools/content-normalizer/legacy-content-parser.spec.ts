import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { assertProfileContentBlocks } from "./content-block-contract";
import { parseLegacyContent } from "./legacy-content-parser";

test("parses a headline and paragraph from legacy breaks", () => {
  assert.deepEqual(
    parseLegacyContent("<p>SOCIAL NEEDS:<br />Narrative text.</p>"),
    [
      {
        headline: "SOCIAL NEEDS",
        paragraph: "Narrative text.",
        attributes: [],
      },
    ]
  );
});

test("converts numbered lines to attributes", () => {
  assert.deepEqual(
    parseLegacyContent("<p>STRENGTHS:</p><p>1. First.<br>2. Second.</p>"),
    [
      { headline: "STRENGTHS", paragraph: "", attributes: [] },
      {
        headline: "",
        paragraph: "",
        attributes: ["1. First.", "2. Second."],
      },
    ]
  );
});

test("tolerates independently unbalanced paragraph boundaries", () => {
  assert.deepEqual(
    parseLegacyContent("</p>EMOTIONAL ORIENTATION:<br>Stable narrative.</p>"),
    [
      {
        headline: "EMOTIONAL ORIENTATION",
        paragraph: "Stable narrative.",
        attributes: [],
      },
    ]
  );
});

test("decodes safe entities and rejects unsupported markup", () => {
  assert.deepEqual(parseLegacyContent("<p>One &amp; two.</p>"), [
    { headline: "", paragraph: "One & two.", attributes: [] },
  ]);
  assert.throws(
    () => parseLegacyContent("<script>alert(1)</script>"),
    /Unsupported legacy markup/
  );
});

test("preserves an intentionally empty source as an empty block array", () => {
  assert.deepEqual(parseLegacyContent(""), []);
});

test("converts dotted profile lines to attributes", () => {
  assert.deepEqual(
    parseLegacyContent(
      "<p>Social Profile..........first<br>Leadership Profile..........second</p>"
    ),
    [
      {
        headline: "",
        paragraph: "",
        attributes: [
          "Social Profile: first",
          "Leadership Profile: second",
        ],
      },
    ]
  );
});

test("parses every pinned characterization input into strict blocks", () => {
  const repositoryRoot = path.resolve(process.cwd());
  const fixture = JSON.parse(
    fs.readFileSync(
      path.join(
        repositoryRoot,
        "docs",
        "baselines",
        "phase-5-content-characterization.json"
      ),
      "utf8"
    )
  ) as {
    matrix: Array<{ path: string }>;
    parserCases: Array<{ path: string }>;
  };

  for (const record of [...fixture.matrix, ...fixture.parserCases]) {
    const source = fs.readFileSync(
      path.join(
        repositoryRoot,
        "generated",
        "content",
        "1.0.0",
        ...record.path.split("/")
      ),
      "utf8"
    );
    const blocks = parseLegacyContent(source);
    assert.ok(blocks.length > 0, `No blocks parsed for ${record.path}`);
    assert.doesNotThrow(() => assertProfileContentBlocks(blocks));
  }
});

test("parses every selected catalog record and preserves approved empty sources", () => {
  const repositoryRoot = path.resolve(process.cwd());
  const catalogRoot = path.join(
    repositoryRoot,
    "generated",
    "content",
    "1.0.0"
  );
  const index = JSON.parse(
    fs.readFileSync(path.join(catalogRoot, "catalog-index.json"), "utf8")
  ) as {
    records: Array<{ key: string; path: string; outputChecksum: string }>;
  };

  assert.equal(index.records.length, 1276);
  const emptyKeys = new Set<string>();
  for (const record of index.records) {
    const source = fs.readFileSync(
      path.join(catalogRoot, ...record.path.split("/")),
      "utf8"
    );
    const blocks = parseLegacyContent(source);
    if (source === "") {
      emptyKeys.add(record.key);
      assert.deepEqual(blocks, []);
    } else {
      assert.ok(blocks.length > 0, `No blocks parsed for ${record.key}`);
    }
    assert.doesNotThrow(
      () => assertProfileContentBlocks(blocks),
      `Invalid blocks parsed for ${record.key}`
    );
  }
  assert.deepEqual([...emptyKeys].sort(), ["EYFCLSP", "EYFCSMC"]);
});
