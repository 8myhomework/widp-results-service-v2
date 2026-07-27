import * as assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "node:test";
import { questionnaire } from "../../resources/questions/questionnaire_full.js";
import { scoreAssessment } from "../assessment-scoring/assessment-scoring";
import {
  ResultContentRepository,
  type StructuredContentRecord,
} from "../result-content/result-content-repository";
import {
  assembleStructuredResult,
  type ResultContentLookup,
} from "./result-assembler";

const score = scoreAssessment(
  questionnaire.map((question: { id: number }) => ({
    questionId: question.id,
    value: 1,
  }))
);
const dimensions = {
  language: "English",
  ageGroup: "Adult",
  gender: "Male",
  reportClass: "C",
} as const;

test("assembles exact content in canonical report order", () => {
  const content = ResultContentRepository.fromDirectory(
    path.resolve("generated", "content", "2.0.0")
  );
  const result = assembleStructuredResult(score, dimensions, content);

  assert.deepEqual(result.versions, {
    questionnaire: "1.0.0",
    scoring: "1.0.0",
    content: "2.0.0",
  });
  assert.equal(result.overview?.key, "SUPEAMCO");
  assert.deepEqual(
    result.areas.map((area) => ({
      area: area.score.area,
      introduction: area.introduction?.key,
      profile: area.profile?.key,
    })),
    [
      {
        area: "Social",
        introduction: "SUPEAMCIS",
        profile: "EAMCSIS",
      },
      {
        area: "Leadership",
        introduction: "SUPEAMCIL",
        profile: "EAMCLIS",
      },
      {
        area: "Relationship",
        introduction: "SUPEAMCIR",
        profile: "EAMCRIS",
      },
    ]
  );
});

test("preserves explicit nulls without fallback or borrowing", () => {
  const requestedKeys: string[] = [];
  const missingContent: ResultContentLookup = {
    getExact(key) {
      requestedKeys.push(key);
      return null;
    },
  };

  const result = assembleStructuredResult(score, dimensions, missingContent);

  assert.equal(result.overview, null);
  assert.ok(
    result.areas.every(
      (area) => area.introduction === null && area.profile === null
    )
  );
  assert.deepEqual(requestedKeys, [
    "SUPEAMCO",
    "SUPEAMCIS",
    "EAMCSIS",
    "SUPEAMCIL",
    "EAMCLIS",
    "SUPEAMCIR",
    "EAMCRIS",
  ]);
});

test("propagates repository integrity failures", () => {
  const corruptContent: ResultContentLookup = {
    getExact(): StructuredContentRecord | null {
      throw new Error("Structured content checksum changed");
    },
  };

  assert.throws(
    () => assembleStructuredResult(score, dimensions, corruptContent),
    /checksum changed/
  );
});
