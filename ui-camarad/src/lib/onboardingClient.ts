import { apiClient } from './apiClient';

export function createFirstWorkspaceRequest(
  token: string,
  name: string
): Promise<{ workspace: { id: string; name: string } }> {
  return apiClient.post('/v1/onboarding/first-workspace', {
    token,
    body: { name }
  });
}

export function acceptInviteRequest(
  token: string,
  inviteToken: string
): Promise<{ workspaceId: string; role: string }> {
  return apiClient.post('/v1/onboarding/accept-invite', {
    token,
    body: { token: inviteToken }
  });
}

export function fetchInviteMetadata(
  inviteToken: string
): Promise<{ email: string; role: string; workspaceId: string }> {
  return apiClient.get(`/v1/invites/${inviteToken}`);
}
