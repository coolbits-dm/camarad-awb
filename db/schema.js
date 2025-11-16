import { pgTable, uuid, text, timestamp, integer, jsonb, boolean, bigint as pgBigInt } from 'drizzle-orm/pg-core';

export const ledgerEntries = pgTable('ledger_entries', {
  id: uuid('id').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  eventType: text('event_type').notNull(),
  amount: integer('amount'),
  currency: text('currency'),
  walletId: text('wallet_id').notNull().default('default'),
  cbTokensDelta: integer('cb_tokens_delta').notNull(),
  stripeEventId: text('stripe_event_id').notNull().unique(),
  metadata: jsonb('metadata')
});

export const wallets = pgTable('wallets', {
  walletId: text('wallet_id').primaryKey(),
  balanceCents: integer('balance_cents').notNull().default(0),
  status: text('status').notNull().default('active'),
  type: text('type').notNull().default('user'),
  metadata: jsonb('metadata'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const ledgerAudit = pgTable('ledger_audit', {
  id: uuid('id').primaryKey(),
  ledgerId: uuid('ledger_id').notNull().references(() => ledgerEntries.id),
  oldBalance: integer('old_balance'),
  newBalance: integer('new_balance'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const walletAudit = pgTable('wallet_audit', {
  id: uuid('id').primaryKey(),
  walletId: text('wallet_id').notNull(),
  action: text('action').notNull(),
  amountCents: integer('amount_cents').notNull(),
  beforeBalanceCents: integer('before_balance_cents').notNull(),
  afterBalanceCents: integer('after_balance_cents').notNull(),
  source: text('source'),
  correlationId: text('correlation_id'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const CBT_SCALE = 100;

export const cbTokens = pgTable('cb_tokens', {
  walletId: text('wallet_id').primaryKey().references(() => wallets.walletId, { onDelete: 'cascade' }),
  balanceTokens: integer('balance_tokens').notNull().default(0),
  reservedTokens: integer('reserved_tokens').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const rateCards = pgTable('rate_cards', {
  id: uuid('id').primaryKey(),
  service: text('service').notNull(),
  model: text('model').notNull(),
  tokensPerRequest: integer('tokens_per_request').notNull(),
  tokensPerUnit: integer('tokens_per_unit'),
  currency: text('currency'),
  amountCents: integer('amount_cents'),
  metadata: jsonb('metadata'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const tokenLedger = pgTable('token_ledger', {
  id: uuid('id').primaryKey(),
  walletId: text('wallet_id').notNull().references(() => cbTokens.walletId, { onDelete: 'cascade' }),
  deltaTokens: integer('delta_tokens').notNull(),
  reason: text('reason').notNull(),
  source: text('source'),
  correlationId: text('correlation_id'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const usageEvents = pgTable('usage_events', {
  id: uuid('id').primaryKey(),
  walletId: text('wallet_id').notNull().references(() => cbTokens.walletId, { onDelete: 'cascade' }),
  rateCardId: uuid('rate_card_id').references(() => rateCards.id),
  service: text('service'),
  model: text('model'),
  tokensUsed: integer('tokens_used').notNull(),
  costCents: integer('cost_cents'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email'),
  displayName: text('display_name'),
  metadata: jsonb('metadata').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const workspaces = pgTable('workspaces', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  owner_user_id: text('owner_user_id').notNull(),
  metadata: jsonb('metadata').default({}),
  plan_id: text('plan_id').notNull().default('free'),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow()
});

export const workspace_members = pgTable('workspace_members', {
  id: uuid('id').primaryKey(),
  workspace_id: uuid('workspace_id').notNull(),
  user_id: text('user_id').notNull(),
  role: text('role').notNull().default('member'),
  created_at: timestamp('created_at').defaultNow()
});

export const workspace_limits = pgTable('workspace_limits', {
  workspace_id: uuid('workspace_id').primaryKey(),
  monthly_token_limit: integer('monthly_token_limit').notNull(),
  tokens_used: integer('tokens_used').notNull().default(0),
  hard_cap: boolean('hard_cap').notNull().default(true),
  metadata: jsonb('metadata').default({}),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow()
});

export const workspace_policies = pgTable('workspace_policies', {
  id: uuid('id').primaryKey(),
  workspace_id: uuid('workspace_id').notNull(),
  key: text('key').notNull(),
  value: jsonb('value').notNull(),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow()
});

export const workspace_billing_cycle = pgTable('workspace_billing_cycle', {
  workspace_id: uuid('workspace_id').primaryKey(),
  period_start: timestamp('period_start').notNull(),
  period_end: timestamp('period_end').notNull(),
  rollover_tokens: pgBigInt('rollover_tokens', { mode: 'number' }).default(0),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow()
});

export const workspace_billing = pgTable('workspace_billing', {
  workspace_id: uuid('workspace_id').primaryKey(),
  stripe_customer_id: text('stripe_customer_id'),
  stripe_subscription_id: text('stripe_subscription_id'),
  billing_email: text('billing_email'),
  billing_status: text('billing_status').notNull().default('none'),
  trial_ends_at: timestamp('trial_ends_at', { withTimezone: true }),
  current_period_end: timestamp('current_period_end', { withTimezone: true }),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const workspace_invites = pgTable('workspace_invites', {
  id: uuid('id').primaryKey(),
  workspace_id: uuid('workspace_id').notNull(),
  email: text('email').notNull(),
  role: text('role').notNull(),
  token: text('token').notNull(),
  status: text('status').notNull().default('pending'),
  invited_by: text('invited_by').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  accepted_at: timestamp('accepted_at', { withTimezone: true })
});
