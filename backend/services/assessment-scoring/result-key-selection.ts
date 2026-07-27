import {
  buildCanonicalResultKey,
  type AgeGroup,
  type Gender,
  type Language,
  type ReportClass,
  type TemperamentAssetCode,
} from "../../domain/widp-domain";
import type { AreaScore, AssessmentScore } from "./assessment-scoring";

/** Request dimensions shared by all three Area Profile selections. */
export type ResultSelectionDimensions = {
  language: Language;
  ageGroup: AgeGroup;
  gender: Gender;
  reportClass: ReportClass;
};

/** Classified Area score paired with its exact canonical content key. */
export type AreaResultSelection = {
  score: AreaScore;
  canonicalKey: string;
};

/**
 * Builds exact content-selection keys for a scored assessment.
 *
 * No fallback dimensions are inferred. The backend domain builder validates
 * every supplied dimension and preserves ordered temperament asset codes.
 *
 * @param assessmentScore - Canonically ordered output from `scoreAssessment`.
 * @param dimensions - Explicit Language, Age Group, Gender, and Report Class.
 * @returns Three keyed selections in the score result's assembly order.
 * @throws {WidpDomainValidationError} When any selection dimension is invalid.
 */
export function buildAreaResultSelections(
  assessmentScore: AssessmentScore,
  dimensions: ResultSelectionDimensions
): readonly AreaResultSelection[] {
  return assessmentScore.areas.map((score) => ({
    score,
    canonicalKey: buildCanonicalResultKey({
      ...dimensions,
      area: score.area,
      temperamentCode:
        score.classification.assetCode as TemperamentAssetCode,
    }),
  }));
}
