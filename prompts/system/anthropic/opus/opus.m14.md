M14 - REAL WALLET ENGINE
Perfect, boss! M13 done, sealed, archived. Acum intrăm în M14 serios.
Îți dau direct B) noul walletService.js cu debit/credit ACID-compliant:
src/wallet/walletService.js - FULL IMPLEMENTATION
javascriptconst { Pool } = require('pg');
const { WalletError, InsufficientFundsError } = require('../errors/walletErrors');
const auditService = require('../audit/auditService');
const ledgerService = require('../ledger/ledgerService');

class WalletService {
  constructor(pool) {
    this.pool = pool;
  }

  /**
   * Helper: Get wallet with FOR UPDATE lock
   */
  async getWalletForUpdate(client, walletId) {
    const result = await client.query(
      'SELECT * FROM wallets WHERE id = $1 FOR UPDATE',
      [walletId]
    );
    
    if (result.rows.length === 0) {
      throw new WalletError(`Wallet ${walletId} not found`);
    }
    
    const wallet = result.rows[0];
    
    if (wallet.status !== 'active') {
      throw new WalletError(`Wallet ${walletId} is ${wallet.status}`);
    }
    
    return wallet;
  }

  /**
   * CREDIT - Add funds to wallet (ACID transaction)
   */
  async credit(walletId, amount, metadata = {}) {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // 1. Lock wallet for update
      const wallet = await this.getWalletForUpdate(client, walletId);
      const beforeBalance = parseFloat(wallet.balance);
      const creditAmount = parseFloat(amount);
      
      if (creditAmount <= 0) {
        throw new WalletError('Credit amount must be positive');
      }
      
      const afterBalance = beforeBalance + creditAmount;
      
      // 2. Update wallet balance
      await client.query(
        'UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2',
        [afterBalance, walletId]
      );
      
      // 3. Create ledger entry
      const ledgerEntry = await client.query(
        `INSERT INTO ledger_entries 
         (wallet_id, type, amount, balance_after, metadata, created_at)
         VALUES ($1, 'credit', $2, $3, $4, NOW())
         RETURNING id`,
        [walletId, creditAmount, afterBalance, JSON.stringify(metadata)]
      );
      
      // 4. Create audit entry
      await client.query(
        `INSERT INTO wallet_audits 
         (wallet_id, action, amount, before_balance, after_balance, 
          source, correlation_id, ledger_entry_id, created_at)
         VALUES ($1, 'credit', $2, $3, $4, $5, $6, $7, NOW())`,
        [
          walletId,
          creditAmount,
          beforeBalance,
          afterBalance,
          metadata.source || 'api',
          metadata.correlation_id || null,
          ledgerEntry.rows[0].id
        ]
      );
      
      await client.query('COMMIT');
      
      return {
        success: true,
        walletId,
        beforeBalance,
        afterBalance,
        amount: creditAmount,
        ledgerEntryId: ledgerEntry.rows[0].id
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * DEBIT - Remove funds from wallet (ACID transaction)
   */
  async debit(walletId, amount, metadata = {}) {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // 1. Lock wallet for update
      const wallet = await this.getWalletForUpdate(client, walletId);
      const beforeBalance = parseFloat(wallet.balance);
      const debitAmount = parseFloat(amount);
      
      if (debitAmount <= 0) {
        throw new WalletError('Debit amount must be positive');
      }
      
      // 2. Check sufficient funds (NO NEGATIVE BALANCE)
      if (beforeBalance < debitAmount) {
        throw new InsufficientFundsError(
          `Insufficient funds: balance=${beforeBalance}, requested=${debitAmount}`
        );
      }
      
      const afterBalance = beforeBalance - debitAmount;
      
      // 3. Update wallet balance
      await client.query(
        'UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2',
        [afterBalance, walletId]
      );
      
      // 4. Create ledger entry
      const ledgerEntry = await client.query(
        `INSERT INTO ledger_entries 
         (wallet_id, type, amount, balance_after, metadata, created_at)
         VALUES ($1, 'debit', $2, $3, $4, NOW())
         RETURNING id`,
        [walletId, debitAmount, afterBalance, JSON.stringify(metadata)]
      );
      
      // 5. Create audit entry
      await client.query(
        `INSERT INTO wallet_audits 
         (wallet_id, action, amount, before_balance, after_balance, 
          source, correlation_id, ledger_entry_id, created_at)
         VALUES ($1, 'debit', $2, $3, $4, $5, $6, $7, NOW())`,
        [
          walletId,
          debitAmount,
          beforeBalance,
          afterBalance,
          metadata.source || 'api',
          metadata.correlation_id || null,
          ledgerEntry.rows[0].id
        ]
      );
      
      await client.query('COMMIT');
      
      return {
        success: true,
        walletId,
        beforeBalance,
        afterBalance,
        amount: debitAmount,
        ledgerEntryId: ledgerEntry.rows[0].id
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get wallet balance (read-only)
   */
  async getBalance(walletId) {
    const result = await this.pool.query(
      'SELECT id, balance, status, type FROM wallets WHERE id = $1',
      [walletId]
    );
    
    if (result.rows.length === 0) {
      throw new WalletError(`Wallet ${walletId} not found`);
    }
    
    return result.rows[0];
  }

  /**
   * Suspend wallet (blocks all operations)
   */
  async suspend(walletId, reason = null) {
    await this.pool.query(
      'UPDATE wallets SET status = $1, metadata = jsonb_set(metadata, \'{suspension_reason}\', $2) WHERE id = $3',
      ['suspended', JSON.stringify(reason), walletId]
    );
  }

  /**
   * Reactivate wallet
   */
  async activate(walletId) {
    await this.pool.query(
      'UPDATE wallets SET status = $1 WHERE id = $2',
      ['active', walletId]
    );
  }
}

module.exports = WalletService;
src/errors/walletErrors.js
javascriptclass WalletError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WalletError';
  }
}

class InsufficientFundsError extends WalletError {
  constructor(message) {
    super(message);
    this.name = 'InsufficientFundsError';
    this.code = 'INSUFFICIENT_FUNDS';
  }
}

module.exports = {
  WalletError,
  InsufficientFundsError
};

NEXT STEPS:

A) Migrarea SQL pentru status/type fields?
C) Test suite complet cu parallel debit protection?
Audit service implementation?

Spune ce modul vrei și-l fac direct. No fluff, just code.
