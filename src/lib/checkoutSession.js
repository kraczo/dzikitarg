import { base44 } from '@/api/base44Client';

function sessionRetryDelay(attempt, error) {
  const hint = error.retryAfter?.trim();
  if (hint) {
    const delay = /^\d+$/.test(hint) ? Number(hint) * 1000 : Date.parse(hint) - Date.now();
    if (Number.isFinite(delay) && delay <= 2_147_483_647) return Math.max(1000, delay);
  }
  return Math.min(60_000, 5000 * 2 ** attempt);
}

// Only a confirmed 401 allows guest checkout.
export const checkoutSessionQuery = {
  queryKey: ['checkoutSession'],
  queryFn: async () => {
    try {
      return await base44.auth.me();
    } catch (error) {
      if (error.status === 401) return null;
      throw error;
    }
  },
  gcTime: 0,
  retry: (_attempt, error) => error.status === 429,
  retryDelay: sessionRetryDelay,
};
