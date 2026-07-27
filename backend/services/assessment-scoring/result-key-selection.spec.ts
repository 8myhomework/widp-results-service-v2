import * as assert from "node:assert/strict";
import { test } from "node:test";
import { WidpDomainValidationError } from "../../domain/widp-domain";
import { questionnaire } from "../../resources/questions/questionnaire_full.js";
import { scoreAssessment } from "./assessment-scoring";
import {
  buildAreaResultSelections,
  type ResultSelectionDimensions,
} from "./result-key-selection";

const assessmentScore = scoreAssessment(
  questionnaire.map((question: { id: number }) => ({
    questionId: question.id,
    value: 1,
  }))
);

test("builds exact keys in canonical Area order", () => {
  const selections = buildAreaResultSelections(assessmentScore, {
    language: "English",
    ageGroup: "Adult",
    gender: "Male",
    reportClass: "A",
  });

  assert.deepEqual(
    selections.map((selection) => selection.canonicalKey),
    ["EAMASIS", "EAMALIS", "EAMARIS"]
  );
});

test("fails closed instead of inferring an unsupported dimension", () => {
  const invalidDimensions = {
    language: "English",
    ageGroup: "Adult",
    gender: "Neutral",
    reportClass: "A",
  } as unknown as ResultSelectionDimensions;

  assert.throws(
    () => buildAreaResultSelections(assessmentScore, invalidDimensions),
    WidpDomainValidationError
  );
});
