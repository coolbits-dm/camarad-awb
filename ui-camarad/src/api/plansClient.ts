import { apiClient } from '../lib/apiClient';

export interface PlanLimits {
  monthly_cbT?: number;
  max_workspaces?: number;
  max_members?: number;
  max_panels?: number;
  [key: string]: number | undefined;
}

export interface Plan {
  id: string;
  name: string;
  stripe_price_id: string | null;
  limits: PlanLimits;
}

export type BillingStatus =
  | 'none'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'unpaid';

export interface WorkspaceBilling {
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  billing_email?: string | null;
  billing_status: BillingStatus;
  trial_ends_at?: string | null;
  current_period_end?: string | null;
}

export interface WorkspacePlanResponse {
  plan: Plan;
  billing?: WorkspaceBilling | null;
}

export async function getWorkspacePlan(
  workspaceId: string,
  token?: string | null
): Promise<WorkspacePlanResponse> {
  const response = await apiClient.get(`/v1/workspaces/${workspaceId}/plan`, {
    token: token ?? undefined
  });
  return response as WorkspacePlanResponse;
}

export async function setWorkspacePlan(
  workspaceId: string,
  planId: string,
  token?: string | null
): Promise<WorkspacePlanResponse> {
  const response = await apiClient.post(
    `/v1/workspaces/${workspaceId}/plan`,
    {
      token: token ?? undefined,
      body: { plan_id: planId }
    }
  );
  return response as WorkspacePlanResponse;
}
