import {
  SCORING_VERSION,
  buildSupportingContentKey,
} from "../../domain/widp-domain";
import { questionnaireVersion } from "../../resources/questions/questionnaire_full.js";
import type { AssessmentScore, AreaScore } from "../assessment-scoring/assessment-scoring";
import {
  buildAreaResultSelections,
  type ResultSelectionDimensions,
} from "../assessment-scoring/result-key-selection";
import {
  STRUCTURED_CONTENT_VERSION,
  type StructuredContentRecord,
} from "../result-content/result-content-repository";

/** Minimal exact-key repository contract required by result assembly. */
export type ResultContentLookup = {
  getExact(key: string): StructuredContentRecord | null;
};

/** One classified Area with its optional introduction and exact profile content. */
export type AssembledAreaResult = {
  score: AreaScore;
  canonicalKey: string;
  introduction: StructuredContentRecord | null;
  profile: StructuredContentRecord | null;
};

/** Internal structured result from which JSON and HTML responses will be rendered. */
export type AssembledAssessmentResult = {
  schemaVersion: 2;
  versions: {
    questionnaire: string;
    scoring: string;
    content: string;
  };
  overview: StructuredContentRecord | null;
  areas: readonly AssembledAreaResult[];
};

/**
 * Resolves and assembles one scored assessment from exact catalog keys.
 *
 * Missing supporting or profile content remains an explicit `null`; assembly
 * never borrows from another Language, Age Group, Gender, Report Class, Area,
 * or classification. Repository integrity failures propagate and fail closed.
 *
 * @param assessmentScore - Validated output from the backend scoring service.
 * @param dimensions - Explicit content-selection dimensions.
 * @param content - Checksum-verifying exact-key content repository.
 * @returns Versioned structured data in overview, Social, Leadership, and
 * Relationship order.
 */
export function assembleStructuredResult(
  assessmentScore: AssessmentScore,
  dimensions: ResultSelectionDimensions,
  content: ResultContentLookup
): AssembledAssessmentResult {
  const selections = buildAreaResultSelections(assessmentScore, dimensions);
  const overview = content.getExact(
    buildSupportingContentKey({
      ...dimensions,
      kind: "overview",
    })
  );

  return {
    schemaVersion: 2,
    versions: {
      questionnaire: questionnaireVersion,
      scoring: SCORING_VERSION,
      content: STRUCTURED_CONTENT_VERSION,
    },
    overview,
    areas: selections.map(({ score, canonicalKey }) => ({
      score,
      canonicalKey,
      introduction: content.getExact(
        buildSupportingContentKey({
          ...dimensions,
          kind: "area-introduction",
          area: score.area,
        })
      ),
      profile: content.getExact(canonicalKey),
    })),
  };
}
