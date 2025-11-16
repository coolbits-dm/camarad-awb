import { useEffect, useState } from 'react';
import {
  getWalletUsage,
  BillingClientError
} from '../../lib/billingClient';
import type { UsageEvent } from '../../lib/billingClient';

type Props = {
  walletId: string;
  limit?: number;
  workspaceId: string | null;
  token: string | null;
};

function formatAmount(amountCents: number | null) {
  if (amountCents === null || Number.isNaN(amountCents)) {
    return '-';
  }
  return `$${(amountCents / 100).toFixed(2)}`;
}

export function UsageTimeline({
  walletId,
  limit = 50,
  workspaceId,
  token
}: Props) {
  const [events, setEvents] = useState<UsageEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    if (!workspaceId) {
      setEvents([]);
      setError('Select a workspace to view usage.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if (!token) {
      setEvents([]);
      setError('Sign in to view usage.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    getWalletUsage(walletId, { limit }, { workspaceId, token })
      .then((response) => {
        if (!active) return;
        setEvents(response.events);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof BillingClientError) {
          setError(`${err.code}: ${err.message}`);
        } else {
          setError(err.message || 'Failed to load usage');
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [walletId, limit, workspaceId, token]);

  if (loading) {
    return <div className="text-sm text-cyan-200">Loading usage…</div>;
  }

  if (error) {
    return <div className="text-sm text-red-400">Error: {error}</div>;
  }

  if (!events.length) {
    return <div className="text-sm text-yellow-300">No usage events.</div>;
  }

  return (
    <div className="overflow-x-auto rounded border border-cyan-700">
      <table className="min-w-full text-left text-sm text-cyan-100">
        <thead className="bg-cyan-900/40 text-xs uppercase tracking-wide text-cyan-300">
          <tr>
            <th className="px-3 py-2">Time</th>
            <th className="px-3 py-2">Service</th>
            <th className="px-3 py-2">Model</th>
            <th className="px-3 py-2">Tokens</th>
            <th className="px-3 py-2">Amount</th>
            <th className="px-3 py-2">Rate card</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr
              key={event.id}
              className="border-t border-cyan-800/60 hover:bg-cyan-900/30"
            >
              <td className="px-3 py-2 font-mono">
                {new Date(event.createdAt).toLocaleString()}
              </td>
              <td className="px-3 py-2">{event.service || '-'}</td>
              <td className="px-3 py-2">{event.model || '-'}</td>
              <td className="px-3 py-2 font-mono">{event.tokens}</td>
              <td className="px-3 py-2 font-mono">
                {formatAmount(event.amountCents)}
              </td>
              <td className="px-3 py-2 font-mono">
                {event.rateCardId || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
