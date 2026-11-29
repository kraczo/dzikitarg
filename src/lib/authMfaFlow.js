import { base44 } from '@/api/base44Client';

export class MfaError extends Error {
  constructor(message = 'MFA is not enabled', status = 503, retryAfter = null) { super(message); this.status = status; this.retryAfter = retryAfter; }
  get mustSignInAgain() { return this.status === 401; }
}
const unavailable = async () => { throw new MfaError(); };
export function mfaSession() { return { verify: unavailable, sendSignInCode: unavailable, setupAuthenticator: unavailable, confirmAuthenticator: unavailable, sendPhoneCode: unavailable, confirmPhone: unavailable, status: unavailable, sendProofCode: unavailable, removeMethod: unavailable, forgetDevices: unavailable }; }
export const signInToManageMfa = unavailable;
export async function resumeMfa() { return null; }
export async function loadSignInOptions() { return { name: 'dzikitarg.pl', auth_config: { mfa_policy: 'disabled', enabled_auth_methods: ['email_password', 'google'] } }; }
export function signInWithProvider(provider, returnTo) { return base44.auth.loginWithProvider(provider, returnTo); }
export function finishSignIn(_accessToken, returnTo = '/') { window.location.assign(returnTo); }
