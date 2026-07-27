# Core AI Coding Governance

## Purpose

AI-assisted work must be evidence-based, reviewable without conversation history, and proportionate to risk. AI output is not an authority for WIDP business rules or narrative content.

## Source authority

Use this order when determining project behavior:

1. Explicit decisions in `docs/result-assembly-business-rules.md` and the authoritative-decision section of `docs/audit-q-a.md`.
2. Materials in `docs/canonical-sources/`.
3. `docs/base.md` and `docs/glossary-of-terms.md`.
4. Existing application behavior as compatibility evidence, not proof of correctness.
5. An explicit project-owner or designated content-authority decision.

Do not invent a resolution when sources disagree. John Worley is the authority for conflicting narrative content and editorial changes.

## Change discipline

* Keep changes focused, reversible, and easy to review.
* Inspect existing behavior before editing it.
* Do not mix unrelated cleanup into a feature or migration.
* Do not silently change public API contracts, scoring, classifications, or content.
* Preserve questionnaire, scoring, algorithm, and content versions for reproducibility.
* Add or update unit tests in the same change as every executable feature, fix, or refactor.
* Add tests before bulk or destructive migrations.
* State assumptions and distinguish confirmed rules from inferences.

## Unit-test requirement

Unit tests are required for new and materially changed executable behavior. Tests must prove the intended contract and should include successful behavior, invalid input, boundaries, error paths, and a regression case for corrected defects.

A change is not complete merely because it compiles or passes existing tests. New behavior must have focused new coverage. Do not weaken assertions, delete valuable tests, over-mock the behavior under test, or change production logic solely to satisfy an inaccurate test.

Documentation-only and generated-data-only changes may omit new unit tests only when they introduce no executable behavior. State that exception and its reason in the handoff. Configuration changes, migrations, and scripts are executable work and require tests unless a documented technical constraint makes automated unit testing impractical; in that case, obtain agreement and provide a repeatable verification check.

## Protected content

The narrative files under `src/assets/` are immutable source inputs during normalization. Before and after work that could affect them, run:

```text
npm run inventory:assets:check
```

Do not rewrite, rename, delete, repair, or re-encode these files without an approved manifest and explicit authorization. Encoding and malformed-HTML repairs belong in a separate, versioned compiled catalog. Never correct, merge, paraphrase, or synthesize narrative wording without content-authority approval.

## Domain ownership

Use `backend/domain/widp-domain.ts` as the authoritative source for controlled
values, classifications, and canonical result keys. Frontend compatibility
copies are non-authoritative and must not be imported by backend production
code. Do not create duplicate mappings or derive codes from arbitrary string
initials.

Maintain the invariants listed in `AGENTS.md`, including ordered classification codes, score boundaries, required placebo questions, binary gender variants, explicit Age Groups, and Class C access restrictions.

## Controller size and helper placement

Controller files have a hard limit of 300 lines. Any change that would create or leave a controller above that limit must include a focused extraction rather than adding more controller-local complexity.

Keep controllers responsible for transport concerns:

* Reading the authenticated request context and validated input.
* Calling domain or application services.
* Selecting the documented response and status code.
* Passing errors into the established error-handling path.

Move cohesive parsing, validation, transformation, mapping, and assembly logic into helpers or services.

When extracted logic is used only by one controller, create a sibling directory beside that controller using this convention:

```text
parent-directory/
├── result-controller.ts
└── result-controller.helpers/
    ├── build-result.ts
    └── validate-result-request.ts
```

Do not place controller-specific helpers in a global `utils`, `common`, or `helpers` directory. Logic proven reusable by multiple controllers may be promoted to a clearly named shared domain or application module. Avoid speculative generalization.

The 300-line rule applies going forward to new and materially changed controllers. Existing oversized controllers may be recorded for a separate cleanup audit, but their existence does not permit further growth. Helper extraction must preserve behavior, include appropriate JSDoc, and add or update unit tests.

## Risk-based review

Low-risk documentation and read-only tooling require normal review. Parsers, validators, normalizers, and result assembly require focused domain and regression tests. Scoring changes, asset mutations, migrations, authorization, and API contracts are high risk and require documented rules, negative tests, reversible rollout, and explicit exception review.

## Traceability

Generated outputs must identify their generator and verification command. Deterministic baselines must not contain volatile timestamps. Migration records must preserve original and proposed paths, checksums, detection rules, status, exception notes, and approval state.

The final handoff must identify changed files, checks performed, known failures, and remaining risks. Never describe a partially failing test suite as passing.
