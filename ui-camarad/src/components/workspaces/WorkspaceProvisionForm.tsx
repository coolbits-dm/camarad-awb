import { useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { provisionWorkspace } from '../../lib/workspaceClient';
import { useWorkspaceContext } from '../../context/WorkspaceContext';
import { useUserContext } from '../../context/UserContext';

export function WorkspaceProvisionForm() {
  const {
    refreshWorkspaces,
    setCurrentWorkspaceId,
    currentWorkspaceRole
  } = useWorkspaceContext();
  const { token } = useUserContext();
  const [name, setName] = useState('');
  const [planKey, setPlanKey] = useState('free');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const canProvision =
    !currentWorkspaceRole ||
    currentWorkspaceRole === 'owner' ||
    currentWorkspaceRole === 'admin';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) {
      setMessage('Sign in before provisioning.');
      return;
    }
    if (!name) {
      setMessage('Workspace name is required.');
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const workspace = await provisionWorkspace({
        name,
        planKey
      }, { token });
      await refreshWorkspaces();
      setCurrentWorkspaceId(workspace.id);
      setName('');
      setMessage(`Workspace ${workspace.name} created.`);
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : 'Failed to provision workspace.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="rounded border border-yellow-700 bg-yellow-950/40 p-4 text-sm text-yellow-200">
        Sign in to create workspaces.
      </div>
    );
  }

  if (!canProvision) {
    return (
      <div className="rounded border border-cyan-800 bg-black/40 p-4 text-sm text-cyan-200">
        Workspace creation is limited to owners or admins of the selected
        workspace.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 grid gap-4 rounded border border-cyan-800 bg-black/50 p-4 md:grid-cols-3"
    >
      <div className="flex flex-col gap-1">
        <label className="text-xs uppercase tracking-wide text-cyan-400">
          Workspace Name
        </label>
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Alpha Workspace"
          disabled={loading}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs uppercase tracking-wide text-cyan-400">
          Plan Key
        </label>
        <Input
          value={planKey}
          onChange={(event) => setPlanKey(event.target.value)}
          placeholder="free"
          disabled={loading}
        />
      </div>
      <div className="md:col-span-3 flex items-center justify-between">
        <span className="text-xs text-cyan-300">
          Creates a workspace, wallet, policies, and billing cycle for your
          identity.
        </span>
        <Button
          type="submit"
          disabled={loading}
          className="bg-cyan-500 px-6 font-semibold text-black hover:bg-cyan-400 disabled:opacity-60"
        >
          {loading ? 'Provisioning…' : 'Create workspace'}
        </Button>
      </div>
      {message && (
        <div className="md:col-span-3 text-xs text-cyan-200">{message}</div>
      )}
    </form>
  );
}
