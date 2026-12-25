# SyncNotes

pnpm workspace (pnpm 11.24, pinned via `devEngines`). Two apps, two packages:

| Path               | What                                                                                                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`         | Vite + React 19 + TanStack Router (file-based) + Lexical editor + Tailwind v4 + shadcn/Radix                                                                            |
| `apps/api`         | NestJS + Prisma + PostgreSQL                                                                                                                                            |
| `packages/lexical` | Shared editor helpers (`src/index.ts`, schemas, types, utils)                                                                                                           |
| `packages/shared`  | Domain code used by both apps (note properties: types, rules, pure edit helpers). Built with tsup to `dist/` (CJS for the API, ESM for Vite); types resolve from `src/` |
| `e2e`              | Playwright end-to-end tests: real browser → API → Postgres. See "End-to-end tests" below |

## Read the right file first

- Working in `apps/web/**` → read `apps/web/AGENTS.md`. It is **not** loaded automatically
  when the session starts at the repo root.
- Editor plugins or the editor theme → `.agents/skills/editor-plugin/SKILL.md`
- New colors, radii, z-index, type scale → `.agents/skills/design-tokens/SKILL.md`
- Skills live in `.agents/skills/<name>/`; each is symlinked from `.claude/skills/<name>` so
  Claude Code discovers it. A new skill needs both. `skills-lock.json` pins installed ones.

## Testing Conventions

### TDD Workflow

- Always write failing tests BEFORE implementation
- Test behaviour and logic, not markup. No test file per component: skip ones that would only
  restate the JSX
- Cover repeated cases with one table-driven test (`it.each`)
- Use AAA pattern: Arrange-Act-Assert
- One assertion per test when possible
- Test names describe behavior: "should_return_empty_when_no_items"

### Test-First Rules

- When I ask for a feature that adds behaviour or logic, write tests first
- Tests should FAIL initially (no implementation exists)
- Only after tests are written, implement minimal code to pass

## Commands

`pnpm install` — never npm/yarn, the lockfile is pnpm-only.

| Command                                                                                   | Purpose                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm build:shared`                                                                       | Build `packages/shared` to `dist/`. Both apps load `dist/` at runtime; the `dev:*`/`build:*` scripts below run it first                                                                                                                                                                   |
| `pnpm dev:shared`                                                                         | Rebuild `packages/shared` on change — run alongside a dev server when editing it                                                                                                                                                                                                          |
| `pnpm dev:web:local`                                                                      | Vite dev server (`apps/web`, reads `.env`)                                                                                                                                                                                                                                                |
| `pnpm dev:api:local`                                                                      | Nest watch mode (`apps/api`, reads `.env`)                                                                                                                                                                                                                                                |
| `pnpm typecheck`                                                                          | `tsc --noEmit` for `packages/shared`, `apps/web` and `apps/api` — the fast gate (no build needed)                                                                                                                                                                                         |
| `pnpm build:web`                                                                          | `tsc -b && vite build`                                                                                                                                                                                                                                                                    |
| `pnpm build:api`                                                                          | `nest build`                                                                                                                                                                                                                                                                              |
| `pnpm --filter @sync-notes/api exec prisma migrate status`                                | Which migrations the database in `apps/api/.env` (`DATABASE_URL`) has applied. Check the host it prints before any `migrate` command                                                                                                                                                      |
| `pnpm --filter @sync-notes/api exec prisma migrate dev --create-only --name <snake_case>` | Write a migration from `schema.prisma` changes **without applying it**. Read the SQL in `prisma/migrations/<timestamp>_<name>/migration.sql` first: it must contain only the change you meant. Before any `DROP`, count the rows                                                          |
| `pnpm --filter @sync-notes/api exec prisma migrate dev`                                   | Apply pending migrations to the local database and regenerate the client                                                                                                                                                                                                                  |
| `pnpm --filter @sync-notes/api exec prisma generate`                                      | Regenerate the client in `apps/api/generated/prisma` after a schema change                                                                                                                                                                                                                |
| `pnpm --filter @sync-notes/api exec prisma migrate deploy`                                | Apply committed migrations without creating new ones; what non-local databases use (`docker-compose.dev.yml` runs it on start). Never run `migrate dev` against them                                                                                                                      |
| `pnpm --filter @sync-notes/web lint`                                                      | `eslint .` — must be clean (no errors, no warnings)                                                                                                                                                                                                                                       |
| `pnpm --filter @sync-notes/api lint`                                                      | `eslint ... --fix` — must be clean; `pnpm lint` at the root runs both                                                                                                                                                                                                                     |
| `pnpm --filter @sync-notes/shared test`                                                   | Vitest for `packages/shared`: value rules, edit helpers, and a fast-check property test that random edit sequences keep every property valid                                                                                                                                              |
| `pnpm --filter @sync-notes/web test`                                                      | Vitest + jsdom + Testing Library (`vitest.config.ts`, setup in `src/test/setup.ts`). How to write one: `apps/web/AGENTS.md` → Testing                                                                                                                                                     |
| `pnpm --filter @sync-notes/api test`                                                      | Jest, run under `node --experimental-vm-modules` because `@nestjs/mapped-types` and class-validator ship ESM (plain `jest` cannot load them). Note properties: `notes/dto/NoteProperty.dto.spec.ts` (through the real `ValidationPipe`) and `notes/NoteProperties.persistence.spec.ts`. |
| `pnpm test:e2e`                                                                           | Playwright (Chromium). Not part of `pnpm test`: it builds and starts both apps (~30 s). Run before pushing UI or API changes |

`pnpm test` at the root runs every package's tests (shared, web, api); all must pass.

### End-to-end tests (`e2e/`)

- Playwright starts its own servers: the API on **3100** and a production web build
  (`vite preview`) on **5174**, so dev servers on 3000/5173 are never reused.
- They use their own database, **`sync-notes-e2e`**, on the Postgres in `apps/api/.env`.
  `global-setup.ts` creates it, runs `prisma migrate deploy`, **wipes it** and seeds one
  verified user (`e2e@sync-notes.test`) on every run. It refuses to run against a
  non-local host. Mail is disabled (fake `MAILGUN_API_KEY`).
- Each test makes its own uniquely titled notes, so tests run in parallel.
- Assert what was **stored** (`expectStored` polls `GET /notes/:id`), then reload, rather
  than waiting fixed times. Use `click()` + `expect(...).toBeChecked()`, not `check()`:
  controlled checkboxes update a tick later, and `check()` verifies only once.
- Only what needs the whole stack goes here (persistence across reloads, navigation,
  real layout). Rules and edge cases belong in the unit suites.
- First run on a new machine: `pnpm --filter @sync-notes/e2e exec playwright install chromium`.
  On Ubuntu 24.04+/WSL, Chromium also needs `libnss3 libnspr4 libasound2t64` (plus
  `fonts-liberation fonts-noto-color-emoji` for faithful text) from apt.
- Failures leave a trace: `pnpm --filter @sync-notes/e2e exec playwright show-trace e2e/test-results/<test>/trace.zip`.
Only `packages/shared` has a build; `packages/lexical` has no build or tests. Code in `packages/shared` must compile under `apps/web`'s
strict tsconfig (both apps type-check its `src/` directly) and must not depend on
class-validator, Prisma or React.

**Before committing:** `pnpm typecheck`, `pnpm --filter @sync-notes/web lint` and `pnpm test`. Add
`pnpm build:web` when you touched CSS or Tailwind class names — unknown utilities are
dropped silently at build time.

## Conventions

- Commits: `type: Sentence` with type ∈ `Feat` | `bugfix` | `refactor` | `misc`.
  Branches: `feature-*`, `bugfix-*`.
- Env: `.env` (local) and `.env.prod` per app. Never commit secrets.
- `apps/web/src/routeTree.gen.ts` is generated by the TanStack Router plugin — commit it,
  never hand-edit.
- `dist/` is build output. Never commit it.
- Fix causes, not symptoms: no `as any`, no `// eslint-disable` to silence a real hit. If a
  rule is genuinely wrong for this codebase, change the rule in the config **with a comment
  explaining why** — that is how every exception in `eslint.config.js` is written.

## TypeScript strictness

Both apps compile with `strict` and more. Expect these to bite:

- `noUncheckedIndexedAccess` — `arr[i]` and `record[key]` are `T | undefined`. Narrow
  (`if (!item) continue;`) instead of asserting with `!`.
- `exactOptionalPropertyTypes` — you cannot assign `undefined` to an optional property;
  either omit the key or widen the type.
- `noPropertyAccessFromIndexSignature` — env/record access needs `obj["KEY"]`, unless the key
  is declared (`apps/web/src/vite-env.d.ts` declares `VITE_BASE_URL`).
- `noImplicitOverride` — subclass members need `override`; use `declare override`/`declare`
  when only the type changes.
- `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`.

`apps/web` additionally uses type-aware linting (`recommendedTypeChecked`), so
`no-floating-promises`, `no-misused-promises` and the `no-unsafe-*` family are enforced.
Untyped data enters the app through exactly one function, `readJson<T>()` in
`src/lib/api-client.ts`. See `apps/web/AGENTS.md`.

## Guardrails

- Every color, radius, z-index and editor type size comes from
  `apps/web/src/styles/tokens.css`. No arbitrary values (`text-[#abc]`, `z-[1000]`,
  `radius-md` — note that is not a Tailwind class, it is `rounded-md`).
- `apps/web/src/components/ui/*` is shadcn-generated (`apps/web/components.json`). Pass
  `className` instead of editing generated files; keep the `data-slot` attributes intact.
- Some `EDITOR_THEME` keys look unused but are scaffolding for planned nodes
  (`internalLink`, `autocomplete`, `image`, `link`, `mark`, `hr`) — see
  `apps/web/docs/TODO-note-links-backlinks-subpages.md`. Don't delete them as dead code.
- `apps/web/README.md` used to describe a Dexie/IndexedDB sync engine that no longer
  exists. The live design is `apps/web/docs/event-based-sync-plan.md`.
