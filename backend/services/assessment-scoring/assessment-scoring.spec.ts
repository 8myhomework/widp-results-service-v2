import * as assert from "node:assert/strict";
import { test } from "node:test";
import { questionnaire } from "../../resources/questions/questionnaire_full.js";
import {
  AssessmentScoringValidationError,
  PLACEBO_QUESTION_IDS,
  scoreAssessment,
  toScorePair,
  type AssessmentAnswer,
} from "./assessment-scoring";

const answersWithValue = (value: number): AssessmentAnswer[] =>
  questionnaire.map((question: { id: number }) => ({
    questionId: question.id,
    value,
  }));

test("scores canonical questionnaire metadata in assembly order", () => {
  const result = scoreAssessment(answersWithValue(1));

  assert.deepEqual(
    result.areas.map((area) => area.area),
    ["Social", "Leadership", "Relationship"]
  );
  assert.deepEqual(
    result.areas.map(({ rawTotal, pair, demonstrated, desired }) => ({
      rawTotal,
      pair,
      demonstrated,
      desired,
    })),
    [
      { rawTotal: 18, pair: "18", demonstrated: 1, desired: 8 },
      { rawTotal: 18, pair: "18", demonstrated: 1, desired: 8 },
      { rawTotal: 18, pair: "18", demonstrated: 1, desired: 8 },
    ]
  );
  assert.ok(result.areas.every((area) => area.classification.assetCode === "IS"));
});

test("retains placebo answers without adding them to Area totals", () => {
  const baseline = answersWithValue(1);
  const changedPlacebos = baseline.map((answer) => ({
    ...answer,
    value: PLACEBO_QUESTION_IDS.includes(
      answer.questionId as (typeof PLACEBO_QUESTION_IDS)[number]
    )
      ? 6
      : answer.value,
  }));

  const baselineResult = scoreAssessment(baseline);
  const changedResult = scoreAssessment(changedPlacebos);

  assert.deepEqual(changedResult.areas, baselineResult.areas);
  assert.equal(
    changedResult.answers.filter((answer) => answer.value === 6).length,
    PLACEBO_QUESTION_IDS.length
  );
});

test("clamps and positionally parses score-pair boundaries", () => {
  assert.deepEqual(toScorePair(0), {
    boundedTotal: 0,
    pair: "00",
    demonstrated: 0,
    desired: 0,
  });
  assert.deepEqual(toScorePair(7), {
    boundedTotal: 7,
    pair: "07",
    demonstrated: 0,
    desired: 7,
  });
  assert.deepEqual(toScorePair(30), {
    boundedTotal: 30,
    pair: "30",
    demonstrated: 3,
    desired: 0,
  });
  assert.deepEqual(toScorePair(108), {
    boundedTotal: 99,
    pair: "99",
    demonstrated: 9,
    desired: 9,
  });
});

test("caps valid maximum-value Area totals before classification", () => {
  const result = scoreAssessment(answersWithValue(6));
  assert.ok(
    result.areas.every(
      (area) =>
        area.rawTotal === 108 &&
        area.boundedTotal === 99 &&
        area.classification.assetCode === "SC"
    )
  );
});

test("rejects incomplete answer collections", () => {
  assert.throws(
    () => scoreAssessment(answersWithValue(1).slice(0, -1)),
    (error: unknown) =>
      error instanceof AssessmentScoringValidationError &&
      error.code === "INVALID_ANSWERS"
  );
});

test("rejects duplicate IDs even when the answer count is 60", () => {
  const answers = answersWithValue(1);
  answers[59] = { questionId: 1, value: 1 };
  assert.throws(
    () => scoreAssessment(answers),
    (error: unknown) =>
      error instanceof AssessmentScoringValidationError &&
      error.code === "DUPLICATE_ANSWER"
  );
});

test("rejects unknown question IDs", () => {
  const answers = answersWithValue(1);
  answers[59] = { questionId: 999, value: 1 };
  assert.throws(
    () => scoreAssessment(answers),
    (error: unknown) =>
      error instanceof AssessmentScoringValidationError &&
      error.code === "UNKNOWN_QUESTION"
  );
});

test("rejects values outside the canonical six-point scale", () => {
  const answers = answersWithValue(1);
  answers[0] = { questionId: 1, value: 7 };
  assert.throws(
    () => scoreAssessment(answers),
    (error: unknown) =>
      error instanceof AssessmentScoringValidationError &&
      error.code === "INVALID_ANSWER"
  );
});

test("rejects caller-supplied legacy metadata in place of a question ID", () => {
  const legacyAnswers = answersWithValue(1).map(({ value }) => ({
    value,
    behaviorArea: "S",
  }));
  assert.throws(
    () => scoreAssessment(legacyAnswers),
    (error: unknown) =>
      error instanceof AssessmentScoringValidationError &&
      error.code === "INVALID_ANSWER"
  );
});
