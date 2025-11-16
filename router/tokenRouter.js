import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { computeBalance } from '../wallet/walletService.js';
import { CBT_SCALE } from '../db/schema.js';
import {
  getTokenAccount,
  listUsageEventsForWorkspace,
  chargeTokensForUsageWithWorkspace
} from '../token/tokenService.js';
import {
  TokenError,
  InsufficientTokensError,
  RateCardNotFoundError
} from '../token/errors.js';
import { info as logInfo, warn as logWarn, error as logError } from '../services/logService.js';
import { assertWalletBelongsToWorkspace } from '../services/workspaceScopeService.js';
import { WorkspacePolicyError } from '../services/workspacePolicyErrors.js';
import { WorkspaceQuotaError } from '../services/workspaceQuotaErrors.js';
import { assertRole } from '../services/workspaceAuthService.js';
import {
  NotAuthenticatedError,
  WorkspaceAccessDeniedError
} from '../services/workspaceAuthErrors.js';

const tokenRouter = Router();
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

function getCorrelationId(req) {
  return (
    req.headers['x-correlation-id'] ||
    req.headers['x-request-id'] ||
    req.query.correlation_id ||
    randomUUID()
  );
}

function clampLimit(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_LIMIT;
  }
  return Math.min(parsed, MAX_LIMIT);
}

function buildErrorBody(err, correlationId) {
  return {
    correlation_id: correlationId,
    error: err.code || 'TOKEN_ERROR',
    message: err.message
  };
}

function handleTokenError(res, err, correlationId) {
  if (err instanceof InsufficientTokensError) {
    logWarn('token.usage.insufficient', {
      correlationId,
      metadata: { walletId: err.walletId, balance: err.balance, requested: err.requested }
    });
    return res.status(409).json(buildErrorBody(err, correlationId));
  }

  if (err instanceof RateCardNotFoundError) {
    logWarn('token.ratecard.missing', {
      correlationId,
      metadata: { service: err.service, model: err.model }
    });
    return res.status(404).json(buildErrorBody(err, correlationId));
  }

  if (err instanceof TokenError) {
    logWarn('token.request.invalid', {
      correlationId,
      metadata: { message: err.message }
    });
    return res.status(400).json(buildErrorBody(err, correlationId));
  }

  if (err instanceof WorkspaceQuotaError) {
    logWarn('workspace.limit.exceeded', {
      correlationId,
      metadata: { message: err.message }
    });
    return res.status(429).json(buildErrorBody(err, correlationId));
  }

  if (err instanceof WorkspacePolicyError) {
    logWarn('workspace.policy.blocked', {
      correlationId,
      metadata: { message: err.message, code: err.code }
    });
    return res.status(403).json(buildErrorBody(err, correlationId));
  }

  if (err instanceof NotAuthenticatedError) {
    return res.status(401).json(buildErrorBody(err, correlationId));
  }

  if (err instanceof WorkspaceAccessDeniedError) {
    return res.status(403).json(buildErrorBody(err, correlationId));
  }

  logError('token.request.error', {
    correlationId,
    metadata: { message: err?.message }
  });
  return res.status(500).json({
    correlation_id: correlationId,
    error: 'INTERNAL_ERROR',
    message: 'Unexpected error while processing token request'
  });
}

function resolveWorkspaceId(req) {
  return (
    req.headers['x-workspace-id'] ||
    req.params.workspaceId ||
    req.query.workspaceId ||
    req.body?.workspaceId ||
    null
  );
}

async function requireWorkspaceAccess(req, res, workspaceId, roles, correlationId) {
  if (!req.userId) {
    res.status(401).json({
      correlation_id: correlationId,
      error: 'NOT_AUTHENTICATED',
      message: 'Authentication required'
    });
    return false;
  }
  try {
    await assertRole(null, workspaceId, req.userId, roles);
    return true;
  } catch (err) {
    if (
      err instanceof NotAuthenticatedError ||
      err instanceof WorkspaceAccessDeniedError
    ) {
      handleTokenError(res, err, correlationId);
      return false;
    }
    throw err;
  }
}

tokenRouter.get('/v1/wallets/:walletId/balance', async (req, res) => {
  const correlationId = getCorrelationId(req);
  const walletId = req.params.walletId || 'default';
  const workspaceId = resolveWorkspaceId(req);

  if (!workspaceId) {
    return res.status(400).json({
      correlation_id: correlationId,
      error: 'WORKSPACE_ID_REQUIRED'
    });
  }

  try {
    const accessGranted = await requireWorkspaceAccess(
      req,
      res,
      workspaceId,
      ['owner', 'admin', 'member', 'viewer'],
      correlationId
    );
    if (!accessGranted) {
      return;
    }
    await assertWalletBelongsToWorkspace(workspaceId, walletId);
    const [walletBalance, tokenAccount] = await Promise.all([
      computeBalance(walletId),
      getTokenAccount(walletId)
    ]);

    const walletBalanceCents = Math.round(
      Number(walletBalance.balance || 0) * CBT_SCALE
    );

    logInfo('token.balance.read', {
      correlationId,
      metadata: { workspaceId, walletId }
    });

    return res.json({
      correlation_id: correlationId,
      workspace_id: workspaceId,
      walletId,
      wallet: {
        balance: walletBalance.balance,
        balance_cents: walletBalanceCents,
        status: walletBalance.status,
        type: walletBalance.type
      },
      tokens: {
        balance_tokens: tokenAccount.balanceTokens,
        reserved_tokens: tokenAccount.reservedTokens,
        updated_at: tokenAccount.updatedAt
      }
    });
  } catch (err) {
    return handleTokenError(res, err, correlationId);
  }
});

tokenRouter.get('/v1/wallets/:walletId/usage', async (req, res) => {
  const correlationId = getCorrelationId(req);
  const walletId = req.params.walletId || 'default';
  const limit = clampLimit(req.query.limit);
  const workspaceId = resolveWorkspaceId(req);

  if (!workspaceId) {
    return res.status(400).json({
      correlation_id: correlationId,
      error: 'WORKSPACE_ID_REQUIRED'
    });
  }

  try {
    const accessGranted = await requireWorkspaceAccess(
      req,
      res,
      workspaceId,
      ['owner', 'admin', 'member', 'viewer'],
      correlationId
    );
    if (!accessGranted) {
      return;
    }
    const usage = await listUsageEventsForWorkspace(workspaceId, walletId, { limit });
    logInfo('token.usage.list', {
      correlationId,
      metadata: { workspaceId, walletId, limit }
    });
    return res.json({
      correlation_id: correlationId,
      workspace_id: workspaceId,
      walletId,
      usage
    });
  } catch (err) {
    return handleTokenError(res, err, correlationId);
  }
});

tokenRouter.post('/v1/usage', async (req, res) => {
  const correlationId = getCorrelationId(req);
  const payload = req.body || {};
  const walletId = payload.walletId || 'default';
  const workspaceId = resolveWorkspaceId(req);
  const service = payload.service;
  const model = payload.model;
  const units = Number(payload.units || 0);
  const metadata = typeof payload.metadata === 'object' ? payload.metadata : {};
  const reason = payload.reason || 'usage';
  const source =
    payload.source || req.headers['x-service-name'] || 'gateway';

  if (!workspaceId) {
    return res.status(400).json({
      correlation_id: correlationId,
      error: 'WORKSPACE_ID_REQUIRED',
      message: 'workspace id is required'
    });
  }

  if (!service || !model) {
    return res.status(400).json({
      correlation_id: correlationId,
      error: 'MISSING_FIELDS',
      message: 'service and model are required'
    });
  }

  try {
    const accessGranted = await requireWorkspaceAccess(
      req,
      res,
      workspaceId,
      ['owner', 'admin', 'member'],
      correlationId
    );
    if (!accessGranted) {
      return;
    }
    const result = await chargeTokensForUsageWithWorkspace({
      workspaceId,
      walletId,
      service,
      model,
      units,
      metadata,
      reason,
      source,
      correlationId
    });

    logInfo('token.usage.debited', {
      correlationId,
      metadata: {
        walletId,
        service,
        model,
        tokensUsed: result.tokensUsed
      }
    });

    return res.json({
      correlation_id: correlationId,
      workspace_id: workspaceId,
      walletId,
      tokens_used: result.tokensUsed,
      balance_tokens: result.after,
      ledger_id: result.ledgerId,
      usage_event_id: result.usageEventId
    });
  } catch (err) {
    return handleTokenError(res, err, correlationId);
  }
});

export default tokenRouter;
