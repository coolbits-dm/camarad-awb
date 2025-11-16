import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestDb, closeTestDb } from './helpers/dbTestUtils.js';
import { processControlCommand } from '../services/controlPlaneService.js';
import { getTokenAccount } from '../token/tokenService.js';
import { computeBalance } from '../wallet/walletService.js';

test('control plane can grant and revoke tokens', async () => {
  const { client } = await createTestDb();
  const walletId = 'control_tokens';

  await processControlCommand(
    { action: 'grant_tokens', walletId, tokens: 120 },
    { client }
  );

  let account = await getTokenAccount(walletId, { client });
  assert.equal(account.balanceTokens, 120);

  await processControlCommand(
    { action: 'revoke_tokens', walletId, tokens: 20 },
    { client }
  );

  account = await getTokenAccount(walletId, { client });
  assert.equal(account.balanceTokens, 100);

  await closeTestDb(client);
});

test('control plane can freeze and unfreeze wallets', async () => {
  const { client } = await createTestDb();
  const walletId = 'control_wallet_status';

  await processControlCommand(
    { action: 'freeze_wallet', walletId, reason: 'cbLM policy' },
    { client }
  );

  let balance = await computeBalance(walletId, { client });
  assert.equal(balance.status, 'suspended');

  await processControlCommand(
    { action: 'unfreeze_wallet', walletId },
    { client }
  );

  balance = await computeBalance(walletId, { client });
  assert.equal(balance.status, 'active');

  await closeTestDb(client);
});
