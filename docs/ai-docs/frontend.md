# Frontend Governance

## Styling architecture

Use BEM naming and component-scoped SCSS. Nest SCSS to reflect the BEM block without creating selectors that depend on DOM depth.

```scss
.result-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;

  &__heading {
    font-size: 1.25rem;
  }

  &__content {
    display: flex;
    flex-wrap: wrap;
  }

  &--professional {
    border-color: var(--color-accent);
  }
}
```

Required styling rules:

* Use BEM blocks, elements, and modifiers; avoid ambiguous utility-like component names.
* Use SCSS nesting around `&__element`, `&--modifier`, states, and media queries. Avoid deep descendant chains and excessive specificity.
* Prefer `rem` for typography, spacing, sizing, breakpoints, and border radii. Do not introduce `px` when a scalable `rem` value works.
* Do not use CSS Grid. Use Flexbox for layout and wrapping.
* Create focused SCSS mixins for genuinely repeated responsive, typography, focus, or layout patterns. Do not create one-use abstractions.
* Reuse design tokens and CSS custom properties for colors, spacing, typography, and states instead of scattering literals.
* Design responsively without assuming a fixed viewport or browser font size.

## Accessibility

Target [WCAG 2.2 Level AA](https://www.w3.org/WAI/WCAG22/quickref/) for new and materially changed interfaces.

* Start with semantic HTML: landmarks, headings in logical order, lists, buttons, links, tables, labels, fieldsets, and legends.
* Use native elements before ARIA. ARIA must supplement semantics, not replace or contradict them.
* Make all interactions keyboard operable with a visible focus indicator and logical focus order.
* Provide programmatic names, instructions, validation messages, and error associations for form controls.
* Do not communicate meaning through color, position, shape, or motion alone.
* Maintain adequate text and non-text contrast in every state.
* Provide text alternatives for meaningful images and empty alternatives for decorative images.
* Respect zoom, text reflow, user font settings, reduced motion, and high-contrast preferences.
* Manage focus deliberately for dialogs, route changes, dynamic errors, and newly revealed content.
* Avoid automatic motion, flashing content, surprise context changes, and inaccessible time limits.

Accessibility tests should include automated checks where available plus keyboard and semantic review. Automated tools do not replace manual verification.

## Markup and schemas

Templates must use valid, semantic HTML and typed view models. Keep presentation separate from scoring and content selection logic.

Use Schema.org JSON-LD only when the page represents content for which a relevant schema exists and the structured data accurately matches visible content. Validate structured data before release. Do not add irrelevant, misleading, or hidden metadata for search engines.

For application data and API responses, use explicit TypeScript types and runtime validation at trust boundaries. Do not treat Schema.org metadata as an application data contract.

## Angular practices

* Keep components focused on presentation and interaction; place reusable data access and domain behavior in services or domain modules.
* Prefer observable or explicit state flows over hidden mutation.
* Use `trackBy` for repeated dynamic collections where it materially prevents unstable rendering.
* Avoid unsafe HTML bindings. Document and sanitize any unavoidable approved legacy-content boundary.
* Ensure loading, empty, error, disabled, and success states are accessible and visually defined.

## Frontend review checklist

* BEM naming and appropriately nested SCSS.
* Flexbox only; no new CSS Grid declarations.
* Scalable `rem` sizing instead of new `px` values where practical.
* Shared tokens and mixins used where repetition warrants them.
* Semantic HTML and WCAG 2.2 AA considerations reviewed.
* Keyboard, focus, labels, errors, contrast, zoom, and reduced motion checked.
* Structured data is relevant, valid, and consistent with visible content.
* No scoring, authorization, or sensitive business rule is enforced only in the browser.
* Unit tests cover component and service behavior, including interaction, state, validation, and accessible error handling where applicable.
