# AI-Assisted Development Workflow

## 1. Orient

Read the root `AGENTS.md`, the governance index, core governance, and security guidance. Add JSDoc and frontend guidance based on task scope. Review relevant WIDP business documents before touching domain behavior or assets.

Inspect the worktree and existing implementation. Preserve unrelated user changes. Identify affected contracts, trust boundaries, protected data, and verification commands.

## 2. Plan

State the intended outcome, assumptions, and risk level. Break high-risk work into reversible stages. For migrations, begin with an inventory and dry-run manifest. For security-sensitive work, record a concise threat model.

Define acceptance criteria that include:

* Functional behavior and invalid-input behavior.
* Security and privacy constraints.
* JSDoc requirements.
* Accessibility and frontend rules when applicable.
* Required unit tests and compatibility expectations.
* Asset checksum parity when applicable.

## 3. Implement

Use canonical modules and existing abstractions. Keep edits focused and deterministic. Add or update JSDoc and unit tests while changing code rather than as later cleanup. Do not bypass validation, tests, authorization, accessibility, or protected-content controls to accelerate delivery.

For each executable change, add focused unit tests for the normal path and relevant invalid, boundary, error, and regression cases. Tests should exercise public behavior and avoid coupling unnecessarily to implementation details.

When working on a controller, count its resulting lines before handoff. If it exceeds 300 lines, extract cohesive logic according to the controller-helper placement rule in `governance.md`. Do not postpone the extraction when the current change caused or extended the violation.

For frontend work, build semantic markup first, apply BEM and nested SCSS, use Flexbox and scalable units, then verify interactive states and accessibility.

## 4. Verify

Run checks proportionate to scope. The current core commands are:

```text
npx tsc --noEmit -p tsconfig.server.json
npx tsc --noEmit -p tsconfig.spec.json
npm run test -- --watch=false --browsers=ChromeHeadless
npm run build
npm run inventory:assets:check
```

Also inspect the diff and run security, lint, accessibility, API, or migration checks relevant to the change. Do not hide pre-existing failures; identify them separately and confirm that new targeted tests pass.

Documentation-only and generated-data-only work may omit new unit tests when no executable behavior changes. Record the exception in the handoff instead of implying tests were unnecessary by default.

## 5. Review

Review the change as an attacker, an assistive-technology user when frontend work is involved, and a future maintainer.

Ask:

* Can untrusted input cross a boundary without validation or encoding?
* Can authorization, tenant isolation, or Class C restrictions be bypassed?
* Could logs or errors expose sensitive data?
* Does JSDoc accurately describe contracts, errors, and side effects?
* Does frontend work follow BEM, SCSS, Flexbox, scalable units, semantics, and WCAG?
* Are generated files deterministic and source assets unchanged?
* Are domain rules centralized and regression-tested?
* Did every executable change add or update meaningful unit tests?
* Is every new or modified controller at or below 300 lines, with controller-specific helpers in its sibling helper directory?

## 6. Hand off

Lead with the outcome. List material files changed, unit tests added or updated, checks and results, pre-existing failures, and remaining risks or approvals. If a permitted test exception applies, state why. Provide a focused commit message when requested. The repository should contain enough documentation and tests for another contributor to understand the change without the original AI conversation.
