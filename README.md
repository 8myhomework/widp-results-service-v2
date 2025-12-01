# WidpResultsService

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 16.2.8.

## Structured Content API

This service exposes a structured, non-HTML content endpoint that returns parsed blocks for Social, Leadership, and Relationship categories based on an assessment payload.

### Base URL for Testing

http://widpapitest-env.eba-d35hipe6.us-east-1.elasticbeanstalk.com/

### Endpoint

- Method: POST
- URL: `/api/content/structured`

### Request payload

Required fields:

- `language`: "English" | "Spanish" | "Portuguese"
- `ageRange`: "Adult" | "Youth"
- `gender`: "Female" | "Male"
- `class`: "A" | "C"
- `responseArray`: Array of objects with shape `{ value: number, behaviorArea: "L"|"S"|"R" }`

Notes:

- Behavior areas correspond to categories: `S` → Social, `L` → Leadership, `R` → Relationship.
- The service computes total scores per behavior area and maps each to a temperament using `backend/resources/behavior-areas/classifications.js`.
- Canonical filename pattern used internally: `Language Age Gender Class Type Temperament` (e.g., `EAFALM`).

Example request body:

```json
{
  "language": "English",
  "ageRange": "Adult",
  "gender": "Female",
  "class": "A",
  "responseArray": [
    { "behaviorArea": "S", "value": 33 },
    { "behaviorArea": "L", "value": 33 },
    { "behaviorArea": "R", "value": 40 }
  ]
}
```

### Response

Returns JSON with computed scores, an overview block, and structured content per category.

```json
{
	"scores": { "L": number, "S": number, "R": number },
	"overview": [
		// Array of blocks or "content not found"; typically 1+ paragraphs with empty headline
		{ "headline": "", "paragraph": "..." }
	],
	"content": {
		"social": [
			// Array of blocks or "content not found"
			// The first item may be a category introduction (empty headline, paragraph text)
			{ "headline": "", "paragraph": "..." },
			{ "headline": "KEY CHARACTERISTICS OF THIS ADULT SOCIAL PROFILE", "paragraph": "", "attributes": ["..."] },
			{ "headline": "SOCIAL NEEDS AND DESIRES", "paragraph": "..." }
			// ... more blocks
		],
		"leadership": [
			{ "headline": "", "paragraph": "..." },
			{ "headline": "KEY CHARACTERISTICS OF THIS ADULT LEADERSHIP PROFILE", "paragraph": "", "attributes": ["..."] },
			{ "headline": "LEADERSHIP NEEDS AND DESIRES", "paragraph": "..." }
		],
		"relationship": [
			{ "headline": "", "paragraph": "..." },
			{ "headline": "KEY CHARACTERISTICS OF THIS ADULT RELATIONSHIP PROFILE", "paragraph": "", "attributes": ["..."] },
			{ "headline": "RELATIONSHIP NEEDS AND DESIRES", "paragraph": "..." }
		]
	}
}
```

Block item fields:

- `headline`: string; may be empty for intros/overview.
- `paragraph`: string or string[]; if `attributes` exist, `paragraph` is often empty.
- `attributes`: string[]; present when content is best represented as bullet points (e.g., Key Characteristics, numbered lists).

Special handling:

- Overview: A high-level introduction for the selected `language`/`ageRange` (and class). Returned as an array of 1+ blocks with empty headlines.
- Category introductions: If present, a leading free-text introduction is prepended to each category’s blocks (empty headline, paragraph text).
- Portuguese labels: Certain label-paragraphs like “Sumário de fraquezas POTENCIAIS:” are normalized into uppercase headlines with attributes merged from the following block.
- Dotted profiles: Long “Profile……description” lines are split into arrays in the overview for readability.

### Temperament mapping

Scores are mapped to temperament codes using `classifications.js`:

- Examples of codes: `C` (Choleric), `S` (Sanguine), `IS` (Introverted Sanguine), `M` (Melancholy), `P` (Phlegmatic), `PIS`, `SP`, `CP`, `MP`, `MC`, `CC`, `SC`, `ISC`, `PS`, `PC`, `PM`, `IPS`.
- The filename code pattern produced per category is `Language(A/E/S/P)` + `Age(A/Y)` + `Gender(F/M)` + `Class(A/C)` + `Type(S/L/R)` + `Temperament`.

### Error responses

- On validation failure: `{ message: string }` with HTTP 400 (if validator emits) or 200 with `content` values of "content not found" for missing categories.
- On server error: HTTP 500 with `{ message: "Failed to generate structured content" }`.

### Notes

- This documentation intentionally omits the HTML content endpoint. Focus here is the structured API only.
- Canonical filenames and dataset normalization are handled internally; clients only need to supply the request payload above.

## Questions API

Expose the assessment questionnaire and selection options for building the UI.

### Endpoint

- Method: GET
- URL: `/api/questions`

### Response

Returns JSON with the questions array and available selection options.

```json
{
  "questions": [
    {
      "id": 1,
      "question": "How much do you like it when people are really friendly with you?",
      "type": "select",
      "options": [1, 2, 3, 4, 5, 6],
      "behaviorArea": "R",
      "region": "DES"
    }
    // ...more questions
  ],
  "assessmentOptions": {
    "genders": ["Male", "Female"],
    "ageRanges": ["Youth", "Adult"],
    "languages": ["English", "Spanish", "Portuguese"],
    "classTypes": ["A", "C"]
  }
}
```

Notes:

- The data is sourced from `backend/resources/questions/questionnaire_full.js`.
- `behaviorArea` values map to categories: `S` → Social, `L` → Leadership, `R` → Relationship.
- Clients can render choices directly from the `options` array for each question.

## Temporary API authentication

Until proper API keys is implemented, all `/api/*` endpoints are protected by a simple shared secret.

- Configure a secret in the environment: `TEMP_CHECK="your-strong-secret"`
  - Local: add it to a `.env` file at the project root.
  - AWS Elastic Beanstalk: add it under Environment properties.
- Send the secret with each request using the Authorization header only:
  - `Authorization: <TEMP_CHECK>`

Behavior:

- If `TEMP_CHECK` is set, requests without a matching Authorization header receive `401 Unauthorized`.
- If `TEMP_CHECK` is not set, requests are allowed but a warning is logged (development safety valve).

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
