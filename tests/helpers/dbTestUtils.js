import fs from 'fs';
import path from 'path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

const MIGRATION_FILES = [
  '001_init_ledger.sql',
  '002_wallet.sql',
  '003_audit.sql',
  '004_wallet_engine.sql',
  '005_sync_outbox.sql',
  '006_token_economy.sql',
  '007_workspace_wallets.sql',
  '008_workspaces.sql',
  '009_workspace_isolation.sql',
  '010_workspace_limits.sql',
  '011_workspace_policies.sql',
  '012_workspace_billing_cycle.sql',
  '013_users.sql',
  '014_workspace_members_roles.sql',
  '015_workspace_invites.sql',
  '016_workspace_plan.sql',
  '017_workspace_billing.sql'
];

export async function createTestDb() {
  const client = new PGlite();
  await runMigrations(client);
  const db = drizzle(client);
  return { db, client };
}

export async function createTestClient() {
  return new PGlite();
}

async function runMigrations(client) {
  for (const file of MIGRATION_FILES) {
    const migrationPath = path.join(process.cwd(), 'migrations', file);
    const sql = fs.readFileSync(migrationPath, 'utf8');
    await client.exec(sql);
  }
}

export async function migrate(client) {
  await runMigrations(client);
}

export async function closeTestDb(client) {
  await client.close();
}
