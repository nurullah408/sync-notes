# apps/api — agent guide

NestJS 11 REST API, Prisma 7, PostgreSQL. Commands, Prisma migration rules and testing rules are
in the root `AGENTS.md`.

## Layout

One folder per module under `src/`, registered in `app.module.ts`.

- `auth/`: sign-in, sign-out, email OTP, token refresh, guards, `@GetUser()`
- `users/`: sign-up, profile, forgot and reset password, account deletion
- `notes/`: note CRUD and search (`notes.service.ts`), change-record sync (`sync.service.ts`)
- `folders/`, `sidebar/`: folder CRUD, and the tree the web sidebar reads
- `mail/`, `prisma/`, `interceptors/`: infrastructure

`AuthService.create` is an unused copy of `UsersService.create`. Sign-up lives in `users/`.

## Adding a module or route

- There is no `PrismaModule`: list the `Prisma` service in the module's `providers`.
- There is no global auth guard: a route is **public** unless it or its controller has
  `@UseGuards(JwtAuthGuard)`. JWTs are read from httpOnly cookies, not a bearer header.
- `@Throttle` does nothing on its own: add `@UseGuards(EmailThrottlerGuard)` too, which counts
  per `email` in the body. A spec that builds such a controller imports `ThrottlerModule`.
- Take the user with `@GetUser()` and pass `userId` as the service's first argument.
- The web app calls each controller from `apps/web/src/api/<entity>.api.ts`. Change both.

## Data access

- Put `userId` in every `where`. `update` or `delete` on a missing or foreign row throws P2025,
  which `PrismaExceptionFilter` turns into a 404. Other Prisma errors are 500s.
- The route `:id` (or a change record's `entityId`) names the row; drop any `id` in the body.
  Follow `NotesService.update`. Folder `PATCH` reads the body `id` instead; don't copy it.
- Notes and folders are soft-deleted (`isDeleted`). Sidebar and search filter them out;
  `notes.findAll` and `findOne` don't.
- The injectable `Prisma` class shares its name with the generated `Prisma` namespace: alias the
  namespace on import.
- The client is generated into `generated/` (git-ignored); `@prisma/client` is a path alias to it.
- Raw SQL only through the `$queryRaw` tagged template, never `$queryRawUnsafe`.

## Validation and responses

- The global `ValidationPipe` (`main.ts`) strips properties that have no validator decorator, so
  an undecorated DTO field silently arrives as `undefined`.
- Implicit conversion is on: a `boolean` field turns the string `"false"` into `true`.
- Return plain data. `TransformResponseInterceptor` wraps it as `{ statusCode, message, data }`,
  taking `message` from the returned object if it has one. Don't build a `{ data }` wrapper
  (`FoldersService.remove` does, and ends up nested).

## Two write paths

Notes and folders are written by REST **and** by `POST /notes/sync/changes`. A new or changed
field must work in both.

- Sync payloads are JSON strings the global pipe never sees: validate them with `toValidatedDto`.
- Each change record has its own transaction and is acknowledged only after it commits.
- An `update` record is partial, like `PATCH`.
- Note properties: rules live in `packages/shared`; a new field on a property must also be copied
  in `toPropertiesJson`, or it is never stored.

## Environment and mail

- Variables are listed in `README.md`. Never print or commit their values.
- Mail goes through the Mailgun API only; there is no local SMTP sink. With a real key in `.env`,
  sign-up, OTP resend and forgot-password send real email.

## Testing

`*.spec.ts` sits next to the code. One file: `pnpm --filter @sync-notes/api test notes.service`.

- Services: `Test.createTestingModule` with `{ provide: Prisma, useValue: double }`. See
  `notes/NoteProperties.persistence.spec.ts`, including its fake `$transaction`.
- HTTP behaviour (status codes, validation): a testing app plus `supertest`, with the same
  `ValidationPipe` options as `main.ts`. See `auth/PublicRoutes.spec.ts`.
- Don't add "should be defined" specs like the older controller ones.
- `test/app.e2e-spec.ts` is the Nest starter and boots against `.env`. Full-stack tests are in
  the root `e2e/`.
- Lint without rewriting files: `pnpm --filter @sync-notes/api exec eslint "{src,test}/**/*.ts"`
