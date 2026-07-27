import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  questionScoringAssignments,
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

test("pins nine questions to each approved Area and Region scale", () => {
  assert.deepEqual(questionScoringAssignments, {
    S: {
      DEM: [2, 6, 11, 15, 17, 20, 22, 24, 29],
      DES: [9, 21, 23, 26, 42, 50, 51, 56, 57],
    },
    L: {
      DEM: [5, 7, 12, 18, 25, 28, 34, 36, 45],
      DES: [10, 16, 19, 27, 39, 41, 46, 49, 52],
    },
    R: {
      DEM: [3, 8, 13, 35, 37, 43, 47, 53, 55],
      DES: [1, 4, 14, 30, 38, 40, 44, 48, 54],
    },
  });

  for (const behaviorArea of ["S", "L", "R"]) {
    for (const region of ["DEM", "DES"]) {
      assert.equal(
        questionnaire.filter(
          (question: { behaviorArea: string; region: string }) =>
            question.behaviorArea === behaviorArea && question.region === region
        ).length,
        9
      );
    }
  }
});
