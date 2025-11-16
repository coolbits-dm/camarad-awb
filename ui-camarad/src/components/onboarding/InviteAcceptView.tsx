import { useEffect, useMemo, useState } from 'react';
import { useUserContext } from '../../context/UserContext';
import { useWorkspaceContext } from '../../context/WorkspaceContext';
import {
  acceptInviteRequest,
  fetchInviteMetadata
} from '../../lib/onboardingClient';
import {
  storePendingInviteToken,
  consumePendingInviteToken
} from '../../lib/inviteStorage';
import { Button } from '../ui/button';

export function InviteAcceptView() {
  const inviteToken = useMemo(() => {
    const segments = window.location.pathname.split('/');
    return segments[segments.length - 1] || '';
  }, []);

  const { user, token, markWorkspaceSetupComplete } = useUserContext();
  const { refreshWorkspaces } = useWorkspaceContext();

  const [invite, setInvite] = useState<{
    email: string;
    role: string;
    workspaceId: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    fetchInviteMetadata(inviteToken)
      .then((data) => {
        setInvite(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Invite not found');
        setLoading(false);
      });
  }, [inviteToken]);

  useEffect(() => {
    if (!user && invite && !error) {
      storePendingInviteToken(inviteToken);
      const timeout = setTimeout(() => {
        window.location.href = '/';
      }, 1500);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [user, invite, error, inviteToken]);

  const handleJoin = async () => {
    if (!token || !invite) {
      return;
    }
    setJoining(true);
    setError(null);
    try {
      await acceptInviteRequest(token, inviteToken);
      consumePendingInviteToken();
      markWorkspaceSetupComplete();
      await refreshWorkspaces();
      setAccepted(true);
      setTimeout(() => {
        window.location.href = '/';
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join workspace');
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-cyan-200">
        Loading invite…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-red-400">
        {error}
      </div>
    );
  }

  if (!invite) {
    return null;
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black text-cyan-200">
        <p className="text-lg">Redirecting to login for invite acceptance…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black text-cyan-200">
      <div className="w-full max-w-md space-y-4 rounded border border-cyan-700 bg-black/70 p-8">
        <h2 className="text-2xl font-bold text-cyan-100">
          Join workspace invite
        </h2>
        <p className="text-sm text-cyan-300">
          This invite grants <span className="font-semibold">{invite.email}</span>{' '}
          the role <span className="font-semibold">{invite.role}</span>.
        </p>
        {accepted ? (
          <p className="text-sm text-cyan-200">
            Invite accepted. Redirecting to console…
          </p>
        ) : (
          <Button
            onClick={handleJoin}
            disabled={joining}
            className="w-full bg-cyan-500 py-3 text-black hover:bg-cyan-400 disabled:opacity-60"
          >
            {joining ? 'Joining…' : 'Join workspace'}
          </Button>
        )}
      </div>
    </div>
  );
}
