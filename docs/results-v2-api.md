# Results API v2

`POST /api/v2/results` is the versioned backend scoring and structured-result
endpoint.

> **Testing-only exposure:** this route currently bypasses authentication so a
> deployed testing environment can run regression profiles. Do not promote this
> route configuration to production. Restore the AWS/MongoDB controls in
> `api-access-control-plan.md` before production use.

## Request

The JSON body must contain exactly these properties:

```json
{
  "language": "English",
  "ageGroup": "Adult",
  "gender": "Male",
  "reportClass": "A",
  "responseFormat": "json",
  "answers": [
    { "questionId": 1, "value": 1 }
  ]
}
```

Controlled values are:

- `language`: `English`, `Spanish`, or `Portuguese`
- `ageGroup`: `Adult` or `Youth`
- `gender`: `Male` or `Female`
- `reportClass`: `A` or `C`
- `responseFormat`: `json` or `html`
- `answers`: exactly 60 unique question IDs with integer values from 1 through 6

The backend joins answer IDs to the canonical questionnaire. It does not accept
client-supplied Area, Region, score, classification, tenant, or filename data.

## Current testing and format behavior

Class A and Class C JSON requests currently require no authentication or
assessment credit. This is a temporary regression-testing condition, not the
production contract. The legacy question and content routes remain protected by
`TEMP_CHECK`.

HTML returns `501 RESPONSE_FORMAT_NOT_IMPLEMENTED` until the HTML renderer is
built from the same structured result. HTML will not use a separate scoring or
content-selection pipeline.

## JSON response

The response contains:

- Schema, questionnaire, scoring, and content versions
- An optional overview
- Social, Leadership, and Relationship in canonical order
- Raw and bounded Area totals
- Demonstrated and Desired positional digits
- Classification metadata
- Exact canonical content keys
- Optional Area introductions and profiles
- Structured content blocks for headings, paragraphs, and lists

Internal catalog paths, source checksums, submitted answers, and authorization
details are not returned.

Missing approved content is represented as `null` without borrowing another
Language, Age Group, Gender, Report Class, Area, or classification. Catalog
integrity failures return a generic `500 RESULT_GENERATION_FAILED` response.
