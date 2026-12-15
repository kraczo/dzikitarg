import 'dotenv/config';
import { feesApply } from './tariff.js';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_ORIGIN: z.string().url(),
  PUBLIC_APP_URL: z.string().url(),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  CSRF_SECRET: z.string().min(32),
  STORAGE_ROOT: z.string().min(1),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(10_485_760),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
});

export const portfolioFeeWaived = () => !feesApply();

export function canCreatePortfolio(user: {portfolioActive: boolean; role: string}) {
  return portfolioFeeWaived() || user.portfolioActive || user.role === 'ADMIN';
}

export type AppConfig = z.infer<typeof envSchema>;

export function getConfig(env = process.env): AppConfig {
  return envSchema.parse(env);
}
