# AI Governance Guide

This directory contains the working instructions for AI-assisted development in the WIDP results service. The documents also serve as review checklists for human contributors.

Start with the root `AGENTS.md`, then load only the files relevant to the task:

| File | Use it when |
| --- | --- |
| [governance.md](governance.md) | Performing any AI-assisted project work. |
| [security.md](security.md) | Performing any change; security review is always required. |
| [jsdoc.md](jsdoc.md) | Adding or materially changing JavaScript or TypeScript. |
| [frontend.md](frontend.md) | Changing HTML, Angular templates/components, styles, or browser behavior. |
| [workflow.md](workflow.md) | Planning, implementing, testing, reviewing, and handing off work. |

## How to use these files

At the beginning of a task:

1. Read `AGENTS.md`, this file, `governance.md`, and `security.md`.
2. Add `jsdoc.md` for JavaScript or TypeScript changes.
3. Add `frontend.md` for any frontend change.
4. Read the WIDP business documents referenced by `AGENTS.md` when domain logic, scoring, results, or assets are involved.
5. Use `workflow.md` to select checks and prepare the handoff.

During implementation, treat these documents as acceptance criteria. If a requested change conflicts with them, surface the conflict rather than silently bypassing a control. Project-owner instructions can refine these rules, but changes to protected WIDP content still require the authority and process defined in the business documentation.

Unit tests are part of implementation, not optional follow-up work. Any executable change must add or update focused unit tests in the same change set.

Controller work must also enforce the 300-line limit and the controller-specific sibling-helper convention defined in `governance.md`.

At handoff, state:

* What changed and why.
* Which governance files applied.
* What security and accessibility considerations were checked.
* Which commands or manual checks ran and their outcomes.
* Which unit tests were added or updated, or why a documentation-only/generated-data-only exception applies.
* Any pre-existing failures, assumptions, or remaining risks.

Keep this directory small and practical. Add a new file only when a topic has enough distinct rules to justify its own review checklist, and update this index whenever files are added or renamed.
