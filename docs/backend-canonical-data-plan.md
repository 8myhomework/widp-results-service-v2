# Backend Canonical Data Plan

## Ownership rule

The backend is the authoritative owner of all WIDP business data and rules:

* Questionnaire wording, answer options, Area, Region, and placebo metadata.
* Supported languages, Age Groups, genders, and Report Classes.
* Score ranges, temperament classifications, canonical codes, and assembly
  order.
* Canonical result keys and structured result content.
* Questionnaire, scoring, schema, and content versions.

Frontend hardcoded data may remain temporarily for compatibility, but it is not
authoritative and must never be imported by backend production modules.

## Current canonical sources

* `backend/domain/widp-domain.ts` owns controlled values, classification rules,
  scoring version, and canonical result-key operations.
* `backend/resources/questions/questionnaire_full.js` owns the versioned
  60-question assessment.
* `generated/content/2.0.0` owns normalized structured result content.
* `ResultContentRepository` provides exact, checksum-verified content access.

The unreferenced backend TypeScript questionnaire duplicate was removed.
Questionnaire items 31–33 and 58–60 use explicit `null` Area and Region values
and remain required zero-contribution placebo questions.

## API transition

The existing authenticated `GET /api/questions` response now includes:

```json
{
  "schemaVersion": 1,
  "questionnaireVersion": "1.0.0",
  "scoringVersion": "1.0.0",
  "questions": [],
  "assessmentOptions": {}
}
```

The current frontend remains hardcoded during backend migration. A later,
separately tested change will make it load the versioned assessment definition
through the API.

The future results endpoint will accept question IDs and values only. The
backend will join submitted answers to the canonical questionnaire and will not
trust client-supplied Area, Region, score, classification, or filename data.
The required `responseFormat` request field will select `json` or `html`; both
representations will originate from one backend-assembled structured result.

## Remaining sequence

1. Complete normalization regression testing through the temporarily public v2
   results route.
2. Implement HTML rendering from the same assembled structured result.
3. Migrate the frontend to submit question IDs and values from the backend
   assessment-definition API.
4. Remove frontend and legacy backend compatibility copies only after parity
   and integration tests pass.
5. Before production, implement the separately planned Cognito/API Gateway and
   MongoDB authorization, entitlement, assessment-credit, idempotency, and audit
   controls in `docs/api-access-control-plan.md`.

Completed: backend scoring now requires all 60 unique `{ questionId, value }`
answers, retains the six placebo responses with zero contribution, clamps Area
totals to `00`–`99`, parses the positional digits, and classifies all three
Areas in canonical assembly order. Exact result keys are built from explicit
Language, Age Group, Gender, Report Class, Area, and classification values
without fallback inference.

Completed: `assembleStructuredResult` resolves the overview, three Area
introductions, and three Area Profiles through checksum-verified exact catalog
lookups. Missing content remains an explicit `null`, and repository integrity
errors fail closed.

Completed: `POST /api/v2/results` validates a strict allowlisted request and
returns the schema-version 2 JSON contract without exposing catalog paths or
checksums. It is temporarily unauthenticated for regression testing and must not
be promoted to production in this state.
`responseFormat: "html"` is recognized but returns `501` until the shared
structured-to-HTML renderer is implemented.

## Enforcement

Automated tests must fail when:

* A production backend module imports from `src/app`.
* The questionnaire does not contain exactly IDs 1–60.
* A question contains invalid or partial scoring metadata.
* The six approved placebo IDs receive scoring metadata.
* A score is missing from or duplicated across classification ranges.
* Canonical content is missing, duplicated, or fails checksum validation.
