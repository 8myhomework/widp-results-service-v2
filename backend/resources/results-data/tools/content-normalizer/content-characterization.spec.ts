import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { sha256 } from "../asset-migration-manifest";
import { resolveContainedPath } from "../stage-content-catalog-helpers/catalog-files";
import {
  AGE_GROUPS,
  GENDERS,
  LANGUAGES,
  REPORT_CLASSES,
  parseCanonicalResultKey,
} from "../../../../../src/app/data/widp-domain";

type FixtureRecord = {
  key: string;
  path: string;
  checksum: string;
};

type CharacterizationFixture = {
  schemaVersion: number;
  contentVersion: string;
  matrixProfile: { area: string; temperamentCode: string };
  matrix: FixtureRecord[];
  parserCases: Array<
    FixtureRecord & { kind: string; traits: string[] }
  >;
};

const REPOSITORY_ROOT = path.resolve(process.cwd());
const CATALOG_ROOT = path.join(REPOSITORY_ROOT, "generated", "content", "1.0.0");
const fixture = JSON.parse(
  fs.readFileSync(
    path.join(
      REPOSITORY_ROOT,
      "docs",
      "baselines",
      "phase-5-content-characterization.json"
    ),
    "utf8"
  )
) as CharacterizationFixture;
const catalogIndex = JSON.parse(
  fs.readFileSync(path.join(CATALOG_ROOT, "catalog-index.json"), "utf8")
) as {
  contentVersion: string;
  records: Array<{
    key: string;
    path: string;
    kind: string;
    outputChecksum: string;
  }>;
};

test("covers every supported language, age, gender, and class combination", () => {
  assert.equal(fixture.schemaVersion, 1);
  assert.equal(fixture.contentVersion, catalogIndex.contentVersion);
  assert.equal(fixture.matrix.length, 24);

  const combinations = new Set(
    fixture.matrix.map((record) => {
      const dimensions = parseCanonicalResultKey(record.key);
      assert.equal(dimensions.area, fixture.matrixProfile.area);
      assert.equal(
        dimensions.temperamentCode,
        fixture.matrixProfile.temperamentCode
      );
      return [
        dimensions.language,
        dimensions.ageGroup,
        dimensions.gender,
        dimensions.reportClass,
      ].join("|");
    })
  );

  for (const language of LANGUAGES) {
    for (const age of AGE_GROUPS) {
      for (const gender of GENDERS) {
        for (const reportClass of REPORT_CLASSES) {
          assert.ok(
            combinations.has([language, age, gender, reportClass].join("|")),
            `Missing characterization combination: ${language}/${age}/${gender}/${reportClass}`
          );
        }
      }
    }
  }
});

test("pins fixture paths and bytes to the approved catalog index", () => {
  for (const record of [...fixture.matrix, ...fixture.parserCases]) {
    const indexed = catalogIndex.records.find((item) => item.key === record.key);
    assert.ok(indexed, `Catalog index is missing ${record.key}`);
    assert.equal(indexed.path, record.path);
    assert.equal(indexed.outputChecksum, record.checksum);

    const absolutePath = resolveContainedPath(CATALOG_ROOT, record.path);
    assert.equal(sha256(fs.readFileSync(absolutePath)), record.checksum);
  }
});

test("pins representative malformed and special parser inputs", () => {
  const cases = new Map(
    fixture.parserCases.map((record) => [record.key, record])
  );
  assert.deepEqual(cases.get("EAFALP")?.traits, [
    "unbalanced-paragraph-tags",
  ]);
  assert.deepEqual(cases.get("EYFARSC")?.traits, [
    "unbalanced-paragraph-tags",
  ]);
  assert.ok(cases.get("SUPEAMCO")?.traits.includes("dotted-profile-summary"));
  assert.ok(cases.get("SUPPAFCIS")?.traits.includes("portuguese"));

  for (const key of ["EAFALP", "EYFARSC"]) {
    const record = cases.get(key);
    assert.ok(record);
    const content = fs.readFileSync(
      resolveContainedPath(CATALOG_ROOT, record.path),
      "utf8"
    );
    const opening = content.match(/<p\b/gi)?.length ?? 0;
    const closing = content.match(/<\/p>/gi)?.length ?? 0;
    assert.notEqual(opening, closing);
  }

  const dotted = cases.get("SUPEAMCO");
  assert.ok(dotted);
  assert.match(
    fs.readFileSync(resolveContainedPath(CATALOG_ROOT, dotted.path), "utf8"),
    /\.{5,}/
  );
});
