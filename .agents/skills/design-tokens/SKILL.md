---
name: design-tokens
description: Add or change a color, radius, z-index, shadow or type-scale token in apps/web, or wire a new Tailwind utility to an existing token. Use when a design value is missing, a token renders as no CSS, or a theme key needs a color.
---

# Design tokens

Single source: `apps/web/src/styles/tokens.css`. Tailwind v4, no `tailwind.config.js` —
tokens are declared in CSS and consumed as utilities.

## The four layers

Every value exists in all four, in this order:

| Layer | Syntax | Contains |
| --- | --- | --- |
| 1. Primitives | `@theme { --color-brand-500: oklch(…); }` | raw ramps: `--color-neutral-*`, `--color-brand-*`, `--color-success-500` |
| 2. Semantic light | `:root { --brand: var(--color-brand-600); }` | `--background`, `--foreground`, `--brand`, `--link`, `--chart-1`, … |
| 3. Semantic dark | `.dark { --brand: var(--color-brand-500); }` | **every** variable from layer 2 redefined |
| 4. Utility mapping | `@theme inline { --color-brand: var(--brand); }` | what makes `bg-brand` / `text-brand` exist |

Skipping layer 4 means the token exists but no utility compiles. Skipping layer 3 means the
token is wrong in dark mode.

## Add a color

Example — the syntax-highlight palette (`--chart-1..5`, used by `EDITOR_THEME.codeHighlight`):

```css
/* 2. light */
--chart-1: oklch(0.52 0.22 268);
/* 3. dark */
--chart-1: oklch(0.72 0.16 268);
/* 4. mapping */
--color-chart-1: var(--chart-1);
```

Then `text-chart-1` / `bg-chart-1` exist. Prefer semantic names (`--link`, `--brand-soft`,
`--chart-3`) over literal ones (`--blue-500`), and keep the hue in the same family as
`--color-brand-*` (268) so new surfaces look native.

## Add a radius / z-index / shadow / type step

- Radius: add to `@theme inline` as `--radius-<name>`, derive from `--radius` where possible.
  Tailwind turns it into `rounded-<name>`; there is no `radius-<name>` utility.
- z-index: `--z-sticky|sidebar|dropdown|overlay|modal|toast` in `:root`, used as
  `z-(--z-dropdown)`. Never hardcode `z-[1000]`; it outranks every modal and toast.
- Type: `--text-<name>` **and** `--text-<name>--line-height` in `@theme` produce a
  `text-<name>` utility that sets both. The editor body uses `--text-editor` (17px / 1.75);
  headings still use the `text-4xl…xl` steps from `EDITOR_THEME`.
- Editor theme colors referencing tokens (`codeHighlight`, `text`, `link`, …) live in
  `src/lib/constants.ts` (`EDITOR_THEME`), not in CSS.

## Verify

Tailwind v4 is JIT and **silently drops** unknown utilities — a missing token is not an
error, just an unstyled element. After any token change:

```sh
pnpm --filter @sync-notes/web build
grep -o "\.text-chart-1{[^}]*}" dist/assets/*.css   # must print a rule
grep -o "\-\-chart-1:[^;]*;" dist/assets/*.css      # must appear twice: light + dark
```

If the grep is empty, the mapping in layer 4 is missing, the token name is misspelled, or
nothing uses the utility yet (Tailwind only emits used classes).

## Traps

- `scrollbar-width-none` and `radius-md` are not Tailwind classes — `no-scrollbar` and
  `rounded-md` are.
- `--text-<name>--line-height` is required; without it the utility only sets `font-size`.
- Light **and** dark must both be updated; `.dark` is a hard override, not a fallback.
- Contrast: check new colors against `--background` and `--editor-code-bg`, in both themes.
