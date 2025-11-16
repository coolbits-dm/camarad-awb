const BASE_URL =
  import.meta.env.VITE_BILLING_BASE_URL ?? 'http://localhost:3001';

export class BillingClientError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'BillingClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export type BillingRequestOptions = {
  workspaceId?: string | null;
  token?: string | null;
};

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: BillingRequestOptions
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined)
  };

  if (options?.workspaceId) {
    headers['X-Workspace-Id'] = options.workspaceId;
  }
  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    cache: 'no-store',
    ...init,
    headers
  });

  if (!response.ok) {
    let parsedBody: any = null;
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
    const code =
      parsedBody?.code ||
      parsedBody?.error ||
      `BILLING_API_${response.status}`;
    const message =
      parsedBody?.message ||
      parsedBody?.error_description ||
      response.statusText ||
      'Billing API error';
    throw new BillingClientError(code, message, response.status, parsedBody);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

type RawWalletBalance = {
  correlation_id: string;
  walletId: string;
  wallet?: {
    balance?: number;
    balance_cents?: number;
    status?: string;
    type?: string;
  };
  tokens?: {
    balance_tokens?: number;
    reserved_tokens?: number;
    updated_at?: string;
  };
};

type RawUsageResponse = {
  correlation_id: string;
  walletId: string;
  usage: Array<{
    id: string;
    walletId: string;
    rateCardId: string | null;
    service: string | null;
    model: string | null;
    tokensUsed: number;
    costCents: number | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
  }>;
};

export type WalletBalanceResponse = {
  walletId: string;
  correlationId: string;
  status: string;
  type: string;
  balance: number;
  balanceCents: number;
  tokenBalance: number;
  reservedTokens: number;
  updatedAt: string;
};

export type UsageEvent = {
  id: string;
  walletId: string;
  service: string | null;
  model: string | null;
  tokens: number;
  amountCents: number | null;
  createdAt: string;
  rateCardId: string | null;
  metadata: Record<string, unknown> | null;
};

export type WalletUsageResponse = {
  walletId: string;
  correlationId: string;
  events: UsageEvent[];
};

export async function getWalletBalance(
  walletId: string,
  options?: BillingRequestOptions
): Promise<WalletBalanceResponse> {
  const raw = await request<RawWalletBalance>(
    `/v1/wallets/${encodeURIComponent(walletId)}/balance`,
    undefined,
    options
  );

  return {
    walletId: raw.walletId,
    correlationId: raw.correlation_id,
    status: raw.wallet?.status ?? 'unknown',
    type: raw.wallet?.type ?? 'user',
    balance: raw.wallet?.balance ?? 0,
    balanceCents: raw.wallet?.balance_cents ?? 0,
    tokenBalance: raw.tokens?.balance_tokens ?? 0,
    reservedTokens: raw.tokens?.reserved_tokens ?? 0,
    updatedAt: raw.tokens?.updated_at ?? new Date().toISOString()
  };
}

export async function getWalletUsage(
  walletId: string,
  params?: {
    from?: string;
    to?: string;
    limit?: number;
  },
  options?: BillingRequestOptions
): Promise<WalletUsageResponse> {
  const search = new URLSearchParams();
  if (params?.from) search.set('from', params.from);
  if (params?.to) search.set('to', params.to);
  if (params?.limit) search.set('limit', String(params.limit));

  const qs = search.toString();
  const raw = await request<RawUsageResponse>(
    `/v1/wallets/${encodeURIComponent(walletId)}/usage${
      qs ? `?${qs}` : ''
    }`,
    undefined,
    options
  );

  return {
    walletId: raw.walletId,
    correlationId: raw.correlation_id,
    events: raw.usage.map((event) => ({
      id: event.id,
      walletId: event.walletId,
      service: event.service,
      model: event.model,
      tokens: event.tokensUsed,
      amountCents: event.costCents,
      createdAt: event.createdAt,
      rateCardId: event.rateCardId,
      metadata: event.metadata
    }))
  };
}

type CheckoutSessionResponse = {
  url: string;
};

type PortalSessionResponse = {
  url: string;
};

function withWorkspaceHeader(
  workspaceId: string,
  options?: BillingRequestOptions
): BillingRequestOptions {
  return {
    ...options,
    workspaceId: options?.workspaceId ?? workspaceId
  };
}

export async function createCheckoutSession(
  workspaceId: string,
  planId: string,
  options?: BillingRequestOptions
): Promise<string> {
  const response = await request<CheckoutSessionResponse>(
    `/v1/workspaces/${encodeURIComponent(
      workspaceId
    )}/billing/checkout-session`,
    {
      method: 'POST',
      body: JSON.stringify({ plan_id: planId })
    },
    withWorkspaceHeader(workspaceId, options)
  );
  return response.url;
}

export async function createPortalSession(
  workspaceId: string,
  options?: BillingRequestOptions
): Promise<string> {
  const response = await request<PortalSessionResponse>(
    `/v1/workspaces/${encodeURIComponent(workspaceId)}/billing/portal-session`,
    {
      method: 'POST'
    },
    withWorkspaceHeader(workspaceId, options)
  );
  return response.url;
}
