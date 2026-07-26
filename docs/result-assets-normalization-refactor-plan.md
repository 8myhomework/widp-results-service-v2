# WIDP Result Asset Normalization and Factory Refactor Plan

## 1. Objective

Normalize all WIDP result assets to the canonical naming rules in [WIDP Result Assembly Business Rules](result-assembly-business-rules.md), preserve approved content in every supported language, and replace the current fallback-heavy result factory with one deterministic content-selection path.

The work must also establish a stable structured JSON contract so the frontend can reliably distinguish headings, paragraphs, and lists without interpreting HTML. The new contract will be introduced through `/api/v2` while the existing endpoints remain available during migration.

This is a data migration and application refactor. Content fidelity and result fidelity take priority over reducing code size.

---

## 2. Current-State Findings

### 2.1 Multiple competing content pipelines

The repository currently contains several representations of the same content:

* Source text files under `src/assets/ClassA` and `src/assets/ClassC`.
* Legacy frontend result modules.
* Intermediate `results-a-2.js` and `results-c-2.js` datasets.
* Normalized `results-a-3.js` and `results-c-3.js` datasets.
* A legacy HTML lookup path.
* A structured-content lookup path.

There are also separate Class A and Class C asset parsers with overlapping but different normalization rules.

### 2.2 Filename normalization is incomplete

The intended canonical Area Profile code is:

```text
Language + Age Group + Gender + Report Class + Area + Temperament
```

The current normalized datasets do not yet provide one clean canonical record for every selection:

* Class A contains 612 Area Profile records, but 68 filenames do not satisfy the canonical grammar.
* Class C contains 816 Area Profile records. They resolve to 612 canonical filename keys, leaving 204 duplicate keys caused by legacy gender-neutral and gender-specific source variants. Neutral records will not exist in the canonical catalog.
* Current normalization can misidentify a component by searching for a repeated letter in a filename instead of parsing controlled positions and directory metadata.
* The codebase contains both `ISP` and `IPS` for Introverted Sanguine–Phlegmatic. The canonical code is `ISP`, because `IS` is the atomic Introverted Sanguine code followed by `P`.
* Portuguese legacy filenames contain special cases such as a `Pb` prefix.
* Spanish and English assets contain spelling, casing, repeated-component, and directory-layout exceptions.

### 2.3 Content normalization is split between build time and runtime

The asset generators already perform useful normalization:

* Decode UTF-8 and fall back to Windows-1252.
* Parse legacy `<p>` and `<br>` markup.
* Separate headings from paragraph text.
* Convert numbered summaries and key characteristics into lists.

Additional scripts and runtime helpers then repair Portuguese summaries and dotted overview text. This means a generated dataset is not necessarily in its final API shape until after request-time transformations.

### 2.4 The structured block shape is not consistent

The frontend currently renders:

* `headline` as a heading.
* `paragraph` as text.
* `attributes` as a repeated list.

Most generated blocks follow that convention, but some normalizers turn `paragraph` into an array. The current `-3` datasets contain nine such blocks: one in Class A and eight in Class C.

The response does not have a shared schema or TypeScript contract enforced across the backend and frontend.

### 2.5 The factory repeats and compensates

The current request flow:

1. Sums answer values by Area.
2. Maps each Area total to a classification.
3. Builds filename strings.
4. Searches generated arrays by path segments and suffixes.
5. Optionally falls back to a legacy exact filename.
6. Performs additional Class C overview and introduction lookups.
7. Reconstructs selection inputs a second time for the structured endpoint.
8. Applies content fixes at runtime.

The structured controller duplicates part of the selection-key construction because the scoring function does not return the keys it built.

### 2.6 Controlled-value inconsistencies

The backend recognizes `Male` and `Female` content variants, while one frontend classification list also exposes `Other`. There is no corresponding canonical `Other` result asset code or documented pronoun-selection rule.

The result-content selector accepts only `Male` or `Female`. No other profile-content variant is planned.

### 2.7 Authoritative scoring decisions

The questionnaire contains 60 required questions. Questions `31`, `32`, `33`, `58`, `59`, and `60` are required placebo questions: their answers are retained but contribute zero to scoring.

For each Area, the factory sums all scored answers assigned to that Area. The Area total is clamped to `00` through `99`, formatted as two digits, and parsed by position:

```text
first digit  = Demonstrated
second digit = Desired
```

For example, Area total `30` becomes Demonstrated `3` and Desired `0`; total `108` is capped to `99`. Region metadata is retained for domain meaning and auditability but does not create separate subtotals.

### 2.8 Confirmed report-class pattern

Class A is the regular consumer report. Class C is the professional report for trained WIDP representatives, clinicians, Affiliates, and Associates.

Source-asset inspection found:

| Report Class | Profile assets | Key Characteristics | Probable Strengths | Potential Weaknesses |
| --- | ---: | ---: | ---: | ---: |
| Class A | 510 | 0 | 0 | 0 |
| Class C | 510 | 506 | 508 | 508 |

Class C lists must be retained whenever available. Missing lists are content-review exceptions and must not be synthesized.

---

## 3. Target State

### 3.1 One authoritative asset catalog

The text assets remain the approved narrative source during migration. A single build tool will:

1. Read every source asset.
2. Decode it to UTF-8.
3. derive and validate its controlled metadata.
4. Assign its canonical key.
5. Normalize its content to structured blocks.
6. Produce a versioned content catalog.
7. Produce a validation and migration report.

Generated catalogs must be reproducible and marked as generated. The `-2` and `-3` transformation chain and one-off repair scripts will no longer be part of the runtime path.

### 3.2 One canonical Area Profile key

Every Area Profile will be addressed by:

```text
<LANG><AGE><GENDER><CLASS><AREA><TEMPERAMENT>
```

Example:

```text
EAFCRISP
```

The catalog lookup key must include content version as separate metadata:

```text
(contentVersion, EAFCRISP)
```

Overview and Area-introduction content will use explicit content metadata rather than pretending to be classified Area Profile filenames.

### 3.3 Deterministic catalog lookup

The factory will perform an exact lookup in a map keyed by canonical identifiers. Runtime directory scans, substring searches, suffix matching, filename fallbacks, and language-specific repairs will be removed after migration validation passes.

### 3.4 Stable content-block contract

Every structured content block will have the same shape:

```ts
type ProfileContentBlock = {
  headline: string;
  paragraph: string;
  attributes: string[];
};
```

Rules:

* All three properties are always present.
* `headline` is an empty string when the block has no heading.
* `paragraph` is always a string and is empty when the block is list-only.
* `attributes` is always an array and is empty when the block has no list.
* Multiple prose paragraphs are represented as multiple blocks, not an array stored in `paragraph`.
* Numbered strengths, weaknesses, characteristics, and dotted profile summaries are stored in `attributes`.
* Content is plain text in structured responses. HTML is not stored in these properties.

This shape matches the frontend's current rendering model while removing optional and union-typed fields.

### 3.5 One result contract

The structured endpoint should return a typed response shaped like:

```ts
type StructuredResultResponse = {
  scores: {
    social: AreaScores;
    leadership: AreaScores;
    relationship: AreaScores;
  };
  overview: ProfileContentBlock[];
  content: {
    social: AreaContent;
    leadership: AreaContent;
    relationship: AreaContent;
  };
  versions: {
    questionnaire: string;
    scoring: string;
    content: string;
  };
};

type AreaScores = {
  rawTotal: number;
  boundedTotal: number;
  pair: string;
  demonstrated: number;
  desired: number;
};

type AreaContent = {
  area: "Social" | "Leadership" | "Relationship";
  classificationCode: string;
  primaryTemperament: string;
  secondaryTemperament: string | null;
  blocks: ProfileContentBlock[];
};
```

The v2 response will preserve each bounded aggregate Area total and expose the two digits derived from it as Demonstrated and Desired. This makes the canonical calculation explicit without changing its semantics. Characterization tests must lock this behavior before the factory is refactored.

The HTML response, if retained, should be rendered from this same structured result. It should not run an independent content-selection pipeline.

---

## 4. Implementation Phases

### Phase 0: Freeze behavior and content baselines

Before renaming files:

1. Record the current asset inventory with path, byte length, detected encoding, and checksum.
2. Record every generated dataset entry and its resolved metadata.
3. Create characterization fixtures for all supported selection dimensions.
4. Capture current classification outputs for every valid score value.
5. Capture representative structured responses for English, Spanish, and Portuguese; Adult and Youth; Male and Female; Class A and Class C.
6. Add tests for ordered blends, especially `IS`, `ISP`, `PIS`, `ISC`, and multi-character suffix parsing.
7. Add tests proving that all 60 questions are required, placebo answers are retained with zero contribution, totals are clamped to `00` and `99`, and digit parsing is positional.

Deliverable: a read-only baseline report and tests that fail if content is lost or classifications change unexpectedly.

### Phase 1: Implement a canonical key module

Create one shared domain module containing:

* Controlled values for Language, Age Group, Gender, Report Class, Area, and Temperament code.
* Full-name-to-code mappings.
* A canonical key builder.
* A canonical key parser.
* Strict validators.
* The canonical temperament classification table.

The builder must compose controlled codes. It must not use the first character of arbitrary input strings.

Acceptance criteria:

* Every canonical key round-trips through build and parse.
* Unsupported values return a validation error.
* `Adult` and `Youth` are the only Age Groups.
* `ISP` and `PIS` remain distinct.
* Backend and frontend do not maintain separate classification tables.
* Gender accepts only `Male` and `Female`.

### Phase 2: Build a dry-run asset migration manifest

Create a migration tool that reads the current assets and produces a manifest without renaming anything.

Each manifest record should include:

```ts
type AssetMigrationRecord = {
  originalPath: string;
  canonicalPath: string | null;
  canonicalKey: string | null;
  detectedEncoding: string;
  sourceChecksum: string;
  normalizedContentChecksum: string;
  status: "ready" | "duplicate" | "conflict" | "ambiguous" | "invalid";
  notes: string[];
};
```

The tool must classify, not conceal, inconsistencies.

Acceptance criteria:

* All three languages are included.
* Every Area Profile is either mapped once or listed as an exception.
* No write occurs in dry-run mode.
* Same-content duplicates are distinguishable from conflicting duplicates.
* Case-only collisions are detected for Windows and case-sensitive filesystems.
* The expected canonical matrix contains 612 Area Profiles per Report Class: 3 languages × 2 Age Groups × 2 Gender variants × 3 Areas × 17 classifications.

### Phase 3: Resolve exceptions and approve the manifest

Review every `duplicate`, `conflict`, `ambiguous`, and `invalid` record.

Current review status: complete. The project owner approved the resolution rules on 2026-07-22, as recorded in `docs/asset-migration-phase-3-review.md`. The schema-version 2 manifest reports zero unresolved records, so Phase 4 may begin.

Required decisions include:

* Which source supplies each required Male and Female canonical record when legacy neutral and gender-specific Class C assets overlap.
* Whether overlapping sources have identical narrative content or require John Worley's authority decision.
* Corrections for repeated Spanish filename segments.
* Removal of the Portuguese `Pb` filename exception.
* Correction of misspelled overview or introduction filenames without rewriting approved prose.
* Treatment of any content whose encoding cannot be identified without loss.

No destructive rename should run until the exception report has zero unresolved conflicts.

### Phase 4: Normalize physical assets safely

Apply the approved manifest with a migration command that:

1. Writes normalized UTF-8 content to a staging directory.
2. Creates the canonical directory hierarchy.
3. Verifies checksums and record counts.
4. Compares normalized text content with the approved baseline.
5. Promotes the staged tree only after every validation passes.
6. Writes a machine-readable migration log.

Original imported assets must remain immutable and checksummed. The staged output is a separate, versioned compiled content catalog. Encoding and malformed HTML may be repaired during compilation; narrative wording may not be changed.

This phase should be committed separately from factory changes so file moves and content changes remain reviewable.

Current implementation status: complete. The `catalog:stage` command compiles the
approved manifest into `generated/content/1.0.0` without modifying `src/assets`.
The command validates the complete source inventory before and after staging,
rejects path traversal and checksum drift, and promotes the staged directory only
after validation succeeds. If that version already exists, it verifies the
catalog byte-for-byte and refuses to overwrite divergent output.

Catalog `1.0.0` contains:

* 1,276 selected records: 1,224 Area Profiles and 52 supporting-content records.
* 220 redundant source records retained as provenance.
* 2 explicitly excluded non-content source files.
* 0 unresolved records.
* Source baseline checksum `1a0f68c39cf88c4036ed6be45764c664bb432c7e8b2ba05c216eefcc88ad6f12`.
* Catalog checksum `5c7a3438356edc67110a8f8e20d2b2793a4d9da09f85b39a89ac5524811a255b`.

The generated `catalog-index.json` records canonical metadata and all source
provenance for each selected record. The generated `migration-log.json` records
the source and catalog checksums and the validated record counts. The
`catalog:check` command provides a read-only reproducibility check.

Acceptance criteria:

* Every canonical Area Profile path agrees with its filename.
* All files use UTF-8.
* No source narrative disappears.
* No canonical key has more than one selected asset.
* Every required matrix entry resolves exactly once.
* Overview and introduction assets have explicit, validated metadata.

### Phase 5: Consolidate content parsing

Replace the Class A parser, Class C parser, one-off fix scripts, and runtime repair functions with one build-time normalizer.

Current catalog status: the build-time parser, structural repairs, strict block
validation, and narrative-parity checks produce the immutable structured catalog
at `generated/content/2.0.0`. It contains 1,276 records and 11,175 blocks with
catalog checksum
`16f2e3aa85c25b402843c77e99197db5c2a3dac812cb6c162f3c7177c6f67248`.
Runtime lookup still uses the legacy datasets and will be cut over only after
the new factory and response-contract work is characterized and tested.

Post-normalization TODO: implement a single content-negotiation contract that
returns either structured JSON or safely rendered HTML according to a required
`responseFormat: "json" | "html"` request-body attribute.
Both representations must be produced from the same normalized result and must
use identical scores, classifications, selected content, and canonical sequence.
The HTML representation must be generated server-side from trusted structured
blocks with contextual escaping; clients must not submit templates or arbitrary
markup. Define sanitization rules, cache behavior, response-versioning policy,
and JSON/HTML parity tests before implementing this delivery layer.

The normalizer should have small, testable stages:

1. Decode source bytes.
2. Normalize line endings and whitespace conservatively.
3. Parse legacy HTML or plain text into blocks.
4. Identify headings.
5. Identify list content.
6. Emit the strict `ProfileContentBlock` shape.
7. Validate that no HTML or replacement characters remain.

Language-specific heading recognition may use configuration, but it must produce the same schema for English, Spanish, and Portuguese.

Acceptance criteria:

* `paragraph` is a string in every block.
* `attributes` is an array in every block.
* No request-time content repair remains.
* Rebuilding the catalog twice produces byte-identical output, excluding an optional external build log.

### Phase 6: Replace the factory

Split the current `generateFilePattern` responsibilities into explicit domain operations:

Current implementation status: the first runtime-facing component,
`ResultContentRepository`, loads the approved `2.0.0` index and resolves only
exact, case-sensitive canonical keys. It verifies content checksums and block
counts, returns defensive copies, preserves approved empty records, returns
`null` for absent keys, and rejects duplicate or corrupted catalogs. It is not
yet connected to the legacy controllers or factory.

```text
validate request
    ↓
score assessment
    ↓
classify three Areas
    ↓
build three canonical selection keys
    ↓
resolve exact catalog entries
    ↓
assemble one structured result
```

Recommended components:

* `validateAssessmentRequest`
* `scoreAssessment`
* `classifyAreaScores`
* `buildProfileKey`
* `ResultContentRepository.getExact`
* `assembleStructuredResult`
* `renderResultHtml`, only if HTML output remains required

The selection inputs should be built once and passed through the pipeline. The structured controller must not reconstruct them.

Acceptance criteria:

* No filename fallback logic remains.
* No suffix or path-segment search remains.
* No language-specific branch is required for lookup.
* Missing content produces an explicit typed absence without borrowing or
  fallback; duplicate or corrupted catalog content fails closed.
* HTML and JSON use the same scores, classifications, and selected content.
* Placebo answers are retained but never change an Area total.
* Area totals are clamped before two-digit parsing.

### Phase 7: Stabilize and version the API response

Add runtime response validation and shared frontend types for the structured contract.

Introduce `/api/v2/content` and retain the existing endpoints temporarily. Migrate the frontend to the typed v2 response before removing either legacy endpoint.

Acceptance criteria:

* Contract tests validate every required property and type.
* The frontend renders blocks without HTML parsing.
* Empty headings and paragraphs do not create unwanted elements.
* Lists render from `attributes` in all languages.
* The response includes classification and version metadata.

### Phase 8: Remove superseded code and data

After parity tests pass:

* Remove duplicate frontend scoring/content lookup services.
* Remove unused legacy result modules.
* Remove `results-*-2.js` and `results-*-3.js` if the new catalog supersedes them.
* Remove one-off repair scripts.
* Remove runtime normalization branches.
* Remove the independent HTML lookup pipeline if HTML is rendered from structured content.
* Update documentation and package scripts.

Deletion should occur only after repository searches and integration tests prove the artifacts are no longer referenced.

---

## 5. Test Matrix

Automated validation must cover the Cartesian product of:

```text
3 Languages
× 2 Age Groups
× 2 Gender variants
× 2 Report Classes
× 3 Areas
× 17 classification codes
= 1,224 Area Profile selections
```

Required test categories:

* Canonical key unit tests.
* Asset manifest and collision tests.
* Encoding and replacement-character tests.
* Content checksum/parity tests.
* Structured block schema tests.
* Exact repository lookup tests.
* Scoring characterization tests.
* API contract tests.
* HTML-versus-structured parity tests, while both endpoints exist.
* Frontend rendering tests for headings, paragraphs, and attributes.
* Representative snapshots in English, Spanish, and Portuguese.
* Required placebo-question retention and zero-contribution tests.
* Lower-bound and upper-bound clamping tests, including `00`, `07`, `99`, and totals above `99`.

---

## 6. Commit and Review Strategy

Keep the work in reviewable commits:

1. Add baseline inventory and characterization tests.
2. Add canonical key types, mappings, and tests.
3. Add dry-run migration manifest tooling.
4. Commit the approved physical asset normalization.
5. Add the unified structured-content generator and catalog.
6. Add the exact content repository and simplified factory.
7. Add the versioned API response and frontend types.
8. Migrate frontend rendering.
9. Remove superseded code, datasets, and scripts.
10. Update final architecture and operational documentation.

File renames, prose corrections, scoring changes, and factory refactors should not be mixed into one commit.

---

## 7. Definition of Done

The normalization and refactor are complete when:

* All supported Language, Age Group, Gender, Report Class, Area, and classification combinations resolve deterministically.
* The canonical profile naming grammar is enforced automatically.
* English, Spanish, and Portuguese follow the same lookup rules.
* Every content file is valid UTF-8.
* Original imported narrative assets remain immutable and checksummed.
* Repaired content is emitted as a separate versioned compiled catalog.
* The factory builds selection keys once and performs exact lookups.
* Runtime filename and content repair logic has been removed.
* Structured blocks always expose string `headline`, string `paragraph`, and array `attributes` properties.
* The frontend consumes a documented, validated, versioned JSON response.
* Characterization tests demonstrate that the refactor did not unintentionally alter scores, classifications, or approved narrative content.
* Historical results can identify the questionnaire, scoring, and content versions used.
