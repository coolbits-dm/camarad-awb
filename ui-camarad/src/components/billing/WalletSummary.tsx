import { useEffect, useState } from 'react';
import {
  getWalletBalance,
  BillingClientError
} from '../../lib/billingClient';
import type { WalletBalanceResponse } from '../../lib/billingClient';

type Props = {
  walletId: string;
  workspaceId: string | null;
  token: string | null;
};

export function WalletSummary({ walletId, workspaceId, token }: Props) {
  const [data, setData] = useState<WalletBalanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    if (!workspaceId) {
      setError('Select a workspace to view wallet balances.');
      setData(null);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if (!token) {
      setError('Sign in to view wallet balances.');
      setData(null);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    getWalletBalance(walletId, { workspaceId, token })
      .then((response) => {
        if (!active) return;
        setData(response);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof BillingClientError) {
          setError(`${err.code}: ${err.message}`);
        } else {
          setError(err.message || 'Failed to load wallet balance');
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [walletId, workspaceId, token]);

  if (loading) {
    return <div className="text-sm text-cyan-200">Loading wallet balance…</div>;
  }

  if (error) {
    return <div className="text-sm text-red-400">Error: {error}</div>;
  }

  if (!data) {
    return <div className="text-sm text-yellow-300">No wallet data.</div>;
  }

  const moneyBalance = (data.balanceCents / 100).toFixed(2);
  const formatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  return (
    <div className="space-y-4 rounded border border-cyan-700 p-4 bg-black/40">
      <div>
        <h3 className="text-xl font-bold text-cyan-300">
          Wallet {data.walletId}
        </h3>
        <p className="text-sm text-cyan-200">
          Status: <span className="font-mono">{data.status}</span> / Type:{' '}
          <span className="font-mono">{data.type}</span>
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-cyan-200">Money balance</dt>
          <dd className="text-2xl text-white font-bold">${moneyBalance}</dd>
        </div>
        <div>
          <dt className="text-cyan-200">Token balance</dt>
          <dd className="text-2xl text-white font-bold">
            {data.tokenBalance.toLocaleString()}
          </dd>
        </div>
        <div>
          <dt className="text-cyan-200">Reserved tokens</dt>
          <dd className="text-white">
            {data.reservedTokens.toLocaleString()}
          </dd>
        </div>
        <div>
          <dt className="text-cyan-200">Last updated</dt>
          <dd className="text-white">
            {formatter.format(new Date(data.updatedAt))}
          </dd>
        </div>
      </dl>

      <p className="text-xs text-cyan-400">
        Correlation: {data.correlationId}
      </p>
    </div>
  );
}
