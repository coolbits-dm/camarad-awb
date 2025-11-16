import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { processControlCommand } from '../services/controlPlaneService.js';
import { info as logInfo, warn as logWarn, error as logError } from '../services/logService.js';
import { TokenError } from '../token/errors.js';
import { WalletError } from '../wallet/errors.js';
import * as cblmClient from '../clients/cblmClient.js';

const controlRouter = Router();

function resolveCorrelationId(req) {
  return (
    req.headers['x-correlation-id'] ||
    req.headers['x-request-id'] ||
    req.body?.correlation_id ||
    randomUUID()
  );
}

function mapError(err, correlationId) {
  if (err instanceof TokenError || err instanceof WalletError) {
    logWarn('control_plane.invalid', {
      requestId: correlationId,
      metadata: { error: err.message }
    });
    return { status: 400, body: { correlation_id: correlationId, error: err.code, message: err.message } };
  }

  if (err instanceof Error && err.message?.startsWith('Unsupported control action')) {
    return {
      status: 400,
      body: { correlation_id: correlationId, error: 'UNSUPPORTED_ACTION', message: err.message }
    };
  }

  logError('control_plane.failure', {
    requestId: correlationId,
    metadata: { error: err?.message }
  });
  return {
    status: 500,
    body: { correlation_id: correlationId, error: 'INTERNAL_ERROR', message: 'Failed to apply control command' }
  };
}

async function acknowledgeControl(command, result, correlationId) {
  const ackPayload = {
    correlation_id: correlationId,
    command,
    result
  };

  try {
    await cblmClient.postControlAck(ackPayload, { requestId: correlationId });
  } catch (err) {
    logWarn('control_plane.ack_failed', {
      requestId: correlationId,
      metadata: { error: err?.message }
    });
  }
}

function requireAuth(req, res, correlationId) {
  if (!req.userId) {
    res.status(401).json({
      correlation_id: correlationId,
      error: 'NOT_AUTHENTICATED',
      message: 'Authentication required'
    });
    return false;
  }
  return true;
}

controlRouter.post('/control/cblm', async (req, res) => {
  const correlationId = resolveCorrelationId(req);
  const command = req.body || {};
  if (!requireAuth(req, res, correlationId)) {
    return;
  }

  try {
    const result = await processControlCommand(command);

    logInfo('control_plane.applied', {
      requestId: correlationId,
      metadata: { action: command.action, walletId: command.walletId || 'default' }
    });

    await acknowledgeControl(command, result, correlationId);

    return res.json({
      correlation_id: correlationId,
      status: 'ok',
      result
    });
  } catch (err) {
    const failure = mapError(err, correlationId);
    return res.status(failure.status).json(failure.body);
  }
});

export default controlRouter;
