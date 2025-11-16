import dotenv from 'dotenv';
import { z } from 'zod';

const envSchema = z.object({
  STRIPE_SECRET_KEY: z.string().min(1, 'STRIPE_SECRET_KEY is required'),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, 'STRIPE_WEBHOOK_SECRET is required'),
  PORT: z.string().optional(),
  DEV_MODE: z.string().optional(),
  DISCORD_WEBHOOK: z.string().optional(),
  TELEGRAM_TOKEN: z.string().optional(),
  TELEGRAM_CHAT: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  CBLM_BASE_URL: z.string().optional(),
  CBLM_API_KEY: z.string().optional(),
  AUTH_JWT_SECRET: z.string().optional(),
  AUTH_TOKEN_TTL_SECONDS: z.string().optional(),
  DEV_DEFAULT_USER_ID: z.string().optional()
}).passthrough();

export function validateEnv(env = process.env) {
  envSchema.parse(env);
}

dotenv.config({ path: process.env.ENV_PATH || '.env' });
validateEnv(process.env);
