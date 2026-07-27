import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import {
  AGE_GROUPS,
  AREAS,
  GENDERS,
  LANGUAGES,
  REPORT_CLASSES,
  SCORING_VERSION,
  WIDP_CLASSIFICATIONS,
  assessmentOptions,
  buildCanonicalResultKey,
  buildSupportingContentKey,
  classificationForScore,
  parseCanonicalResultKey,
} from "./widp-domain";

test("owns every controlled assessment dimension on the backend", () => {
  assert.deepEqual(LANGUAGES, ["English", "Spanish", "Portuguese"]);
  assert.deepEqual(AGE_GROUPS, ["Adult", "Youth"]);
  assert.deepEqual(GENDERS, ["Male", "Female"]);
  assert.deepEqual(REPORT_CLASSES, ["A", "C"]);
  assert.deepEqual(AREAS, ["Social", "Leadership", "Relationship"]);
  assert.equal(SCORING_VERSION, "1.0.0");
  assert.deepEqual(assessmentOptions.ageRanges, ["Youth", "Adult"]);
});

test("classifies every bounded score exactly once", () => {
  assert.equal(WIDP_CLASSIFICATIONS.length, 17);
  const occurrences = new Map<number, number>();
  for (const classification of WIDP_CLASSIFICATIONS) {
    for (const score of classification.ranges) {
      occurrences.set(score, (occurrences.get(score) ?? 0) + 1);
    }
  }
  for (let score = 0; score <= 99; score += 1) {
    assert.equal(occurrences.get(score), 1, `Score ${score} is not unique.`);
    assert.ok(classificationForScore(score));
  }
});

test("stores classification labels as valid Unicode without mojibake", () => {
  const labels = WIDP_CLASSIFICATIONS.map(
    (classification) => classification.displayName
  );
  assert.ok(labels.includes("Phlegmatic–Introverted Sanguine"));
  assert.ok(labels.includes("Introverted Sanguine–Phlegmatic"));
  assert.ok(labels.every((label) => !/[ÃÂâ�]/u.test(label)));
});

test("round-trips canonical keys through backend-owned rules", () => {
  const key = buildCanonicalResultKey({
    language: "English",
    ageGroup: "Adult",
    gender: "Male",
    reportClass: "A",
    area: "Social",
    temperamentCode: "C",
  });
  assert.equal(key, "EAMASC");
  assert.deepEqual(parseCanonicalResultKey(key), {
    language: "English",
    ageGroup: "Adult",
    gender: "Male",
    reportClass: "A",
    area: "Social",
    temperamentCode: "C",
  });
});

test("builds exact overview and Area introduction keys", () => {
  const dimensions = {
    language: "English",
    ageGroup: "Adult",
    gender: "Male",
    reportClass: "C",
  } as const;
  assert.equal(
    buildSupportingContentKey({ ...dimensions, kind: "overview" }),
    "SUPEAMCO"
  );
  assert.equal(
    buildSupportingContentKey({
      ...dimensions,
      kind: "area-introduction",
      area: "Social",
    }),
    "SUPEAMCIS"
  );
  assert.throws(
    () =>
      buildSupportingContentKey({
        ...dimensions,
        kind: "area-introduction",
      }),
    /Unsupported area/
  );
});

test("prevents production backend modules from importing frontend application data", () => {
  const backendRoot = path.resolve(process.cwd(), "backend");
  const sourceFiles = (directory: string): string[] =>
    fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const absolutePath = path.join(directory, entry.name);
      return entry.isDirectory()
        ? sourceFiles(absolutePath)
        : /\.(?:js|ts)$/.test(entry.name) && !entry.name.endsWith(".spec.ts")
          ? [absolutePath]
          : [];
    });

  const violations = sourceFiles(backendRoot).filter((sourcePath) =>
    /from\s+["'][^"']*src\/app/i.test(
      fs.readFileSync(sourcePath, "utf8").replace(/\\/g, "/")
    )
  );
  assert.deepEqual(violations, []);
});
