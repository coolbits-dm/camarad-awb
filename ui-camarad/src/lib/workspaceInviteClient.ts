import { apiClient } from './apiClient';

export async function createInvite(
  workspaceId: string,
  email: string,
  role: string,
  token: string
) {
  return apiClient.post(`/v1/workspaces/${workspaceId}/invites`, {
    token,
    body: { email, role }
  });
}
