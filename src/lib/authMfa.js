import { base44 } from '@/api/base44Client';

export const loginWithMfa = (email, password) => base44.auth.loginViaEmailPassword(email, password);
export async function continueMfa() { throw new Error('MFA is not enabled'); }
export function loginWithSocial(provider, returnTo) { return base44.auth.loginWithProvider(provider, returnTo); }
export function loginWithGoogle(returnTo) { return loginWithSocial('google', returnTo); }
