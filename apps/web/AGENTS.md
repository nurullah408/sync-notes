# apps/web — agent guide

Vite + React 19 SPA, no SSR. `src/main.tsx` → `src/App.tsx`.

## Layout

| Path | Responsibility |
| --- | --- |
| `src/routes/**` | TanStack Router, file-based. `src/routeTree.gen.ts` is generated. |
| `src/components/ui/**` | shadcn/Radix primitives, generated — pass `className`, don't restyle in place |
| `src/components/**` | app components (`lexical-editor.tsx`, `modals/`, `sidebar`) |
| `src/lib/lexical/**` | editor: `utils.ts` (node helpers), `plugins/**`, `classes/**` |
| `src/api/*.api.ts` | thin API functions; `src/lib/api-client.ts` wraps them |
| `src/lib/query-keys.ts` | TanStack Query keys — always come through here |
| `src/store/store.tsx` | zustand, UI state only (which modal is open) |
| `src/styles/tokens.css` | design tokens; `src/index.css` is the Tailwind entry |

## Editor (Lexical) — read this before touching anything under `src/lib/lexical`

The theme is `EDITOR_THEME` in `src/lib/constants.ts`. Lexical reads `theme.<key>` at
runtime, so a wrong key or a class that doesn't compile fails **silently** — check the DOM.

Registered nodes: `HeadingNode`, `QuoteNode`, `ListNode`, `ListItemNode`, `CodeNode`,
`CodeHighlightNode`, `TableNode`, `TableCellNode`, `TableRowNode`. A new node means: node
list in `lexical-editor.tsx` + theme key + markdown transformer if it should round-trip.

Plugins live in `src/lib/lexical/plugins/` and are mounted in `lexical-editor.tsx`.

### Overlay rules (each one of these was a real bug)

1. **Never conditionally unmount a Radix overlay root.** Keep `<DropdownMenu open={...}>`
   mounted and let `Presence` own the unmount, otherwise `data-closed:animate-out` never
   runs and the menu disappears with no closing animation.
2. **Radix owns dismissal.** Don't add `document` `pointerdown` / `keydown` / `scroll`
   listeners. A capture-phase `scroll` listener also receives scrolls *inside* the menu
   content, and a `pointerdown` listener unmounts the menu before `onSelect` can fire.
3. **`modal` (the Radix default) is what locks page scrolling** — it wraps the content in
   RemoveScroll with the menu as the only scrollable shard. Don't hand-roll `overflow`.
4. **Radix menus have no anchor slot.** When the anchor is a computed rect rather than a
   real element, use a `pointer-events-none` `aria-hidden` proxy pinned to that rect, and
   keep the rect alive past `open` — dropping it re-anchors the popper mid-exit.
5. **Never make the Lexical drag grip a `DropdownMenuTrigger`.** The trigger calls
   `preventDefault()` on `pointerdown`, which cancels the native `dragstart` that
   `DraggableBlockPlugin_EXPERIMENTAL` depends on.
6. `DropdownMenu` for command lists, `Popover` for arbitrary panels/forms.

### Measurement

Overlays that track the editor must measure in a rAF and write `style` directly —
see `FloatingBarPlugin` and `TableActionButtonsPlugin`. Do not hold per-frame geometry in
React state; it re-renders on every scroll tick. Keep React state for *identity* only
(which table/menu is open).

Tables: `TablePlugin` runs with `hasHorizontalScroll`; `TableActionButtonsPlugin` renders
the row/column strips and must obey the overlay rules above.

## Styling

Tailwind v4 with tokens from `src/styles/tokens.css` (4 layers: primitives → light →
dark → `@theme inline` mapping).

- **Every design value comes from a token** (color, motion, radius, z-index, size) unless
  there is a stated reason not to — write the reason in a comment. Before styling something
  new, copy the classes of the closest existing component instead of a shadcn default.
- Colors: semantic names only — `bg-background`, `text-muted-foreground`, `border-border`,
  `bg-brand-soft`, `text-chart-*`. Never hardcode a hue.
- Interactive surfaces (hover, an open menu's trigger) use the accent tokens:
  `hover:bg-accent hover:text-accent-foreground`, plus `aria-expanded:` for triggers, timed
  with `duration-(--duration-fast) ease-(--ease-standard)` (the motion tokens drop to 0ms
  under reduced motion). The ghost `Button` variant hovers `bg-muted` **and**
  `dark:hover:bg-muted/50`; override both through `className` — see `INTERACTIVE_SURFACE`
  in `src/lib/note-property-ui.ts`.
- z-index: `z-(--z-dropdown)`, `z-(--z-modal)`, … Never `z-[1000]`.
- Radius: `rounded-sm|md|lg|xl` (mapped to `--radius`). There is no `radius-*` utility.
- Hide a scrollbar with `no-scrollbar` (shadcn preset utility). `scrollbar-width-none` is
  not a Tailwind class.
- Scrollbars are styled globally (`@layer base` in `src/index.css`), neutral gray:
  `--scrollbar-thumb`/`-thumb-hover`/`-track`/`-size` in `tokens.css`. Chromium/Safari use
  `::-webkit-scrollbar` (6px, the only way below `thin`), Firefox the standard `thin`.
  New scroll containers need nothing; `no-scrollbar` hides one.
- Editor body text: `text-editor` (`--text-editor`, 17px / 1.75).
- Merge classes with `cn()` from `@/lib/utils` (clsx + tailwind-merge).
- Icons: `lucide-react`, matching the generated UI.
- Tailwind **drops unknown utilities without error**, including a token that doesn't exist
  (`text-chart-9`) and a token used before it is defined. After changing a class, rebuild
  and confirm the rule exists in `dist/assets/*.css`.

Adding a token → `.agents/skills/design-tokens/SKILL.md`.

## Data layer

TanStack Query + `src/api/*.api.ts` + `QUERY_KEYS` in `src/lib/query-keys.ts`. Mutations
live in `src/routes/**/-hooks` (`useNoteMutations`, `useSidebarMutations`). Autosave is
debounced with `useDebouncedCallback`; don't add un-debounced writes per keystroke.

## Verify

```sh
pnpm --filter @sync-notes/web typecheck   # tsc -b --noEmit, must be clean
pnpm --filter @sync-notes/web build       # also validates Tailwind class output
pnpm --filter @sync-notes/web lint        # must be clean; no warnings either
```

## Testing

`pnpm --filter @sync-notes/web test` (Vitest, jsdom). Tests sit next to the code as
`*.test.ts(x)`; inside `routes/**` keep them in `-`-prefixed folders so the router ignores them.

- Test what the user does, at the highest level that is still fast. Note properties are
  tested through `NoteProperties` mounted on the real `queryClient` with a `save` spy
  (`-components/NoteProperties.test.tsx`): that covers the hook, editors and cache together.
  Query by role and accessible name, never by class or test id.
- Autosave tests need fake timers **with** `shouldAdvanceTime: true` and
  `userEvent.setup({ advanceTimers })`. Without `shouldAdvanceTime`, user-event's own
  `setTimeout` never fires and every test hangs; `delay: null` does not fix it.
- `vitest.config.ts` runs the React Compiler (like production) but not the TanStack Router
  plugin, which would regenerate `routeTree.gen.ts`.
- `src/test/setup.ts` stubs the layout APIs jsdom lacks for Radix menus/popovers.

## Rules the toolchain enforces

`tsconfig.app.json` runs `strict` plus `noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, `noImplicitOverride`,
`noImplicitReturns`, `noUnusedLocals/Parameters`, `noFallthroughCasesInSwitch`,
`allowUnreachableCode: false`, `allowUnusedLabels: false`.

`eslint.config.js` runs `recommendedTypeChecked` (type-aware) plus the react-hooks and
react-refresh presets. Consequences you will hit:

- `no-floating-promises` — `navigate()`, `mutateAsync()` and friends return promises.
  `await` them inside async functions, or prefix with `void` in a sync handler.
- `no-misused-promises` — only *attributes* are relaxed (React ignores the returned
  promise). Async functions passed as arguments or returned values are still errors.
- `only-throw-error` — the allowlist permits TanStack Router's thrown `Redirect`; nothing
  else may be thrown as control flow.
- `no-unsafe-*` are enforced. Untyped data has exactly one entry point:
  `readJson<T>(response)` in `src/lib/api-client.ts`. Every API module declares its shape
  there (`readJson<ApiResponse<Note>>(response)`); don't read `response.json()` directly, and
  don't widen the generic to `unknown` to dodge a mismatch — that means the declared type is
  wrong.

If a rule is wrong for this codebase, change it in `eslint.config.js` **with a comment
saying why**. A per-line `// eslint-disable` will be rejected in review.

## Gotchas

- `tsconfig.app.json` uses `lib: ["ES2023", "DOM", "DOM.Iterable"]`. `DOM.Iterable` is
  required to iterate `querySelectorAll` results — don't remove it.
- `EDITOR_THEME` is `satisfies EditorThemeClasses`, but that interface ends with
  `[key: string]: any`, so **typos in theme keys are not caught**. Cross-check against
  `lexical/LexicalEditor.d.ts`.
- Prefer pointer-anchored DOM position over portalling into `anchorElement` unless the
  Lexical plugin API forces it (`DraggableBlockPlugin_EXPERIMENTAL` requires it).
- `src/routeTree.gen.ts` and `src/components/ui/**` are generated. Regenerate, don't hand-edit.
