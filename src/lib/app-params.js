// Compatibility object retained for inactive legacy screens. Authentication is
// cookie-based; no access token or platform application ID is stored in the browser.
export const appParams = {
  appId: 'dzikitarg',
  token: null,
  fromUrl: typeof window === 'undefined' ? '/' : window.location.href,
  functionsVersion: null,
  appBaseUrl: typeof window === 'undefined' ? '' : window.location.origin,
};
