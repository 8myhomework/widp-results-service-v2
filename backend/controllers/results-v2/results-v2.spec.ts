import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";
import { questionnaire } from "../../resources/questions/questionnaire_full.js";
import type { ResultContentLookup } from "../../services/result-assembly/result-assembler";
import { createResultsV2Controller } from "./results-v2";
import { validateResultsV2Request } from "./results-v2.helpers/request-validator";

const answers = questionnaire.map((question: { id: number }) => ({
  questionId: question.id,
  value: 1,
}));
const validBody = {
  language: "English",
  ageGroup: "Adult",
  gender: "Male",
  reportClass: "A",
  responseFormat: "json",
  answers,
};

function responseRecorder(): {
  response: Response;
  read: () => { status: number; body: unknown };
} {
  let status = 200;
  let body: unknown;
  const response = {
    status(value: number) {
      status = value;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    },
  } as unknown as Response;
  return { response, read: () => ({ status, body }) };
}

const missingContent: ResultContentLookup = {
  getExact: () => null,
};

function invoke(body: unknown) {
  const recorder = responseRecorder();
  createResultsV2Controller({ content: missingContent })(
    { body } as Request,
    recorder.response
  );
  return recorder.read();
}

test("returns a validated v2 JSON result without internal catalog provenance", () => {
  const result = invoke(validBody);
  assert.equal(result.status, 200);
  const body = result.body as Record<string, any>;
  assert.equal(body["schemaVersion"], 2);
  assert.equal(body["responseFormat"], "json");
  assert.deepEqual(
    body["areas"].map((area: { area: string }) => area.area),
    ["Social", "Leadership", "Relationship"]
  );
  assert.equal(body["overview"], null);
  assert.equal(JSON.stringify(body).includes("\"source\""), false);
});

test("returns one generic error shape for invalid answer submissions", () => {
  const result = invoke({ ...validBody, answers: answers.slice(0, -1) });
  assert.deepEqual(result, {
    status: 400,
    body: {
      error: {
        code: "INVALID_REQUEST",
        message: "The results request is invalid.",
      },
    },
  });
});

test("rejects unknown top-level fields", () => {
  assert.throws(() =>
    validateResultsV2Request({ ...validBody, tenantId: "caller-supplied" })
  );
});

test("fails closed for Class C without a professional authorization scope", () => {
  const result = invoke({ ...validBody, reportClass: "C" });
  assert.equal(result.status, 403);
  assert.equal(
    (result.body as any).error.code,
    "REPORT_CLASS_FORBIDDEN"
  );
});

test("recognizes HTML but defers it to the shared structured renderer", () => {
  const result = invoke({ ...validBody, responseFormat: "html" });
  assert.equal(result.status, 501);
  assert.equal(
    (result.body as any).error.code,
    "RESPONSE_FORMAT_NOT_IMPLEMENTED"
  );
});

test("returns a generic server error without exposing repository details", () => {
  const recorder = responseRecorder();
  const failingContent: ResultContentLookup = {
    getExact() {
      throw new Error("C:\\private\\catalog\\record.json checksum changed");
    },
  };
  createResultsV2Controller({ content: failingContent })(
    { body: validBody } as Request,
    recorder.response
  );

  const result = recorder.read();
  assert.equal(result.status, 500);
  assert.equal(JSON.stringify(result.body).includes("private"), false);
  assert.equal(JSON.stringify(result.body).includes("checksum"), false);
});
