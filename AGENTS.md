# WIDP AI Coding Instructions

These instructions apply to the entire repository and to every AI coding agent, automation tool, and human contributor using AI-generated changes.

## Required context

Before changing WIDP domain logic, scoring, result assembly, or profile assets, read the relevant material in `docs/`, especially:

* `docs/base.md`
* `docs/glossary-of-terms.md`
* `docs/result-assembly-business-rules.md`
* `docs/result-assets-normalization-refactor-plan.md`
* `docs/ai-docs/README.md`
* The task-specific governance files selected by that README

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

Use `backend/domain/widp-domain.ts` as the authoritative source for controlled
values, classification data, and canonical result keys. Frontend compatibility
copies must not be imported by backend production code. Do not create another
classification table or derive codes from arbitrary string initials.

## Documentation standard

Add or update JSDoc for every new or materially changed exported function, class, type, and business-rule constant. Also document internal functions whose side effects, data transformations, or domain assumptions are not obvious.

JSDoc must explain the contract and domain reason, not restate the implementation. Include `@param`, `@returns`, and `@throws` where applicable. Clearly identify whether a tool is read-only or writes generated files.

## Controller size and helpers

A controller file must not exceed 300 lines. If new or modified controller work would leave the file above 300 lines, extract cohesive logic into helper modules as part of the same change.

Controller-specific helpers belong in a sibling directory named `<controller-basename>.helpers/` at the same filesystem level as the controller file. Do not place controller-specific logic in a global utility directory. Helpers that are genuinely reusable across multiple controllers may live in an appropriately named shared module.

Extraction does not remove the JSDoc or unit-test requirements. Keep request/response orchestration in the controller and move parsing, transformation, validation, mapping, or other cohesive implementation logic into helpers.

## Security and frontend standards

Apply `docs/ai-docs/security.md` to all changes. Consider the current OWASP Top 10, OWASP API Security Top 10, and relevant ASVS controls during design, implementation, and review.

For frontend work, also apply `docs/ai-docs/frontend.md`: use BEM naming, nested SCSS, reusable mixins where appropriate, `rem` rather than `px`, and Flexbox rather than CSS Grid. Meet WCAG 2.2 AA expectations, preserve semantic HTML, and add valid structured data only where it is useful.

## Verification

Unit tests are required for every new feature, bug fix, refactor, parser, validator, service, component behavior, and business-rule change. Add or update tests in the same change as the implementation. Tests must cover expected behavior, invalid inputs, boundaries, error paths, and regressions appropriate to the work.

Documentation-only and generated-data-only changes may omit new unit tests when they introduce no executable behavior. The final handoff must explicitly state why the exception applies. Existing test failures do not remove the requirement to add and run targeted tests for new work.

Before handing off a change, run the checks appropriate to its scope:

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
