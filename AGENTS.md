# SyncNotes

pnpm 11 workspace. Never use npm or yarn.

- `apps/web`: Vite, React 19, TanStack Router and Query, Lexical, Tailwind v4, shadcn/Radix
- `apps/api`: NestJS, Prisma, PostgreSQL
- `packages/shared`: note-property domain code for both apps. Both compile its `src/` for types
  and load `dist/` at runtime. No class-validator, Prisma or React in it
- `packages/lexical`: editor helpers, no build or tests
- `e2e`: Playwright (browser → API → Postgres)

## Read first

- `apps/web/**`: `apps/web/AGENTS.md` (not loaded at session start)
- `apps/api/**`: `apps/api/AGENTS.md` (not loaded at session start)
- Editor plugins or theme: `.agents/skills/editor-plugin/SKILL.md`
- New design tokens: `.agents/skills/design-tokens/SKILL.md`
- A new skill lives in `.agents/skills/<name>/` with a symlink in `.claude/skills/<name>`

## Testing

- New behaviour, logic and bug fixes: write a failing test first, then the minimal code.
- Test behaviour, not markup. No test file per component.
- Arrange-Act-Assert, `it.each` for repeated cases, names like `should_return_empty_when_no_items`.

## Commands

- `pnpm dev:web:local`, `pnpm dev:api:local`: dev servers, each reads its app's `.env`.
  Add `pnpm dev:shared` when editing `packages/shared`
- Before committing: `pnpm typecheck`, `pnpm lint` (the API's lint rewrites files), `pnpm test`.
  Add `pnpm build:web` after CSS or class-name changes: Tailwind drops unknown utilities silently
- `pnpm test:e2e`: run it only when integrating new API endpoints, not for every feature
- One package: `pnpm --filter @sync-notes/<web|api|shared> <script>`
- API Jest needs `--experimental-vm-modules` (ESM dependencies): use the `test` script, not `jest`

### Prisma (`pnpm --filter @sync-notes/api exec prisma ...`)

- `migrate status` first: check the host it prints before any `migrate` command
- `migrate dev --create-only --name <snake_case>`: read the SQL before applying. It must contain
  only the change you meant. Before any `DROP`, count the rows
- `migrate dev`: local only. Other databases get `migrate deploy`
- `generate` after a schema change

### End-to-end

- Own servers (API 3100, web 5174) and database `sync-notes-e2e`, **wiped** on every run. Mail is off.
- Tests run in parallel: each makes its own uniquely titled notes.
- Assert what was stored (`expectStored`), then reload. No fixed waits. Use `click()` then
  `toBeChecked()`, not `check()`: controlled checkboxes update a tick later.
- Only what needs the whole stack. Edge cases go in unit tests.
- Setup: `pnpm --filter @sync-notes/e2e exec playwright install chromium`; Ubuntu/WSL also needs
  `libnss3 libnspr4 libasound2t64`.

## Conventions

- Commits: `type: Sentence`, type `Feat` | `bugfix` | `refactor` | `misc`. Branches: `feature-*`, `bugfix-*`.
- Comments only for what the code can't say.
- No `as any`. Don't weaken lint or type rules without the user's approval; an approved exception
  goes in the config with a comment saying why.
- Never commit secrets (`.env`, `.env.prod`) or `dist/`. Commit `routeTree.gen.ts`, never hand-edit it.
