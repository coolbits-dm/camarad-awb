import { useWorkspaceContext } from '../../context/WorkspaceContext';

export function WorkspaceSwitcher() {
  const {
    currentWorkspaceId,
    setCurrentWorkspaceId,
    availableWorkspaces,
    loading,
    error,
    refreshWorkspaces,
    currentWorkspaceRole
  } = useWorkspaceContext();

  return (
    <div className="flex flex-col gap-3 rounded border border-cyan-700 bg-black/50 p-4 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-1">
        <span className="text-sm uppercase tracking-wide text-cyan-500">
          Workspace
        </span>
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <select
            className="min-w-[220px] rounded border border-cyan-700 bg-black/60 p-2 text-cyan-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            value={currentWorkspaceId ?? ''}
            disabled={loading || !availableWorkspaces.length}
            onChange={(event) =>
              setCurrentWorkspaceId(event.target.value || null)
            }
          >
            <option value="" disabled>
              {loading ? 'Loading…' : 'Select workspace'}
            </option>
            {availableWorkspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="rounded border border-cyan-600 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-300 hover:bg-cyan-900/40"
            onClick={() => refreshWorkspaces()}
          >
            Refresh
          </button>
        </div>
        {error && <span className="text-xs text-red-400">{error}</span>}
        {!loading && !error && !availableWorkspaces.length && (
          <span className="text-xs text-yellow-400">
            No workspaces available yet.
          </span>
        )}
        {currentWorkspaceRole && (
          <span className="text-xs uppercase text-cyan-400">
            Role: {currentWorkspaceRole}
          </span>
        )}
      </div>
    </div>
  );
}
