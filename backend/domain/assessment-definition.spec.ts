import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  questionnaire,
  questionnaireVersion,
} from "../resources/questions/questionnaire_full.js";

test("pins a versioned canonical 60-question assessment", () => {
  assert.equal(questionnaireVersion, "1.0.0");
  assert.equal(questionnaire.length, 60);
  assert.deepEqual(
    questionnaire.map((question: { id: number }) => question.id),
    Array.from({ length: 60 }, (_, index) => index + 1)
  );
});

test("validates question answer and scoring metadata", () => {
  for (const question of questionnaire) {
    assert.equal(question.type, "select");
    assert.deepEqual(question.options, [1, 2, 3, 4, 5, 6]);
    assert.ok(["L", "S", "R", null].includes(question.behaviorArea));
    assert.ok(["DEM", "DES", null].includes(question.region));
    assert.equal(
      question.behaviorArea === null,
      question.region === null,
      `Question ${question.id} has partial scoring metadata.`
    );
  }
});

test("requires and identifies all six non-scoring placebo questions", () => {
  const placeboIds = questionnaire
    .filter(
      (question: { behaviorArea: string | null }) =>
        question.behaviorArea === null
    )
    .map((question: { id: number }) => question.id);

  assert.deepEqual(placeboIds, [31, 32, 33, 58, 59, 60]);
});
