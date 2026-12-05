import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Credentials come from the API's local .env; only the database name changes.
const apiEnv = config({
  path: path.join(ROOT, 'apps/api/.env'),
  processEnv: {},
  quiet: true,
}).parsed;
const devUrl = apiEnv?.['DATABASE_URL'];
if (!devUrl) throw new Error('apps/api/.env has no DATABASE_URL');

const E2E_DB = 'sync-notes-e2e';
const databaseUrl = new URL(devUrl);
const devDb = databaseUrl.pathname.slice(1);
databaseUrl.pathname = `/${E2E_DB}`;
if (devDb === E2E_DB) {
  throw new Error(`Refusing to run: the dev database is already named ${E2E_DB}`);
}
if (!['localhost', '127.0.0.1'].includes(databaseUrl.hostname)) {
  // The suite wipes its database on every run: never point it at a remote server.
  throw new Error(`Refusing to run against non-local host ${databaseUrl.hostname}`);
}
const adminUrl = new URL(databaseUrl);
adminUrl.pathname = '/postgres';

export const E2E = {
  databaseName: E2E_DB,
  databaseUrl: databaseUrl.toString(),
  adminUrl: adminUrl.toString(),
  // Not the dev ports (3000/5173), so a running dev server is never reused.
  apiUrl: 'http://localhost:3100',
  webUrl: 'http://localhost:5174',
  user: { email: 'e2e@sync-notes.test', password: 'e2e-password-123' },
  storageState: path.join(ROOT, 'e2e/.auth/user.json'),
};
