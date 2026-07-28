# Results API v2

`POST /api/v2/results` is the versioned backend scoring and structured-result
endpoint. The existing `/api` authentication middleware protects it.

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

## Current authorization and format behavior

Class A JSON requests are available to authenticated callers.

Class C returns `403 REPORT_CLASS_FORBIDDEN` until caller credentials carry an
explicit professional-report authorization scope. The temporary shared-secret
middleware cannot prove that permission.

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
