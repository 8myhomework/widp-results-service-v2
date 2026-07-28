import * as path from "node:path";
import type { Request, Response } from "express";
import {
  AssessmentScoringValidationError,
  scoreAssessment,
} from "../../services/assessment-scoring/assessment-scoring";
import { assembleStructuredResult } from "../../services/result-assembly/result-assembler";
import {
  ResultContentRepository,
  type ResultContentRepository as ResultContentRepositoryType,
} from "../../services/result-content/result-content-repository";
import {
  ResultsV2RequestValidationError,
  validateResultsV2Request,
} from "./results-v2.helpers/request-validator";
import {
  assertResultsV2JsonResponse,
  toResultsV2JsonResponse,
} from "./results-v2.helpers/response-contract";

type ResultsV2Dependencies = {
  content: Pick<ResultContentRepositoryType, "getExact">;
};

let contentRepository: ResultContentRepositoryType | undefined;

function approvedContentRepository(): ResultContentRepositoryType {
  contentRepository ??= ResultContentRepository.fromDirectory(
    path.resolve(process.cwd(), "generated", "content", "2.0.0")
  );
  return contentRepository;
}

/**
 * Creates the versioned results controller with an injectable content boundary.
 *
 * Class C fails closed until authentication supplies an explicit professional
 * report scope. HTML is recognized by the request contract but is not rendered
 * until it can be derived from the same structured result.
 *
 * @param dependencies - Exact-key content repository.
 * @returns Express handler for `POST /api/v2/results`.
 */
export function createResultsV2Controller(
  dependencies: ResultsV2Dependencies
): (req: Request, res: Response) => Response {
  return (req, res) => {
    try {
      const request = validateResultsV2Request(req.body);

      if (request.reportClass === "C") {
        return res.status(403).json({
          error: {
            code: "REPORT_CLASS_FORBIDDEN",
            message: "The requested report class is not authorized.",
          },
        });
      }
      if (request.responseFormat === "html") {
        return res.status(501).json({
          error: {
            code: "RESPONSE_FORMAT_NOT_IMPLEMENTED",
            message: "The requested response format is not available.",
          },
        });
      }

      const score = scoreAssessment(request.answers);
      const assembled = assembleStructuredResult(
        score,
        {
          language: request.language,
          ageGroup: request.ageGroup,
          gender: request.gender,
          reportClass: request.reportClass,
        },
        dependencies.content
      );
      const response = toResultsV2JsonResponse(assembled);
      assertResultsV2JsonResponse(response);
      return res.status(200).json(response);
    } catch (error) {
      if (
        error instanceof ResultsV2RequestValidationError ||
        error instanceof AssessmentScoringValidationError
      ) {
        return res.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message: "The results request is invalid.",
          },
        });
      }
      console.error("[results-v2] Result generation failed.");
      return res.status(500).json({
        error: {
          code: "RESULT_GENERATION_FAILED",
          message: "The result could not be generated.",
        },
      });
    }
  };
}

/**
 * Handles a production v2 result request using the approved structured catalog.
 *
 * @param req - Authenticated Express request.
 * @param res - Express response receiving only the public versioned contract.
 * @returns The completed Express response.
 */
export const resultsV2 = (req: Request, res: Response): Response => {
  try {
    return createResultsV2Controller({
      content: approvedContentRepository(),
    })(req, res);
  } catch (_) {
    console.error("[results-v2] Result repository initialization failed.");
    return res.status(500).json({
      error: {
        code: "RESULT_GENERATION_FAILED",
        message: "The result could not be generated.",
      },
    });
  }
};
