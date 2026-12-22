---
paths:
  - "src/**/*.vue"
  - "src/assets/**/*.css"
  - "src/assets/**/*.scss"
---

<!-- Maintainer note: if a project deliberately uses another approach (Tailwind, Sass, a UI library's theme),
     replace this file with rules for that approach. -->

# Styling rules

## Default approach
- **Scoped CSS with design tokens:** `<style scoped>` in each component, values from `src/assets/styles/tokens.css`. Write plain CSS — native nesting and custom properties are fine.
- **Never add** Tailwind, UnoCSS, Bootstrap, Bulma, or any other CSS framework, utility-class library, or preprocessor (Sass, Less, PostCSS plugins) **unless I ask**. Don't suggest one as a "popular package" either.
- **If the project already uses a different approach** (it was set up with Tailwind, Sass, CSS modules, or a UI library's theme), follow what's there and don't mix approaches. Tell me which of the rules below don't apply.

## Rules

- Component styles go in `<style scoped>`. Global CSS lives only in `src/assets/styles/` (`tokens.css`, `base.css`) and is imported once in `main.ts`.
- Colours, spacing, radii, font sizes, shadows, and z-indexes come from custom properties in `src/assets/styles/tokens.css`: `color: var(--color-text-muted)`. No hard-coded hex values or magic pixel numbers in components.
- Need a new token? Add it to `tokens.css` (with a dark-theme value if the app has one) rather than inlining the value.
- If `tokens.css` doesn't exist yet, create it with: colours (`--color-bg`, `-surface`, `-border`, `-text`, `-text-muted`, `-primary`, `-primary-contrast`, `-success`, `-warning`, `-danger`), a spacing scale (`--space-1` … `--space-12`), radii, font families and sizes, shadows, z-index layers (`--z-dropdown`, `--z-modal`, `--z-toast`), and animation durations — light values only. List the breakpoints in a comment at the top (sm 640px, md 768px, lg 1024px, xl 1280px), and import the file once in `src/main.ts`.
- **Dark theme:** none by default. Add one only when I ask: to follow the system setting, put the dark values under `@media (prefers-color-scheme: dark)`; for a switch users control, put them under `:root.dark` and toggle the class with `useDark()` from `@vueuse/core`.
- Class names are kebab-case and describe what the element is (`.order-card__total`), not how it looks (`.red-bold`).
- Use `:deep()` only to style a child component's internals, and only when a prop or slot can't do it.
- No `!important`. No inline `style` except for truly dynamic values: `` :style="{ width: `${progress}%` }" ``.
- Mobile-first: base styles for small screens, `@media (min-width: …)` for larger ones, using the breakpoints listed in a comment at the top of `tokens.css` (custom properties don't work inside `@media`).
- Layout with flexbox/grid and `gap`; avoid margin hacks between siblings.
- Respect `prefers-reduced-motion` for animations longer than ~200 ms.

## Cursor on interactive elements
Every clickable element shows the pointer cursor. This is set once, globally, in `src/assets/styles/base.css` (imported once in `src/main.ts`, after `tokens.css`) — so it can't be forgotten per component. If `base.css` doesn't exist yet, create it with at least:
```css
/* Clickable elements always show the pointer; disabled ones show not-allowed; loading ones show progress. */
button,
[role='button'],
a[href],
summary,
label[for],
select,
input[type='checkbox'],
input[type='radio'],
input[type='button'],
input[type='submit'],
input[type='reset'],
input[type='file'] {
  cursor: pointer;
}

:disabled,
[aria-disabled='true'] {
  cursor: not-allowed;
}

[aria-busy='true'] {
  cursor: progress;
}
```
- Never override these with `cursor: default` or `cursor: auto` in component styles.
- Anything clickable must be a `<button>`, an `<a href>`, or a `<RouterLink>` so the global rule applies — never a `<div>` or `<span>` with `@click`. ESLint enforces this with no exceptions: a dialog's backdrop click lands on the `<dialog>` element itself (see `BaseDialog` in `vue-components.md`).
- If a custom element truly must be clickable (e.g. a third-party wrapper), give it `role="button"` or add `cursor: pointer` in its styles.
