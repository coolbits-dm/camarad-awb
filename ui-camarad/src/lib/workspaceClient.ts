const BASE_URL =
  import.meta.env.VITE_BILLING_BASE_URL ?? 'http://localhost:3001';

type WorkspaceResponse = {
  workspaces: RawWorkspace[];
};

type RawWorkspace = {
  id: string;
  name: string;
  owner_user_id?: string;
  metadata?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
  plan?: {
    key?: string;
  };
  current_role?: string | null;
  role?: string | null;
};

type WorkspaceDetailResponse = {
  workspace: RawWorkspace;
};

type WorkspaceLimitResponse = {
  limit: {
    workspace_id: string;
    monthly_token_limit: number;
    tokens_used: number;
    hard_cap: boolean;
    metadata: Record<string, unknown> | null;
    created_at: string;
    updated_at: string;
  };
};

type WorkspaceBillingResponse = {
  billing: WorkspaceBillingInfo;
};

type WorkspacePoliciesResponse = {
  policies: WorkspacePolicies;
};

type ProvisionWorkspaceResponse = {
  workspace: RawWorkspace & {
    wallet_id?: string;
    plan?: {
      key?: string;
      monthly_token_limit?: number;
    };
  };
};

type WorkspaceRequestOptions = {
  token?: string | null;
  workspaceId?: string | null;
};

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: WorkspaceRequestOptions
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined)
  };

  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options?.workspaceId) {
    headers['X-Workspace-Id'] = options.workspaceId;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    cache: 'no-store',
    ...init,
    headers
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Workspace API ${response.status} ${response.statusText}: ${
        body || 'no body'
      }`
    );
  }

  return response.json() as Promise<T>;
}

function mapWorkspace(raw: RawWorkspace): WorkspaceSummary {
  const metadata = raw.metadata ?? {};
  const planFromMetadata = metadata?.plan as string | undefined;
  const planFromPayload = raw.plan?.key;
  return {
    id: raw.id,
    name: raw.name,
    ownerUserId: raw.owner_user_id ?? null,
    createdAt: raw.created_at ?? '',
    metadata,
    planKey: planFromMetadata ?? planFromPayload ?? null,
    currentRole: raw.current_role ?? raw.role ?? null
  };
}

export type WorkspaceSummary = {
  id: string;
  name: string;
  ownerUserId: string | null;
  createdAt: string;
  metadata: Record<string, unknown>;
  planKey: string | null;
  currentRole: string | null;
};

export type WorkspaceDetails = WorkspaceSummary;

export type WorkspaceLimits = {
  workspaceId: string;
  monthlyTokenLimit: number;
  tokensUsed: number;
  hardCap: boolean;
  metadata: Record<string, unknown>;
  updatedAt: string;
};

export type WorkspacePolicies = {
  allow_agent_types?: string[];
  blocked_actions?: string[];
  max_daily_usage?: number;
  model_restrictions?: string[];
  [key: string]: unknown;
};

export type WorkspaceBillingInfo = {
  cycle: {
    workspace_id: string;
    period_start: string;
    period_end: string;
    rollover_tokens: number;
  };
  usage: number;
  limit: WorkspaceLimits | null;
};

export async function listWorkspaces(
  options?: WorkspaceRequestOptions
): Promise<WorkspaceSummary[]> {
  const response = await request<WorkspaceResponse>(
    '/v1/workspaces',
    undefined,
    options
  );
  return response.workspaces.map(mapWorkspace);
}

export async function getWorkspaceDetails(
  id: string,
  options?: WorkspaceRequestOptions
): Promise<WorkspaceDetails> {
  const response = await request<WorkspaceDetailResponse>(
    `/v1/workspaces/${id}`,
    undefined,
    options
  );
  return mapWorkspace(response.workspace);
}

export async function getWorkspaceLimits(
  id: string,
  options?: WorkspaceRequestOptions
): Promise<WorkspaceLimits> {
  const response = await request<WorkspaceLimitResponse>(
    `/v1/workspaces/${id}/limits`,
    undefined,
    options
  );
  const raw = response.limit;
  return {
    workspaceId: raw.workspace_id,
    monthlyTokenLimit: raw.monthly_token_limit,
    tokensUsed: raw.tokens_used,
    hardCap: raw.hard_cap,
    metadata: raw.metadata ?? {},
    updatedAt: raw.updated_at
  };
}

export async function getWorkspaceBilling(
  id: string,
  options?: WorkspaceRequestOptions
): Promise<WorkspaceBillingInfo> {
  const response = await request<WorkspaceBillingResponse>(
    `/v1/workspaces/${id}/billing`,
    undefined,
    options
  );
  return response.billing;
}

export async function getWorkspacePolicies(
  id: string,
  options?: WorkspaceRequestOptions
): Promise<WorkspacePolicies> {
  const response = await request<WorkspacePoliciesResponse>(
    `/v1/workspaces/${id}/policies`,
    undefined,
    options
  );
  return (response.policies ?? {}) as WorkspacePolicies;
}

export async function provisionWorkspace(
  payload: {
    name: string;
    planKey?: string;
  },
  options?: WorkspaceRequestOptions
): Promise<WorkspaceSummary> {
  const response = await request<ProvisionWorkspaceResponse>(
    '/v1/workspaces',
    {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name,
        plan: payload.planKey ?? undefined
      })
    },
    options
  );

  return mapWorkspace(response.workspace);
}
