# AI Coding Governance

## Purpose

This document defines how AI-assisted changes are proposed, implemented, reviewed, and verified in the WIDP results service. Its goal is to make AI useful without allowing uncertain assumptions, generated content, or broad mechanical edits to compromise the scoring model or the protected WIDP narrative library.

The root `AGENTS.md` is the concise operational instruction file. This document records the supporting governance policy and review expectations.

## Authority and source hierarchy

AI output is never an authority for WIDP content or business rules. Agents must base changes on repository evidence and the following hierarchy:

1. Explicit decisions recorded in `docs/result-assembly-business-rules.md` and the authoritative-decision section of `docs/audit-q-a.md`.
2. Canonical materials under `docs/canonical-sources/`.
3. The WIDP foundation and glossary documents.
4. Existing application behavior, used as compatibility evidence rather than proof that the behavior is correct.
5. An explicit decision from the project owner or the designated content authority.

John Worley is the authority for conflicting narrative content and editorial changes. An agent must flag such a conflict; it must not select, merge, paraphrase, or generate replacement wording.

## Risk classes

### Low risk

Examples include documentation clarification, test additions that do not change behavior, and read-only inventory tooling. These changes require normal review and proportionate verification.

### Medium risk

Examples include filename parsers, canonical-key builders, structured-content normalization, API validation, and changes to internal response assembly. These require focused tests for all controlled values, invalid inputs, boundary behavior, and backward compatibility.

### High risk

Examples include scoring changes, classification-map changes, source-asset mutations, report-class authorization, content repair, data migrations, and API contract changes. These require:

* A documented business rule and source.
* A dry-run or reversible migration design where applicable.
* Before-and-after checksums and record counts for content work.
* Explicit review of exceptions and collisions.
* Approval before destructive or bulk mutations.
* Regression fixtures proving unchanged behavior outside the approved change.

## Protected narrative content

Files under `src/assets/` are immutable source inputs during normalization work. The baseline in `docs/baselines/source-asset-inventory.json` records their paths, sizes, detected encodings, and SHA-256 checksums.

AI agents must not:

* Correct grammar, spelling, tone, terminology, or factual claims in narrative text.
* Merge differing sources because their keys appear equivalent.
* Treat a gender-neutral legacy file as a canonical runtime variant.
* Overwrite source files with repaired encoding or HTML.
* Conceal missing files, duplicates, collisions, or malformed records by silently skipping them.

Approved encoding and malformed-HTML repairs must be deterministic transformations into a separate versioned catalog. Each compiled record must remain traceable to its original path and checksum.

## Domain and architecture rules

Controlled domain values and classification mappings belong in `src/app/data/widp-domain.ts`. Frontend and backend compatibility modules must derive from it. Agents must not add local copies of these mappings.

The canonical Area Profile key is composed from controlled codes in this order:

```text
Language + Age Group + Gender + Report Class + Area + Classification asset code
```

Agents must use the canonical builder and parser. They must not take the first character of arbitrary input or infer a multi-character classification by splitting its letters.

Source assets, compiled content, scoring, result assembly, and API presentation are separate concerns. A change in one layer must not silently modify another.

## JSDoc policy

JSDoc is required for:

* Exported functions, classes, types, and interfaces.
* Exported constants that encode business rules or controlled values.
* Parsers, normalizers, migration functions, checksum functions, and authorization functions.
* Internal functions with side effects or non-obvious domain assumptions.

A useful JSDoc block describes:

* What contract the symbol provides.
* Why its domain behavior matters.
* Valid and invalid inputs.
* Its return value.
* Errors it intentionally throws.
* Whether it reads or writes files or external state.

Avoid comments that merely translate syntax into English. Tests remain required; documentation is not a substitute for executable verification.

Example:

```ts
/**
 * Parses a canonical Area Profile key into validated domain values.
 *
 * Multi-character classification suffixes are resolved as complete codes so
 * ordered blends such as ISP and PIS retain different meanings.
 *
 * @param key - Uppercase canonical key in Language/Age/Gender/Class/Area/code order.
 * @returns The validated dimensions represented by the key.
 * @throws {WidpDomainValidationError} When any dimension or suffix is invalid.
 */
```

## Testing and evidence

Every domain change must have tests that would fail if its stated rule were broken. Depending on scope, coverage includes:

* Round-trip tests for builders and parsers.
* Every controlled value and classification.
* Lower and upper score boundaries.
* Ordered blends and multi-character suffixes.
* Invalid, missing, and unexpected input.
* Duplicate, conflict, ambiguity, and collision handling.
* Content checksum and record-count parity.
* Stable API response fixtures.

Agents must report all checks run and their outcomes. Existing unrelated failures should be identified precisely and must not be represented as success.

## Review and traceability

An AI-assisted change should be reviewable without relying on the conversation that produced it. The code, JSDoc, tests, manifest, and commit message must explain the intent.

For migrations, retain:

* Original and proposed paths.
* Source and normalized checksums.
* Detection and transformation rules.
* Status and exception notes.
* Approval state and approving authority where required.

Generated files must identify their generator and verification command. Do not include nondeterministic timestamps in artifacts whose equality is used as a CI baseline.

## Security and privacy

Never place credentials, bearer tokens, client secrets, personal identifiers, assessment answers, or generated reports in prompts, logs, fixtures, or committed artifacts unless a specific approved test requires synthetic data. Use invented, non-identifying fixtures.

Authentication and authorization changes fail closed. AI-generated code must not add fallback authentication, weaken tenant filtering, broaden Class C access, or log sensitive request payloads.

## Definition of done for AI-assisted work

Work is complete only when:

* The change is grounded in an identified rule or requirement.
* Relevant JSDoc is present and accurate.
* Automated tests cover the new behavior and meaningful failure cases.
* Type checks and builds pass, or pre-existing failures are explicitly reported.
* Protected-asset checksums are unchanged unless an approved migration was performed.
* Generated outputs are deterministic and traceable.
* No unresolved content or business decision was silently assumed.
* The handoff identifies files changed, checks run, and remaining risks.
