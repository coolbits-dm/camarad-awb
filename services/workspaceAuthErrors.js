export class NotAuthenticatedError extends Error {
  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'NotAuthenticatedError';
    this.code = 'NOT_AUTHENTICATED';
  }
}

export class WorkspaceAccessDeniedError extends Error {
  constructor(message = 'Access to workspace denied') {
    super(message);
    this.name = 'WorkspaceAccessDeniedError';
    this.code = 'WORKSPACE_ACCESS_DENIED';
  }
}

export class WorkspaceNotFoundError extends Error {
  constructor(message = 'Workspace not found') {
    super(message);
    this.name = 'WorkspaceNotFoundError';
    this.code = 'WORKSPACE_NOT_FOUND';
  }
}
