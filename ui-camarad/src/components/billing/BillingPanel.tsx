import { useMemo, useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { WalletSummary } from './WalletSummary';
import { UsageTimeline } from './UsageTimeline';
import { WorkspaceOverview } from '../workspaces/WorkspaceOverview';
import { useWorkspaceContext } from '../../context/WorkspaceContext';
import { useUserContext } from '../../context/UserContext';

export function BillingPanel() {
  const {
    currentWorkspaceId,
    availableWorkspaces,
    loading: workspacesLoading,
    error: workspaceError
  } = useWorkspaceContext();
  const { token } = useUserContext();
  const [walletIdInput, setWalletIdInput] = useState('default');
  const [walletId, setWalletId] = useState('default');
  const [limitInput, setLimitInput] = useState('50');
  const [limit, setLimit] = useState(50);

  const applyFilters = () => {
    setWalletId(walletIdInput.trim() || 'default');
    const parsed = Number(limitInput);
    if (!Number.isNaN(parsed) && parsed > 0) {
      setLimit(parsed);
    }
  };

  const activeWorkspaceName = useMemo(() => {
    if (!currentWorkspaceId) {
      return null;
    }
    return (
      availableWorkspaces.find((workspace) => workspace.id === currentWorkspaceId)
        ?.name ?? currentWorkspaceId
    );
  }, [availableWorkspaces, currentWorkspaceId]);

  const workspaceStatusMessage = workspaceError
    ? workspaceError
    : !currentWorkspaceId
      ? 'Select or create a workspace to scope billing data.'
      : null;
  const userStatusMessage = token
    ? null
    : 'Sign in to query billing data.';

  return (
    <section className="mt-12 space-y-6 rounded-xl border border-cyan-700 bg-black/60 p-6">
      <header className="space-y-2">
        <h2 className="text-3xl font-semibold text-cyan-300">
          Wallet Dashboard
        </h2>
        <p className="text-sm text-cyan-200">
          Live data pulled from the billing service. Provide a wallet ID to
          inspect balances and activity.
        </p>
        {workspacesLoading && (
          <p className="text-xs text-cyan-400">Loading workspaces…</p>
        )}
        {workspaceStatusMessage && (
          <p className="text-xs text-yellow-300">{workspaceStatusMessage}</p>
        )}
        {userStatusMessage && (
          <p className="text-xs text-yellow-300">{userStatusMessage}</p>
        )}
        {activeWorkspaceName && (
          <p className="text-xs uppercase tracking-wide text-cyan-400">
            Active workspace: {activeWorkspaceName}
          </p>
        )}
      </header>

      <WorkspaceOverview />

      <div className="flex flex-wrap gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm text-cyan-200">Wallet ID</label>
          <Input
            value={walletIdInput}
            onChange={(event) => setWalletIdInput(event.target.value)}
            className="min-w-[220px]"
            placeholder="default"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm text-cyan-200">Usage limit</label>
          <Input
            type="number"
            min={1}
            value={limitInput}
            onChange={(event) => setLimitInput(event.target.value)}
            className="w-32"
          />
        </div>
        <div className="flex items-end">
          <Button
            onClick={applyFilters}
            className="bg-cyan-500 px-6 font-semibold text-black hover:bg-cyan-400"
          >
            Refresh
          </Button>
        </div>
      </div>

      <WalletSummary
        walletId={walletId}
        workspaceId={currentWorkspaceId}
        token={token}
      />
      <UsageTimeline
        walletId={walletId}
        workspaceId={currentWorkspaceId}
        token={token}
        limit={limit}
      />
    </section>
  );
}
