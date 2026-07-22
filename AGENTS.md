# WIDP AI Coding Instructions

These instructions apply to the entire repository and to every AI coding agent, automation tool, and human contributor using AI-generated changes.

## Required context

Before changing WIDP domain logic, scoring, result assembly, or profile assets, read the relevant material in `docs/`, especially:

* `docs/base.md`
* `docs/glossary-of-terms.md`
* `docs/result-assembly-business-rules.md`
* `docs/result-assets-normalization-refactor-plan.md`
* `docs/ai-coding-governance.md`

When documents conflict, do not invent a resolution. Use the canonical decisions recorded in the business rules and audit, or request an explicit decision.

## Protected content

The narrative files under `src/assets/` are protected source material.

* Never rewrite, rename, delete, repair, or re-encode them without an approved migration manifest and explicit authorization.
* Run `npm run inventory:assets:check` before and after work that could affect assets.
* Preserve original checksums. Generate repaired content into a separate, versioned catalog.
* Encoding and malformed HTML may be repaired only in compiled derivatives. Narrative wording requires approval from John Worley.

## Domain invariants

* Age Group is exactly `Adult` or `Youth`.
* Gender is exactly `Male` or `Female`.
* Report Class is exactly `A` or `C`.
* Areas are Social, Leadership, and Relationship in that assembly order.
* Questions 31, 32, 33, 58, 59, and 60 are required placebo questions with zero scoring contribution.
* Area totals are clamped to `00` through `99`; the first digit is Demonstrated and the second is Desired.
* Classification codes are ordered. `ISP` and `PIS` are different; `IPS` is invalid.
* Class C content requires explicit authorization and includes its approved professional sections when available.

Use `src/app/data/widp-domain.ts` as the single source for controlled values, classification data, and canonical result keys. Do not create another classification table or derive codes from arbitrary string initials.

## Documentation standard

Add or update JSDoc for every new or materially changed exported function, class, type, and business-rule constant. Also document internal functions whose side effects, data transformations, or domain assumptions are not obvious.

JSDoc must explain the contract and domain reason, not restate the implementation. Include `@param`, `@returns`, and `@throws` where applicable. Clearly identify whether a tool is read-only or writes generated files.

## Verification

Tests must cover new domain behavior, invalid inputs, boundaries, and ordering rules. Before handing off a change, run the checks appropriate to its scope:

```text
npx tsc --noEmit -p tsconfig.server.json
npx tsc --noEmit -p tsconfig.spec.json
npm run test -- --watch=false --browsers=ChromeHeadless
npm run build
npm run inventory:assets:check
```

Report pre-existing failures separately from regressions. Never weaken a test or validation rule merely to make a check pass.

## Change discipline

Keep changes small and reversible. Separate generated artifacts from hand-authored source, do not silently alter API response shapes, and preserve algorithm, questionnaire, and content version information. Do not commit secrets, tokens, personal assessment data, or sensitive result content to logs or fixtures.
