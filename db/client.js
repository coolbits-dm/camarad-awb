import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { validateEnv } from '../config/loadEnv.js';

const { Pool, types } = pg;
const BIGINT_OID = 20;
types.setTypeParser(BIGINT_OID, (val) => val);

const DEFAULT_DATABASE_URL =
  'postgres://stripe_billing:stripe_billing@localhost:5432/stripe_billing';

let poolInstance = null;
let dbInstance = null;

function resolveConnectionString() {
  const connectionString = process.env.DATABASE_URL;
  if (connectionString) {
    validateEnv(process.env);
    return connectionString;
  }
  return DEFAULT_DATABASE_URL;
}

function getPoolInternal() {
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: resolveConnectionString()
    });
  }
  return poolInstance;
}

export function getDb() {
  if (!dbInstance) {
    dbInstance = drizzle(getPoolInternal());
  }
  return dbInstance;
}

export const pool = getPoolInternal();

export async function closeDb() {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
    dbInstance = null;
  }
}
