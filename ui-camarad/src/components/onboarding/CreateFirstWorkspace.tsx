import { useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useUserContext } from '../../context/UserContext';
import { useWorkspaceContext } from '../../context/WorkspaceContext';
import { createFirstWorkspaceRequest } from '../../lib/onboardingClient';

export function CreateFirstWorkspace() {
  const { token, markWorkspaceSetupComplete } = useUserContext();
  const { refreshWorkspaces } = useWorkspaceContext();
  const [name, setName] = useState('My Workspace');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-cyan-200">
        <p>Sign in to create your first workspace.</p>
      </div>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await createFirstWorkspaceRequest(token, name.trim() || 'My Workspace');
      markWorkspaceSetupComplete();
      await refreshWorkspaces();
      setMessage('Workspace created. Redirecting...');
      setTimeout(() => {
        window.location.href = '/';
      }, 1500);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to create workspace');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black text-cyan-200">
      <div className="w-full max-w-lg space-y-6 rounded border border-cyan-700 bg-black/70 p-8">
        <h2 className="text-3xl font-bold text-cyan-100">
          Create your first workspace
        </h2>
        <p className="text-sm text-cyan-300">
          Every Camarad tenant requires a workspace before accessing wallets,
          tokens, or invites.
        </p>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1">
            <label className="text-xs uppercase tracking-wide text-cyan-400">
              Workspace Name
            </label>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={loading}
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-cyan-500 py-3 text-lg font-semibold text-black hover:bg-cyan-400 disabled:opacity-60"
          >
            {loading ? 'Creating…' : 'Create workspace'}
          </Button>
        </form>
        {message && <p className="text-sm text-cyan-300">{message}</p>}
      </div>
    </div>
  );
}
