import { useEffect, useState } from 'react';
import { useWorkspaceContext } from '../../context/WorkspaceContext';
import { useUserContext } from '../../context/UserContext';
import {
  getWorkspaceDetails,
  getWorkspaceLimits,
  getWorkspaceBilling,
  getWorkspacePolicies,
  type WorkspaceDetails,
  type WorkspaceLimits,
  type WorkspaceBillingInfo,
  type WorkspacePolicies
} from '../../lib/workspaceClient';

/*
Manual verification checklist:
1. Start AWB + ui-camarad, open the console, and confirm the workspace switcher lists workspaces.
2. Switch between two workspaces and observe that plan, limits, billing, and policy sections update.
3. Use the provisioning form to create a workspace; it should appear in the switcher with default plan/limits.
4. Trigger a policy violation (e.g., workspace blocks token.usage) and confirm the error appears in BillingPanel.
5. Observe billing period dates and usage counters differ per workspace by charging usage in only one workspace.
*/

export function WorkspaceOverview() {
  const { currentWorkspaceId, currentWorkspaceRole } = useWorkspaceContext();
  const { token } = useUserContext();
  const [details, setDetails] = useState<WorkspaceDetails | null>(null);
  const [limits, setLimits] = useState<WorkspaceLimits | null>(null);
  const [billing, setBilling] = useState<WorkspaceBillingInfo | null>(null);
  const [policies, setPolicies] = useState<WorkspacePolicies | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!currentWorkspaceId) {
      setDetails(null);
      setLimits(null);
      setBilling(null);
      setPolicies(null);
      setError('Select a workspace to view details.');
      setLoading(false);
      return;
    }

    if (!token) {
      setDetails(null);
      setLimits(null);
      setBilling(null);
      setPolicies(null);
      setError('Sign in to view workspace data.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    Promise.all([
      getWorkspaceDetails(currentWorkspaceId, {
        token,
        workspaceId: currentWorkspaceId
      }),
      getWorkspaceLimits(currentWorkspaceId, {
        token,
        workspaceId: currentWorkspaceId
      }).catch(() => null),
      getWorkspaceBilling(currentWorkspaceId, {
        token,
        workspaceId: currentWorkspaceId
      }).catch(() => null),
      getWorkspacePolicies(currentWorkspaceId, {
        token,
        workspaceId: currentWorkspaceId
      }).catch(() => ({}))
    ])
      .then(([workspaceDetails, workspaceLimits, workspaceBilling, workspacePolicies]) => {
        if (!active) return;
        setDetails(workspaceDetails);
        setLimits(workspaceLimits);
        setBilling(workspaceBilling);
        setPolicies(workspacePolicies);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load workspace data.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentWorkspaceId, token]);

  const formatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const planKey =
    details?.planKey ||
    (limits?.metadata?.plan as string | undefined) ||
    'unknown';

  return (
    <div className="space-y-4 rounded border border-cyan-800 bg-black/50 p-4">
      <header>
        <h3 className="text-xl font-semibold text-cyan-200">
          Workspace Overview
        </h3>
        {loading && (
          <p className="text-sm text-cyan-400">Loading workspace data…</p>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}
      </header>

      {details && (
        <section className="grid gap-4 md:grid-cols-3 text-sm">
          <div>
            <p className="text-xs uppercase text-cyan-400">Workspace</p>
            <p className="text-lg text-white">{details.name}</p>
            <p className="text-cyan-300">
              Created: {details.createdAt ? formatter.format(new Date(details.createdAt)) : 'n/a'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-cyan-400">Plan</p>
            <p className="text-lg text-white uppercase">{planKey}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-cyan-400">Workspace ID</p>
            <p className="font-mono text-cyan-200">{details.id}</p>
            {currentWorkspaceRole && (
              <p className="text-xs text-cyan-300">
                Role: {currentWorkspaceRole}
              </p>
            )}
          </div>
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-3 text-sm">
        <div className="rounded border border-cyan-900/60 p-3">
          <p className="text-xs uppercase text-cyan-400">Monthly limit</p>
          {limits ? (
            <>
              <p className="text-2xl text-white">
                {limits.monthlyTokenLimit.toLocaleString()} tokens
              </p>
              <p className="text-cyan-300">
                Used: {limits.tokensUsed.toLocaleString()} (
                {Math.min(
                  100,
                  Math.round(
                    (limits.tokensUsed / limits.monthlyTokenLimit) * 100
                  )
                )}
                %){' '}
                {limits.hardCap ? 'HARD CAP' : 'SOFT CAP'}
              </p>
            </>
          ) : (
            <p className="text-cyan-300">No limit configured.</p>
          )}
        </div>
        <div className="rounded border border-cyan-900/60 p-3">
          <p className="text-xs uppercase text-cyan-400">Billing period</p>
          {billing ? (
            <>
              <p className="text-white">
                {formatter.format(new Date(billing.cycle.period_start))}
              </p>
              <p className="text-cyan-300">
                → {formatter.format(new Date(billing.cycle.period_end))}
              </p>
              <p className="text-cyan-200">
                Usage this period: {billing.usage.toLocaleString()} tokens
              </p>
              <p className="text-cyan-200">
                Rollover: {billing.cycle.rollover_tokens.toLocaleString()} tokens
              </p>
            </>
          ) : (
            <p className="text-cyan-300">No billing data.</p>
          )}
        </div>
        <div className="rounded border border-cyan-900/60 p-3">
          <p className="text-xs uppercase text-cyan-400">Daily policy</p>
          {policies?.max_daily_usage ? (
            <p className="text-white">
              Max daily usage: {policies.max_daily_usage.toLocaleString()} tokens
            </p>
          ) : (
            <p className="text-cyan-300">No daily cap configured.</p>
          )}
        </div>
      </section>

      <section className="space-y-2 text-sm">
        <p className="text-xs uppercase text-cyan-400">Policies</p>
        {policies ? (
          <div className="grid gap-4 md:grid-cols-2">
            <PolicyList
              title="Blocked actions"
              items={(policies.blocked_actions as string[]) ?? []}
              emptyLabel="None"
            />
            <PolicyList
              title="Allowed agent types"
              items={(policies.allow_agent_types as string[]) ?? []}
              emptyLabel="Any agent"
            />
            <PolicyList
              title="Model restrictions"
              items={(policies.model_restrictions as string[]) ?? []}
              emptyLabel="All models allowed"
            />
          </div>
        ) : (
          <p className="text-cyan-300">No policies returned.</p>
        )}
      </section>
    </div>
  );
}

function PolicyList({
  title,
  items,
  emptyLabel
}: {
  title: string;
  items: string[];
  emptyLabel: string;
}) {
  return (
    <div className="rounded border border-cyan-900/60 p-3">
      <p className="text-xs uppercase text-cyan-400">{title}</p>
      {items.length ? (
        <ul className="list-disc pl-4 text-cyan-100">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-cyan-300">{emptyLabel}</p>
      )}
    </div>
  );
}
