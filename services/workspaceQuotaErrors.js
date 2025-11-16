export class WorkspaceQuotaError extends Error {
  constructor(message, code = 'WORKSPACE_QUOTA_ERROR') {
    super(message);
    this.name = 'WorkspaceQuotaError';
    this.code = code;
  }
}
