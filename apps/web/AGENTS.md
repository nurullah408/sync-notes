# apps/web — agent guide

Vite + React 19 SPA, no SSR.

## Layout

- `src/routes/**`: file-based routes
- `src/components/**`: app components. `ui/` is shadcn-generated: pass `className`, don't edit,
  keep `data-slot`
- `src/lib/lexical/**`: editor
- `src/api/`, `src/queries/`, `src/hooks/`: see Data layer
- `src/store/store.tsx`: zustand, UI state only
- `src/styles/tokens.css`: design tokens. `src/index.css`: Tailwind entry

## Editor (Lexical) — read this before touching anything under `src/lib/lexical`

The theme is `EDITOR_THEME` in `src/lib/constants.ts`. Lexical reads `theme.<key>` at
runtime, so a wrong key or a class that doesn't compile fails **silently** — check the DOM.

Registered nodes: `HeadingNode`, `QuoteNode`, `ListNode`, `ListItemNode`, `CodeNode`,
`CodeHighlightNode`, `TableNode`, `TableCellNode`, `TableRowNode`. A new node means: node
list in `LexicalEditor.tsx` + theme key + markdown transformer if it should round-trip.

Plugins live in `src/lib/lexical/plugins/` and are mounted in `LexicalEditor.tsx`.

Code blocks: `CodeHighlightPlugin` tokenizes them (Prism) and `CodeLanguagePlugin` draws their
language menus. An extra grammar is imported in the first and listed in `lib/lexical/code.ts`.
Loading a state skips node transforms, so `InitializePlugin` re-highlights after loading; any
update made while loading must carry `INITIALIZE_EDITOR_TAG`, or opening a note saves it.

- `EDITOR_THEME`'s type accepts any key, so typos aren't caught: check `lexical/LexicalEditor.d.ts`.
- Unused-looking theme keys (`internalLink`, `autocomplete`, `image`, `link`, `mark`, `hr`) are for
  planned nodes (`docs/TODO-note-links-backlinks-subpages.md`). Keep them.
- Don't portal into `anchorElement` unless the plugin API forces it
  (`DraggableBlockPlugin_EXPERIMENTAL` does).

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

- **Every design value comes from a token** (color, motion, radius, z-index, size); if one
  can't, say why in a comment. Copy the closest existing component, not a shadcn default.
- Colors: semantic names only (`bg-background`, `text-muted-foreground`, `bg-brand-soft`).
- Hover and open triggers: accent tokens with motion tokens; see `INTERACTIVE_SURFACE` in
  `src/lib/note-property-ui.ts` (it also overrides the ghost Button's two hover colors).
- `z-(--z-dropdown)` style z-index, `rounded-sm|md|lg|xl` radius (no `radius-*`).
- `no-scrollbar` hides a scrollbar; scrollbars are otherwise styled globally.
- Editor text is `text-editor`. Merge classes with `cn()`. Icons from `lucide-react`.
- After changing a class, confirm the rule exists in `dist/assets/*.css`.

## Data layer (lint enforces this)

- Requests: one `src/api/<entity>.api.ts` per backend controller folder, with URLs starting
  `${BASE_URL}/<entity>`. Only `src/api` uses `apiClient`; only `api-client.ts` calls `fetch`.
- Queries: `<name>QueryOptions` in `src/queries/*.queries.ts`, used as
  `useQuery(sidebarQueryOptions)` or `useQuery(noteQueryOptions(id))`.
- Cache: `queryClient` from `@/lib/query-client`, keys from `<name>QueryOptions.queryKey`.
- Mutations: shared ones are hooks in `src/hooks`; one-off ones use `useMutation` in the
  component with a `src/api` function.

## Testing

Tests sit next to the code; inside `routes/**` use `-`-prefixed folders so the router skips them.

- Test what the user does, at the highest level that is still fast (see
  `NoteProperties.test.tsx`). Query by role and accessible name.
- Autosave tests need fake timers **with** `shouldAdvanceTime: true` and
  `userEvent.setup({ advanceTimers })`, or every test hangs.

## Lint and types

Both are strict, and `eslint-disable` comments have no effect.

- `readJson<T>()` in `api-client.ts` is the only entry for untyped data: declare the real shape.
- `DOM.Iterable` in `tsconfig.app.json` is needed to iterate `querySelectorAll`.
