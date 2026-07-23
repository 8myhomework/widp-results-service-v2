# Asset Migration Phase 3 Exception Review

## Purpose

This document consolidates the dry-run exceptions into approval decisions. It does not authorize or perform file renames, content edits, or catalog generation.

Source evidence:

* `docs/baselines/source-asset-inventory.json`
* `docs/baselines/asset-migration-manifest.json`
* `docs/baselines/asset-migration-exceptions.md`

## Canonical matrix status

The dry-run manifest covers the full Area Profile matrix:

| Report Class | Candidate records | Unique canonical keys | Expected keys | Missing keys |
| --- | ---: | ---: | ---: | ---: |
| A | 612 | 612 | 612 | 0 |
| C | 816 | 612 | 612 | 0 |

All English, Spanish, and Portuguese variants are represented. No Area Profile is missing from the proposed canonical keyspace.

## Area Profile overlap findings

All 204 duplicated Class C keys are English neutral-versus-gender-specific overlaps. Each overlap contains exactly two source records.

| Outcome | Canonical keys | Manifest records | Finding |
| --- | ---: | ---: | --- |
| Same-content duplicate | 100 | 200 | Male gender-specific and neutral sources normalize to identical content. |
| Content conflict | 104 | 208 | 102 Female keys differ from the neutral source; two Male keys differ only in malformed HTML. |

The 102 Female conflicts cover the complete English Class C Female matrix:

```text
2 Age Groups × 3 Areas × 17 classifications = 102 keys
```

This is a coherent gender-specific content family, not a collection of isolated filename accidents. The neutral Class C English source supplies the same canonical Female keys only because migration expands every neutral source into explicit Male and Female candidates.

### Two Male markup-only conflicts

The two remaining conflict keys contain no identified narrative wording change:

| Canonical key | Sources | Difference |
| --- | --- | --- |
| `EAMCRMC` | Neutral and Male `EARMC.txt` | The Male source adds a missing `<br />` after “Analytical.” |
| `EAMCRMP` | Neutral and Male `EARMP.txt` | The Male source removes a stray leading `A` before the first paragraph. |

These changes fit the approved rule permitting repair of malformed HTML while retaining narrative content exactly.

## Proposed Area Profile precedence rule

Approval is requested for this deterministic rule:

1. A source inside an explicit `Female` or `Male` directory supplies that gender's canonical record.
2. A legacy gender-neutral source supplies an explicit gender record only when no gender-specific source exists for that canonical key.
3. When a neutral and gender-specific source normalize to identical content, record the neutral source as a redundant duplicate and retain its provenance.
4. When their narrative text differs, do not merge them; select the gender-specific source as a complete approved variant.
5. Encoding and malformed-HTML repairs may be compiled into the derivative catalog, but source bytes remain unchanged.

Applied to the current library, this rule resolves all 204 overlapping Class C keys without combining or rewriting narrative content. The two markup-only Male variants would use the gender-specific sources containing the structural repair.

Status: **Approved by the project owner on 2026-07-22.**

## Supporting-content findings

Forty-four text assets are overviews or Area introductions rather than classified Area Profiles:

| Family | Records | Scope |
| --- | ---: | --- |
| Class A English Youth Female | 4 | One overview and three Area introductions. |
| Class C shared | 24 | Three languages × two Age Groups × one overview and three introductions. |
| Class C English gender-specific | 16 | Two Age Groups × two genders × one overview and three introductions. |

These assets should not be forced into the Area Profile filename grammar.

### Proposed supporting-content metadata

```ts
type SupportingContentKey = {
  reportClass: "A" | "C";
  language: "English" | "Spanish" | "Portuguese";
  ageGroup: "Adult" | "Youth";
  gender: "Female" | "Male" | "Shared";
  kind: "Overview" | "AreaIntroduction";
  area: "Social" | "Leadership" | "Relationship" | null;
};
```

Proposed rules:

1. Overview records use `area: null`; Area introductions require one Area.
2. A gender-specific supporting record supplies that explicit gender.
3. A `Shared` record may supply both canonical genders only when a gender-specific record is absent.
4. Gender-specific and shared content are never merged.
5. Missing supporting content is reported and not synthesized.
6. The misspelled Spanish source filename `Adult Spanish Releationship.txt` maps to Relationship metadata while its original path remains preserved in provenance.

Status: **Approved by the project owner on 2026-07-22.** Missing supporting content remains absent from the response, is never borrowed or synthesized, and is recorded only in internal validation or audit output.

## Non-content files

The manifest identifies two non-content files:

* `src/assets/.gitkeep`
* `src/assets/index.php`

Proposed rule: exclude both from the compiled content catalog while retaining them unchanged in the source tree and baseline inventory. Neither file is an Area Profile, overview, or Area introduction.

Status: **Approved by the project owner on 2026-07-22.** Both files remain unchanged in the source tree and checksum inventory.

## Approval checklist

Before Phase 4 begins, record approval or a replacement decision for each item:

| Decision | Status |
| --- | --- |
| Explicit gender-specific Area Profile sources take precedence over neutral sources. | Approved 2026-07-22 |
| Neutral Area Profile sources fill only missing explicit gender variants. | Approved 2026-07-22 |
| The two Male markup-only variants use the repaired gender-specific sources. | Approved 2026-07-22 |
| Supporting content uses explicit metadata rather than Area Profile keys. | Approved 2026-07-22 |
| Gender-specific supporting content takes precedence over shared content without merging. | Approved 2026-07-22 |
| Missing supporting content remains absent, fails silently in the response, and is never borrowed or synthesized. | Approved 2026-07-22 |
| The Spanish `Releationship` filename maps to Relationship metadata and a corrected compiled filename while preserving source provenance. | Approved 2026-07-22 |
| `.gitkeep` and `index.php` remain in the source tree but are excluded from the compiled catalog. | Approved 2026-07-22 |

The historical reason for the duplicate files is accepted as follows: duplicates were created to satisfy the assembly naming convention so files could be found without additional runtime lookup logic.

The schema-version 2 manifest applies these approvals with explicit `selected`, `fallback`, `redundant`, `excluded`, and `unresolved` dispositions. It reports zero unresolved records. Phase 4 may now generate and verify the separate staged catalog; source assets remain immutable.
