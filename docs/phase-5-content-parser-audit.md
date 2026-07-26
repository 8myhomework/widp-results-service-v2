# Phase 5 Content Parser Audit

## Purpose

This audit establishes the behavior that the unified build-time content
normalizer must replace. It does not change API or runtime behavior.

## Confirmed future request contract

After normalization is complete, the assessment request body will contain a
required `responseFormat` attribute:

```json
{
  "responseFormat": "json"
}
```

The supported values will be:

* `json` for the structured result contract.
* `html` for server-rendered HTML produced from that same structured result.

The eventual v2 validator must reject missing or unsupported values. It must not
guess, silently fall back, or accept arbitrary media types through this
attribute. Existing endpoints remain unchanged until the versioned migration is
implemented.

## Catalog observations

The version `1.0.0` catalog contains 1,276 text records:

* 1,062 records contain HTML-like tags.
* 858 records contain `<p>` tags.
* 1,020 records contain `<br>` tags.
* No records contain Unicode replacement characters.

Aggregate tag counts are not balanced:

* 11,047 opening `<p>` tags and 11,069 closing `</p>` tags.
* 1,509 opening `<div>` tags and 1,506 closing `</div>` tags.

These counts confirm that the parser cannot require well-formed XML or HTML as
input. It must repair only structure and encoding while preserving every piece
of narrative text.

Two selected gender-specific records are intentionally empty: `EYFCLSP` and
`EYFCSMC`. Their shared legacy counterparts contain content, but the approved
gender precedence and no-borrowing rules require the canonical Female records
to remain empty. The normalizer must preserve them as empty block arrays so the
future assembler can fail silently rather than substitute unapproved content.

## Current parsing paths

### HTML path

`backend/controllers/utils/content-finder.js` selects content from the generated
HTML datasets. `score-pdf-mapping.js` calculates scores, builds filename inputs,
and returns the selected HTML. `html-parser.js` separately attempts to create a
friendlier shape with regular expressions.

### Structured path

`backend/controllers/utils/structured-content-finder.js` reads the `-3`
JavaScript datasets and performs request-time repairs. These include Portuguese
summary merging, dotted-profile splitting, gender preference, suffix fallback,
and introduction extraction.

`backend/controllers/structured-content/structured-content.js` may reconstruct
selection inputs when the scoring payload does not expose them. It then performs
overview and introduction lookups independently from the primary Area Profile
lookups.

## Problems the normalizer must remove

1. HTML and structured content currently use separate selection pipelines.
2. Regular expressions act as an incomplete HTML parser.
3. Portuguese and dotted-profile repairs occur at request time.
4. A dotted-profile repair can assign an array to `paragraph`.
5. Blocks do not consistently include all three required properties.
6. Lookup logic includes substring, suffix, gender, and fallback behavior.
7. Missing content is represented by the string `content not found` instead of
   a validated result or a controlled failure.
8. The structured controller duplicates filename and classification logic.

## Required normalized output

Every compiled block must have exactly this shape:

```ts
type ProfileContentBlock = {
  headline: string;
  paragraph: string;
  attributes: string[];
};
```

The build must fail when:

* Any property is missing or has the wrong type.
* A block contains unknown properties.
* HTML remains in a normalized property.
* A Unicode replacement character remains.
* Selected narrative content cannot be represented without loss.

## Implementation sequence

1. Characterize representative legacy inputs for all three languages, both age
   groups, both genders, and both report classes. Complete: the committed
   `docs/baselines/phase-5-content-characterization.json` fixture pins all 24
   combinations plus targeted malformed and supporting-content cases.
2. Parse legacy markup without executing it. In progress: the initial parser
   accepts only the catalog's observed `p`, `div`, and `br` structural tags,
   tolerates independently unbalanced boundaries, and emits strict blocks for
   all pinned characterization inputs.
3. Convert the tree into strict `ProfileContentBlock` values.
   Complete for the initial parser: lexical narrative-parity tests prove that
   all 1,276 selected catalog records retain the same Unicode word and number
   tokens in the same order. Formatting-only markup, whitespace, heading
   punctuation, and dotted leaders are excluded from the comparison because
   they become typed structure.
4. Apply known Portuguese and dotted-profile structural repairs at build time.
   Complete for the normalized block pipeline: dotted profile lines become
   attributes during parsing, and a language-neutral repair stage combines any
   heading-only section with its immediately following list-only block. This
   replaces the Portuguese request-time merge while also normalizing equivalent
   Class C characteristic sections. The frozen `1.0.0` catalog produces 1,205
   section merges across 613 records; tests pin both counts to expose drift.
5. Validate every compiled block with the shared contract validator.
6. Emit a new versioned JSON catalog and a machine-readable conversion report.
   Complete: `generated/content/2.0.0` contains 1,276 structured JSON records,
   11,175 strict blocks, `catalog-index.json`, and `migration-log.json`. It
   retains text catalog `1.0.0` as its immutable source and refuses to overwrite
   an existing divergent version. Its catalog checksum is
   `16f2e3aa85c25b402843c77e99197db5c2a3dac812cb6c162f3c7177c6f67248`.
7. Compare normalized narrative text against the `1.0.0` catalog before
   promoting the new version. Complete: lexical narrative parity was verified
   for every record before staging and is recorded in the migration log.
8. Only after parity is approved, replace runtime parsing and design the shared
   JSON/HTML response renderer.
