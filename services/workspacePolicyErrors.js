export class WorkspacePolicyError extends Error {
  constructor(message, code = 'WORKSPACE_POLICY_ERROR') {
    super(message);
    this.name = 'WorkspacePolicyError';
    this.code = code;
  }
}

export class WorkspaceBlockedActionError extends WorkspacePolicyError {
  constructor(action) {
    super(`Action ${action} is blocked for this workspace`, 'WORKSPACE_BLOCKED_ACTION');
    this.name = 'WorkspaceBlockedActionError';
  }
}

export class WorkspaceAgentNotAllowedError extends WorkspacePolicyError {
  constructor(agentType) {
    super(`Agent type ${agentType || 'unknown'} is not allowed`, 'WORKSPACE_AGENT_NOT_ALLOWED');
    this.name = 'WorkspaceAgentNotAllowedError';
  }
}

export class WorkspaceModelNotAllowedError extends WorkspacePolicyError {
  constructor(model) {
    super(`Model ${model || 'unknown'} is not allowed`, 'WORKSPACE_MODEL_NOT_ALLOWED');
    this.name = 'WorkspaceModelNotAllowedError';
  }
}

export class WorkspaceDailyLimitExceededError extends WorkspacePolicyError {
  constructor(limit) {
    super(`Workspace daily usage limit ${limit} exceeded`, 'WORKSPACE_DAILY_LIMIT_EXCEEDED');
    this.name = 'WorkspaceDailyLimitExceededError';
  }
}
