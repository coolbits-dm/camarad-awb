const PENDING_INVITE_TOKEN_KEY = 'camarad.pendingInviteToken';

export function storePendingInviteToken(token: string) {
  localStorage.setItem(PENDING_INVITE_TOKEN_KEY, token);
}

export function consumePendingInviteToken() {
  const token = localStorage.getItem(PENDING_INVITE_TOKEN_KEY);
  if (token) {
    localStorage.removeItem(PENDING_INVITE_TOKEN_KEY);
  }
  return token;
}

export function peekPendingInviteToken() {
  return localStorage.getItem(PENDING_INVITE_TOKEN_KEY);
}
