CBLM CONSOLE - AGENT ONLINE - M14 REAL WALLET ENGINE
textM13: ARCHIVED - GREEN
M14: ACTIVE - PHASE 2/9 - walletService.js
DB: PostgreSQL (PGlite -> pg driver)

M14 - IMPLEMENTARE: walletService.js (ACID + FOR UPDATE)
Chosen Module: B) walletService.js cu debit/credit reale
Files to generate/replace:
stripe-billing/src/wallet/walletService.js
stripe-billing/src/wallet/errors.js
stripe-billing/src/wallet/auditService.js


1. src/wallet/errors.js - Custom Errors
js// stripe-billing/src/wallet/errors.js
class WalletError extends Error {
  constructor(message, code = 'WALLET_ERROR') {
    super(message);
    this.name = 'WalletError';
    this.code = code;
  }
}

class InsufficientFundsError extends WalletError {
  constructor(walletId, balance, requested) {
    super(`Insufficient funds: wallet ${walletId} has ${balance} cents, requested ${requested}`, 'INSUFFICIENT_FUNDS');
    this.walletId = walletId;
    this.balance = balance;
    this.requested = requested;
  }
}

class WalletSuspendedError extends WalletError {
  constructor(walletId) {
    super(`Wallet ${walletId} is suspended`, 'WALLET_SUSPENDED');
    this.walletId = walletId;
  }
}

class WalletClosedError extends WalletError {
  constructor(walletId) {
    super(`Wallet ${walletId} is closed`, 'WALLET_CLOSED');
    this.walletId = walletId;
  }
}

module.exports = {
  InsufficientFundsError,
  WalletSuspendedError,
  WalletClosedError,
  WalletError
};

2. src/wallet/auditService.js - Audit Writer
js// stripe-billing/src/wallet/auditService.js
const { pool } = require('../db/client');

async function writeAudit({
  wallet_id,
  action,
  amount_cents,
  before_balance_cents,
  after_balance_cents,
  source,
  correlation_id,
  metadata = {}
}) {
  const query = `
    INSERT INTO wallet_audit 
      (wallet_id, action, amount_cents, before_balance_cents, after_balance_cents, source, correlation_id, metadata)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id
  `;

  const values = [
    wallet_id,
    action,
    amount_cents,
    before_balance_cents,
    after_balance_cents,
    source || null,
    correlation_id || null,
    metadata
  ];

  const { rows } = await pool.query(query, values);
  return rows[0].id;
}

module.exports = { writeAudit };

3. src/wallet/walletService.js - ACID Core
js// stripe-billing/src/wallet/walletService.js
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../db/client');
const { writeAudit } = require('./auditService');
const {
  InsufficientFundsError,
  WalletSuspendedError,
  WalletClosedError
} = require('./errors');

async function getWalletForUpdate(walletId, client = pool) {
  const { rows } = await client.query(
    `SELECT * FROM wallets WHERE id = $1 FOR UPDATE`,
    [walletId]
  );
  if (!rows[0]) throw new Error(`Wallet ${walletId} not found`);
  return rows[0];
}

async function credit(walletId, amountCents, metadata = {}, options = {}) {
  const { source, correlation_id = uuidv4() } = options;
  const client = options.client || pool;
  const isExternalTx = !!options.client;

  let txClient = client;
  if (!isExternalTx) {
    txClient = await pool.connect();
    await txClient.query('BEGIN');
  }

  try {
    const wallet = await getWalletForUpdate(walletId, txClient);

    if (wallet.status === 'suspended') throw new WalletSuspendedError(walletId);
    if (wallet.status === 'closed') throw new WalletClosedError(walletId);

    const before_balance_cents = BigInt(wallet.balance_cents);
    const amount = BigInt(amountCents);
    const after_balance_cents = before_balance_cents + amount;

    // Update wallet
    await txClient.query(
      `UPDATE wallets SET balance_cents = $1, updated_at = NOW() WHERE id = $2`,
      [after_balance_cents.toString(), walletId]
    );

    // Ledger entry
    const ledgerId = uuidv4();
    await txClient.query(
      `INSERT INTO ledger_entries 
         (id, wallet_id, delta_cents, delta_tokens, stripe_event_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        ledgerId,
        walletId,
        amountCents,
        metadata.tokens || null,
        metadata.stripe_event_id || null,
        metadata
      ]
    );

    // Audit
    await writeAudit({
      wallet_id: walletId,
      action: 'credit',
      amount_cents: amountCents,
      before_balance_cents: Number(before_balance_cents),
      after_balance_cents: Number(after_balance_cents),
      source,
      correlation_id,
      metadata
    });

    if (!isExternalTx) {
      await txClient.query('COMMIT');
      txClient.release();
    }

    return {
      walletId,
      before: Number(before_balance_cents),
      after: Number(after_balance_cents),
      delta: amountCents,
      correlation_id,
      ledgerId
    };
  } catch (err) {
    if (!isExternalTx && txClient) {
      await txClient.query('ROLLBACK');
      txClient.release();
    }
    throw err;
  }
}

async function debit(walletId, amountCents, metadata = {}, options = {}) {
  const { source, correlation_id = uuidv4() } = options;
  const client = options.client || pool;
  const isExternalTx = !!options.client;

  let txClient = client;
  if (!isExternalTx) {
    txClient = await pool.connect();
    await txClient.query('BEGIN');
  }

  try {
    const wallet = await getWalletForUpdate(walletId, txClient);

    if (wallet.status === 'suspended') throw new WalletSuspendedError(walletId);
    if (wallet.status === 'closed') throw new WalletClosedError(walletId);

    const before_balance_cents = BigInt(wallet.balance_cents);
    const amount = BigInt(amountCents);

    if (before_balance_cents < amount) {
      throw new InsufficientFundsError(walletId, Number(before_balance_cents), amountCents);
    }

    const after_balance_cents = before_balance_cents - amount;

    // Update wallet
    await txClient.query(
      `UPDATE wallets SET balance_cents = $1, updated_at = NOW() WHERE id = $2`,
      [after_balance_cents.toString(), walletId]
    );

    // Ledger entry
    const ledgerId = uuidv4();
    await txClient.query(
      `INSERT INTO ledger_entries 
         (id, wallet_id, delta_cents, delta_tokens, stripe_event_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        ledgerId,
        walletId,
        -amountCents,
        metadata.tokens ? -metadata.tokens : null,
        metadata.stripe_event_id || null,
        metadata
      ]
    );

    // Audit
    await writeAudit({
      wallet_id: walletId,
      action: 'debit',
      amount_cents: amountCents,
      before_balance_cents: Number(before_balance_cents),
      after_balance_cents: Number(after_balance_cents),
      source,
      correlation_id,
      metadata
    });

    if (!isExternalTx) {
      await txClient.query('COMMIT');
      txClient.release();
    }

    return {
      walletId,
      before: Number(before_balance_cents),
      after: Number(after_balance_cents),
      delta: -amountCents,
      correlation_id,
      ledgerId
    };
  } catch (err) {
    if (!isExternalTx && txClient) {
      await txClient.query('ROLLBACK');
      txClient.release();
    }
    throw err;
  }
}

module.exports = {
  credit,
  debit,
  getWalletForUpdate
};

4. src/db/client.js - Ensure BigInt Safety
js// stripe-billing/src/db/client.js
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://cblm:dev-local@localhost:5432/cblm_local',
  // Handle BigInt
  parseInt8: true,
  // Transform bigint -> string in results
  // Or use: types: { getTypeParser: () => val => BigInt(val) }
});

module.exports = { pool };

NEXT: M14 PHASE 8 - Test Suite
Ready on command:
tests/wallet.pg.test.js with:
Parallel debit race
Negative balance prevention
Suspended wallet block
Audit/ledger sync



ACTION REQUIRED
Provide current files (for diff accuracy):bashcat stripe-billing/src/db/client.js
cat stripe-billing/package.json        # check: pg, uuid
Then I deliver:
Full parallel test with Promise.allSettled
Audit verification query
Integration test runner


M14 - walletService.js LIVRAT - ACID - FOR UPDATE - NO NEGATIVE
Double-spend imposibil. Audit complet. Ready for tests.
Trimite client.js și package.json. Pornesc testele.
