import { useEffect, useMemo, useState } from 'react';
import { useUserContext } from '../../context/UserContext';
import { useWorkspaceContext } from '../../context/WorkspaceContext';
import {
  getWorkspacePlan,
  type Plan,
  type WorkspaceBilling
} from '../../api/plansClient';
import {
  createCheckoutSession,
  createPortalSession
} from '../../lib/billingClient';

const PLAN_OPTIONS = [
  { id: 'pro', label: 'Upgrade to Pro' },
  { id: 'enterprise', label: 'Upgrade to Enterprise' }
];

export function PlanLimitsPanel() {
  const { token } = useUserContext();
  const { currentWorkspaceId, currentWorkspaceRole } = useWorkspaceContext();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [billing, setBilling] = useState<WorkspaceBilling | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canManage = useMemo(
    () => ['owner', 'admin'].includes(currentWorkspaceRole || ''),
    [currentWorkspaceRole]
  );

  useEffect(() => {
    if (!token || !currentWorkspaceId) {
      setPlan(null);
      setBilling(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getWorkspacePlan(currentWorkspaceId, token)
      .then(({ plan, billing }) => {
        if (cancelled) return;
        setPlan(plan);
        setBilling(billing ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load plan');
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, currentWorkspaceId]);

  const handleUpgrade = async (planId: string) => {
    if (!token || !currentWorkspaceId) {
      setError('Workspace session missing.');
      return;
    }
    try {
      setActionLoading(true);
      setError(null);
      const url = await createCheckoutSession(currentWorkspaceId, planId, {
        token
      });
      window.location.href = url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not start checkout.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleManageBilling = async () => {
    if (!token || !currentWorkspaceId) {
      setError('Workspace session missing.');
      return;
    }
    try {
      setActionLoading(true);
      setError(null);
      const url = await createPortalSession(currentWorkspaceId, { token });
      window.location.href = url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not open billing portal.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (!currentWorkspaceId) {
    return null;
  }

  const showGlobalError = Boolean(error && !plan);

  return (
    <div className="rounded-xl border border-cyan-800 bg-black/50 p-6 text-cyan-100">
      <h2 className="text-lg font-semibold text-cyan-200">Plan & Limits</h2>
      {loading && !plan ? (
        <p className="mt-2 text-sm text-cyan-400">Loading plan…</p>
      ) : showGlobalError ? (
        <p className="mt-2 text-sm text-red-400">{error}</p>
      ) : plan ? (
        <div className="mt-4 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-cyan-400">
                Current Plan
              </p>
              <p className="text-2xl font-semibold text-cyan-100">
                {plan.name}
              </p>
              {plan.stripe_price_id && (
                <p className="text-xs text-cyan-500">
                  Stripe price: {plan.stripe_price_id}
                </p>
              )}
            </div>
            {billing?.billing_status && billing.billing_status !== 'none' && (
              <span className="inline-flex items-center rounded-full border border-cyan-700 px-3 py-0.5 text-xs uppercase tracking-wide text-cyan-300">
                {billing.billing_status.replace(/_/g, ' ')}
              </span>
            )}
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide text-cyan-400">
              Limits
            </p>
            <ul className="mt-2 space-y-1 text-sm text-cyan-200">
              {plan.limits &&
                Object.entries(plan.limits).map(([key, value]) => (
                  <li key={key} className="flex justify-between">
                    <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                    <span>{`${value}`}</span>
                  </li>
                ))}
            </ul>
          </div>

          {billing?.current_period_end && (
            <p className="text-xs text-cyan-400">
              Current period ends on{' '}
              {new Date(billing.current_period_end).toLocaleDateString()}
            </p>
          )}
          {billing?.trial_ends_at && billing.billing_status === 'trialing' && (
            <p className="text-xs text-cyan-400">
              Trial ends on {new Date(billing.trial_ends_at).toLocaleDateString()}
            </p>
          )}

          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}

          {canManage && (
            <div className="border-t border-cyan-800 pt-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-cyan-400">
                Billing actions
              </p>
              <div className="flex flex-wrap gap-2">
                {PLAN_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={
                      actionLoading ||
                      !token ||
                      !currentWorkspaceId ||
                      plan.id === option.id
                    }
                    onClick={() => handleUpgrade(option.id)}
                    className={`px-3 py-1 text-sm rounded border ${
                      plan.id === option.id
                        ? 'border-cyan-800 text-cyan-500'
                        : 'border-cyan-700 text-cyan-200 hover:bg-cyan-800/40'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
                {billing?.billing_status && billing.billing_status !== 'none' && (
                  <button
                    type="button"
                    disabled={actionLoading || !token || !currentWorkspaceId}
                    onClick={handleManageBilling}
                    className="px-3 py-1 text-sm rounded border border-cyan-500 text-cyan-100 hover:bg-cyan-800/40"
                  >
                    Manage billing
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-4 text-sm text-cyan-400">No plan found.</p>
      )}
    </div>
  );
}
