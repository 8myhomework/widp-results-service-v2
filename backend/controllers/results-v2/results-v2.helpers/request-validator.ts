import {
  AGE_GROUPS,
  GENDERS,
  LANGUAGES,
  REPORT_CLASSES,
  type AgeGroup,
  type Gender,
  type Language,
  type ReportClass,
} from "../../../domain/widp-domain";
import type { AssessmentAnswer } from "../../../services/assessment-scoring/assessment-scoring";

/** Response representations recognized by the versioned results endpoint. */
export type ResultsResponseFormat = "json" | "html";

/** Strict request accepted by `POST /api/v2/results`. */
export type ResultsV2Request = {
  language: Language;
  ageGroup: AgeGroup;
  gender: Gender;
  reportClass: ReportClass;
  responseFormat: ResultsResponseFormat;
  answers: readonly AssessmentAnswer[];
};

/** Safe request-validation error that does not retain assessment answers. */
export class ResultsV2RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResultsV2RequestValidationError";
  }
}

const REQUEST_FIELDS = [
  "language",
  "ageGroup",
  "gender",
  "reportClass",
  "responseFormat",
  "answers",
] as const;

function includes<T extends string>(
  allowed: readonly T[],
  value: unknown
): value is T {
  return typeof value === "string" && allowed.includes(value as T);
}

/**
 * Validates the top-level versioned result request using controlled allowlists.
 *
 * Answer-level validation remains owned by the scoring service. Unknown
 * top-level properties are rejected to prevent callers from supplying trusted
 * scoring, tenant, authorization, or content-selection metadata.
 *
 * @param input - Untrusted Express request body.
 * @returns Strictly shaped selection dimensions, response format, and answers.
 * @throws {ResultsV2RequestValidationError} When the body or a dimension is invalid.
 */
export function validateResultsV2Request(input: unknown): ResultsV2Request {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ResultsV2RequestValidationError(
      "Request body must be a JSON object."
    );
  }
  const candidate = input as Record<string, unknown>;
  const suppliedFields = Object.keys(candidate);
  if (
    suppliedFields.length !== REQUEST_FIELDS.length ||
    suppliedFields.some(
      (field) => !REQUEST_FIELDS.includes(field as (typeof REQUEST_FIELDS)[number])
    )
  ) {
    throw new ResultsV2RequestValidationError(
      "Request body fields do not match the versioned contract."
    );
  }
  if (!includes(LANGUAGES, candidate["language"])) {
    throw new ResultsV2RequestValidationError("Unsupported language.");
  }
  if (!includes(AGE_GROUPS, candidate["ageGroup"])) {
    throw new ResultsV2RequestValidationError("Unsupported age group.");
  }
  if (!includes(GENDERS, candidate["gender"])) {
    throw new ResultsV2RequestValidationError("Unsupported gender.");
  }
  if (!includes(REPORT_CLASSES, candidate["reportClass"])) {
    throw new ResultsV2RequestValidationError("Unsupported report class.");
  }
  if (!includes(["json", "html"] as const, candidate["responseFormat"])) {
    throw new ResultsV2RequestValidationError("Unsupported response format.");
  }
  if (!Array.isArray(candidate["answers"])) {
    throw new ResultsV2RequestValidationError("Answers must be an array.");
  }

  return {
    language: candidate["language"],
    ageGroup: candidate["ageGroup"],
    gender: candidate["gender"],
    reportClass: candidate["reportClass"],
    responseFormat: candidate["responseFormat"],
    answers: candidate["answers"] as AssessmentAnswer[],
  };
}
