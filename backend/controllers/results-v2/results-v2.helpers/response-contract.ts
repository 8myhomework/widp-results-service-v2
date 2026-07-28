import type { ProfileContentBlock } from "../../../resources/results-data/tools/content-normalizer/content-block-contract";
import type {
  AssembledAreaResult,
  AssembledAssessmentResult,
} from "../../../services/result-assembly/result-assembler";
import type { StructuredContentRecord } from "../../../services/result-content/result-content-repository";

/** Public content record with internal catalog provenance intentionally removed. */
export type ResultsV2Content = {
  key: string;
  kind: string;
  targetGender: string | null;
  blocks: ProfileContentBlock[];
};

/** Public Area result returned by the JSON representation. */
export type ResultsV2Area = {
  area: AssembledAreaResult["score"]["area"];
  scores: {
    rawTotal: number;
    boundedTotal: number;
    pair: string;
    demonstrated: number;
    desired: number;
  };
  classification: {
    displayName: string;
    canonicalCode: string;
    assetCode: string;
    type: string;
  };
  canonicalKey: string;
  introduction: ResultsV2Content | null;
  profile: ResultsV2Content | null;
};

/** Versioned structured response shared by API contract tests and frontend migration. */
export type ResultsV2JsonResponse = {
  schemaVersion: 2;
  responseFormat: "json";
  versions: AssembledAssessmentResult["versions"];
  overview: ResultsV2Content | null;
  areas: readonly ResultsV2Area[];
};

function publicContent(
  record: StructuredContentRecord | null
): ResultsV2Content | null {
  if (!record) return null;
  return {
    key: record.key,
    kind: record.kind,
    targetGender: record.targetGender,
    blocks: record.blocks,
  };
}

/**
 * Converts an internal assembled result to the stable public JSON contract.
 *
 * Catalog paths and checksums are excluded so filesystem layout and internal
 * integrity metadata are not disclosed to API consumers.
 *
 * @param result - Checksum-verified internal structured result.
 * @returns Public versioned JSON representation.
 */
export function toResultsV2JsonResponse(
  result: AssembledAssessmentResult
): ResultsV2JsonResponse {
  return {
    schemaVersion: 2,
    responseFormat: "json",
    versions: result.versions,
    overview: publicContent(result.overview),
    areas: result.areas.map(
      ({ score, canonicalKey, introduction, profile }): ResultsV2Area => ({
        area: score.area,
        scores: {
          rawTotal: score.rawTotal,
          boundedTotal: score.boundedTotal,
          pair: score.pair,
          demonstrated: score.demonstrated,
          desired: score.desired,
        },
        classification: {
          displayName: score.classification.displayName,
          canonicalCode: score.classification.canonicalCode,
          assetCode: score.classification.assetCode,
          type: score.classification.type,
        },
        canonicalKey,
        introduction: publicContent(introduction),
        profile: publicContent(profile),
      })
    ),
  };
}

/**
 * Asserts invariants required by the public v2 JSON response contract.
 *
 * @param response - Response produced immediately before serialization.
 * @throws {Error} When ordering, score pairs, versions, or content metadata drift.
 */
export function assertResultsV2JsonResponse(
  response: ResultsV2JsonResponse
): void {
  if (
    response.schemaVersion !== 2 ||
    response.responseFormat !== "json" ||
    !response.versions.questionnaire ||
    !response.versions.scoring ||
    !response.versions.content
  ) {
    throw new Error("Invalid v2 result response metadata.");
  }
  const expectedAreas = ["Social", "Leadership", "Relationship"];
  if (
    response.areas.length !== expectedAreas.length ||
    response.areas.some((area, index) => {
      const pair = area.scores.boundedTotal.toString().padStart(2, "0");
      return (
        area.area !== expectedAreas[index] ||
        pair !== area.scores.pair ||
        Number(pair[0]) !== area.scores.demonstrated ||
        Number(pair[1]) !== area.scores.desired ||
        !area.canonicalKey
      );
    })
  ) {
    throw new Error("Invalid v2 result response Area contract.");
  }
}
