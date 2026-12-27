# SyncNotes API

NestJS REST API with Prisma and PostgreSQL. Conventions for changing it are in
[`AGENTS.md`](AGENTS.md).

## Setup

Run from the repository root, after `pnpm install`.

1. Start PostgreSQL. This uses the bundled Compose file; any local server works.

   ```sh
   docker compose -f apps/api/docker-compose.yml up -d
   ```

2. Create `apps/api/.env` (see [Environment](#environment)).
3. Generate the Prisma client, apply the migrations and start the API:

   ```sh
   pnpm --filter @sync-notes/api exec prisma generate
   pnpm --filter @sync-notes/api exec prisma migrate deploy
   pnpm dev:api:local      # http://localhost:3000
   ```

Swagger UI is served at `http://localhost:3000/api`.

## Environment

| Variable | Needed | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection. With the Compose file: `postgresql://postgres:postgres@localhost:5432/notesdb` |
| `DIRECT_URL` | no | Direct connection for migrations when `DATABASE_URL` is a pooler |
| `JWT_SECRET` | yes | Signs access tokens, which expire after 15 minutes |
| `JWT_REFRESH_SECRET` | yes | Signs refresh tokens |
| `JWT_ACCESS_TOKEN_MAX_AGE` | yes | Access cookie lifetime in milliseconds |
| `JWT_REFRESH_TOKEN_MAX_AGE` | yes | Refresh cookie lifetime in milliseconds |
| `MAILGUN_API_KEY` | yes | Any placeholder boots the API; sending mail then fails |
| `MAILGUN_DOMAIN` | yes | Mailgun sending domain |
| `MAILGUN_BASE_URL` | yes | Mailgun API base URL, e.g. `https://api.mailgun.net` |
| `MAIL_FROM` | yes | Sender address |
| `FRONTEND_URL` | no | Allowed CORS origin and base of password-reset links. `http://localhost:5173` is always allowed |
| `PORT` | no | Defaults to 3000 |
| `NODE_ENV` | no | `production` marks the auth cookies `Secure` |

## Commands

```sh
pnpm --filter @sync-notes/api test        # Jest unit and HTTP tests
pnpm --filter @sync-notes/api typecheck
pnpm --filter @sync-notes/api lint        # rewrites files (--fix)
pnpm build:api                            # builds packages/shared, then the API
pnpm test:e2e                             # Playwright: browser → API → PostgreSQL
```

## Deployment

The [`Dockerfile`](Dockerfile) takes the repository root as its build context. The container
runs `prisma migrate deploy` and then `node dist/src/main.js`.
