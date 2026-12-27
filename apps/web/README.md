# SyncNotes Frontend

Vite + React 19 SPA: rich-text notes (Lexical), folders, and a sidebar tree.

## Stack

| Concern | Choice |
| --- | --- |
| Build | Vite 8 + TypeScript (project references) |
| Routing | TanStack Router, file-based (`src/routes`, `src/routeTree.gen.ts` is generated) |
| Data | TanStack Query + thin `src/api/*.api.ts` functions |
| UI state | zustand (`src/store/store.tsx`) — which modal is open, nothing server-owned |
| Styling | Tailwind v4 + design tokens in `src/styles/tokens.css` |
| Components | shadcn/Radix (`src/components/ui`, see `components.json`) |
| Editor | Lexical (`src/lib/lexical`, theme in `src/lib/constants.ts`) |

## Commands

Run from the repository root.

```sh
pnpm install
pnpm dev:web:local                      # http://localhost:5173, reads apps/web/.env
pnpm --filter @sync-notes/web test      # Vitest + jsdom
pnpm typecheck                          # shared, web, api and e2e
pnpm --filter @sync-notes/web lint      # eslint . (must be clean)
pnpm build:web                          # builds packages/shared, then tsc -b && vite build
```

`apps/web/.env` needs `VITE_BASE_URL`, the API's address (`http://localhost:3000` locally).

## Layout

```
src/
├─ routes/            file-based routes (-components, -hooks colocated per route)
├─ components/        app components; components/ui is shadcn-generated
├─ lib/
│  ├─ lexical/        editor theme helpers, node utils, plugins
│  ├─ api-client.ts   fetch wrapper + error normalisation
│  └─ constants.ts    shared constants
├─ api/               every network request, one module per resource
├─ queries/           TanStack Query queryOptions and keys
├─ store/             zustand UI store
└─ styles/tokens.css  primitives → light → dark → @theme inline
```

## Syncing

Notes are saved by debounced autosave and persisted through the REST API; the API is the
source of truth. There is no client-side database and no background sync engine — Dexie and
the `ChangeRecord`-based sync pipeline described in earlier revisions of this file were
removed.

The planned replacement (explicit change log, cursor-based pull, soft deletes) is documented
in [`docs/event-based-sync-plan.md`](docs/event-based-sync-plan.md). Treat that file as a
proposal, not as a description of the current code.

## Editor notes

- Theme lives in `EDITOR_THEME` (`src/lib/constants.ts`); Lexical resolves `theme.<key>` at
  runtime, so an invalid class or key fails silently.
- Plugins in `src/lib/lexical/plugins/` are mounted in `src/components/LexicalEditor.tsx`.
- Overlays follow one rule set: never unmount a Radix root to close it, never add
  `document`-level dismissal listeners, and let `modal` handle scroll locking.
  See [`AGENTS.md`](AGENTS.md) and `.agents/skills/editor-plugin/SKILL.md`.

## Docs

- [`AGENTS.md`](AGENTS.md) — conventions, guardrails, verification steps
- [`docs/TODO-note-links-backlinks-subpages.md`](docs/TODO-note-links-backlinks-subpages.md) — internal links / backlinks design
- [`docs/event-based-sync-plan.md`](docs/event-based-sync-plan.md) — proposed sync redesign
- [`docs/TODO-note-properties.md`](docs/TODO-note-properties.md) — note properties design and open items
