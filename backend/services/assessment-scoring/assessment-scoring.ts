import {
  AREAS,
  AREA_CODES,
  classificationForScore,
  type Area,
  type WidpClassification,
} from "../../domain/widp-domain";
import { questionnaire } from "../../resources/questions/questionnaire_full.js";

/** Question IDs that are required for completion but never affect an Area total. */
export const PLACEBO_QUESTION_IDS = [31, 32, 33, 58, 59, 60] as const;

/** Minimal, untrusted answer shape accepted by the backend scoring boundary. */
export type AssessmentAnswer = {
  questionId: number;
  value: number;
};

/** Canonical score and classification produced for one WIDP Area. */
export type AreaScore = {
  area: Area;
  rawTotal: number;
  boundedTotal: number;
  pair: string;
  demonstrated: number;
  desired: number;
  classification: WidpClassification;
};

/** Reproducible scoring result in canonical Social, Leadership, Relationship order. */
export type AssessmentScore = {
  answers: readonly AssessmentAnswer[];
  areas: readonly AreaScore[];
};

/** Stable reasons callers can map to generic API validation responses. */
export type AssessmentScoringErrorCode =
  | "INVALID_ANSWERS"
  | "INVALID_ANSWER"
  | "DUPLICATE_ANSWER"
  | "UNKNOWN_QUESTION"
  | "MISSING_ANSWER";

/** Error raised when an assessment submission violates the canonical contract. */
export class AssessmentScoringValidationError extends Error {
  constructor(
    public readonly code: AssessmentScoringErrorCode,
    message: string
  ) {
    super(message);
    this.name = "AssessmentScoringValidationError";
  }
}

type QuestionMetadata = {
  id: number;
  behaviorArea: "L" | "S" | "R" | null;
};

const QUESTIONS = questionnaire as readonly QuestionMetadata[];
const QUESTION_BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));
const AREA_BY_CODE = new Map(
  AREAS.map((area) => [AREA_CODES[area], area] as const)
);

/**
 * Clamps an aggregate Area total and parses its two positional score digits.
 *
 * Region metadata does not create separate subtotals: the first digit is
 * Demonstrated and the second is Desired.
 *
 * @param rawTotal - Integer aggregate for one Area.
 * @returns The bounded total, two-character pair, and positional digits.
 * @throws {AssessmentScoringValidationError} When the total is not an integer.
 */
export function toScorePair(rawTotal: number): Omit<
  AreaScore,
  "area" | "rawTotal" | "classification"
> {
  if (!Number.isInteger(rawTotal)) {
    throw new AssessmentScoringValidationError(
      "INVALID_ANSWER",
      "Area total must be an integer."
    );
  }

  const boundedTotal = Math.max(0, Math.min(99, rawTotal));
  const pair = boundedTotal.toString().padStart(2, "0");
  return {
    boundedTotal,
    pair,
    demonstrated: Number(pair[0]),
    desired: Number(pair[1]),
  };
}

/**
 * Validates and scores one complete canonical WIDP questionnaire submission.
 *
 * Answer Area and Region data are never accepted from the caller. Question IDs
 * are joined to the backend-owned questionnaire, and all 60 unique answers are
 * retained while the six placebo answers contribute zero.
 *
 * @param input - Unknown request-boundary value expected to contain 60 answers.
 * @returns Validated answers and three classified Area scores in assembly order.
 * @throws {AssessmentScoringValidationError} For malformed, duplicate, unknown,
 * missing, or out-of-range answers.
 */
export function scoreAssessment(input: unknown): AssessmentScore {
  if (!Array.isArray(input) || input.length !== QUESTIONS.length) {
    throw new AssessmentScoringValidationError(
      "INVALID_ANSWERS",
      `Exactly ${QUESTIONS.length} answers are required.`
    );
  }

  const answers: AssessmentAnswer[] = [];
  const seenQuestionIds = new Set<number>();
  const rawTotals = new Map<Area, number>(
    AREAS.map((area) => [area, 0] as const)
  );

  for (const candidate of input) {
    const answer = validateAnswer(candidate);
    if (seenQuestionIds.has(answer.questionId)) {
      throw new AssessmentScoringValidationError(
        "DUPLICATE_ANSWER",
        `Question ${answer.questionId} was answered more than once.`
      );
    }

    const question = QUESTION_BY_ID.get(answer.questionId);
    if (!question) {
      throw new AssessmentScoringValidationError(
        "UNKNOWN_QUESTION",
        `Question ${answer.questionId} is not in this questionnaire version.`
      );
    }

    seenQuestionIds.add(answer.questionId);
    answers.push(answer);
    if (question.behaviorArea !== null) {
      const area = AREA_BY_CODE.get(question.behaviorArea);
      if (!area) {
        throw new AssessmentScoringValidationError(
          "INVALID_ANSWERS",
          `Question ${question.id} has unsupported scoring metadata.`
        );
      }
      rawTotals.set(area, (rawTotals.get(area) ?? 0) + answer.value);
    }
  }

  const missingQuestion = QUESTIONS.find(
    (question) => !seenQuestionIds.has(question.id)
  );
  if (missingQuestion) {
    throw new AssessmentScoringValidationError(
      "MISSING_ANSWER",
      `Question ${missingQuestion.id} requires an answer.`
    );
  }

  return {
    answers,
    areas: AREAS.map((area) => {
      const rawTotal = rawTotals.get(area) ?? 0;
      const scorePair = toScorePair(rawTotal);
      return {
        area,
        rawTotal,
        ...scorePair,
        classification: classificationForScore(scorePair.boundedTotal),
      };
    }),
  };
}

function validateAnswer(candidate: unknown): AssessmentAnswer {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    throw new AssessmentScoringValidationError(
      "INVALID_ANSWER",
      "Each answer must be an object."
    );
  }

  const value = candidate as Record<string, unknown>;
  if (
    !Number.isInteger(value["questionId"]) ||
    !Number.isInteger(value["value"]) ||
    (value["value"] as number) < 1 ||
    (value["value"] as number) > 6
  ) {
    throw new AssessmentScoringValidationError(
      "INVALID_ANSWER",
      "Each answer requires an integer questionId and a value from 1 through 6."
    );
  }

  return {
    questionId: value["questionId"] as number,
    value: value["value"] as number,
  };
}
