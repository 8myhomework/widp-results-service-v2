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

1. Extract backend answer validation, scoring, classification, and exact key
   construction from the legacy factory.
2. Require all 60 unique answers and retain the six placebo responses with zero
   scoring contribution.
3. Assemble results from `ResultContentRepository`.
4. Add the versioned results endpoint and response validation.
5. Migrate the frontend to the backend assessment-definition API.
6. Remove frontend and legacy backend compatibility copies only after parity
   and integration tests pass.

## Enforcement

Automated tests must fail when:

* A production backend module imports from `src/app`.
* The questionnaire does not contain exactly IDs 1–60.
* A question contains invalid or partial scoring metadata.
* The six approved placebo IDs receive scoring metadata.
* A score is missing from or duplicated across classification ranges.
* Canonical content is missing, duplicated, or fails checksum validation.
