import bcrypt from 'bcryptjs';
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { E2E, ROOT } from './env';

/**
 * Runs after the servers are up (Prisma connects lazily, so the API does not
 * need the database at boot): create the e2e database, apply the committed
 * migrations, wipe it and seed one verified user. Never touches the dev DB.
 */
export default async function globalSetup() {
  const admin = new pg.Client({ connectionString: E2E.adminUrl });
  await admin.connect();
  const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [
    E2E.databaseName,
  ]);
  if (!rowCount) await admin.query(`CREATE DATABASE "${E2E.databaseName}"`);
  await admin.end();

  execFileSync('pnpm', ['--filter', '@sync-notes/api', 'exec', 'prisma', 'migrate', 'deploy'], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: E2E.databaseUrl },
    stdio: 'pipe',
  });

  const db = new pg.Client({ connectionString: E2E.databaseUrl });
  await db.connect();
  await db.query('TRUNCATE "Note", "Folder", "User" RESTART IDENTITY CASCADE');
  await db.query(
    'INSERT INTO "User" (email, password_hash, "isVerified") VALUES ($1, $2, true)',
    [E2E.user.email, await bcrypt.hash(E2E.user.password, 10)],
  );
  await db.end();
}
