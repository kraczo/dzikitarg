import { createElement } from 'react';
import { toast } from '@/components/ui/use-toast';
import { SupportContact, supportMessage } from '@/components/SupportError';
import { changePending } from '@/lib/requestActivity';

let csrfToken;

class ApiError extends Error {
  constructor(message, status, data, retryAfter = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.retryAfter = retryAfter;
  }
}
async function getCsrf() {
  if (csrfToken) return csrfToken;
  csrfToken = fetch('/api/csrf', { credentials: 'include' }).then(async response => {
    if (!response.ok) throw new Error('csrf_unavailable');
    const data = await response.json();
    return data.csrfToken;
  }).catch(error => { csrfToken = undefined; throw error; });
  return csrfToken;
}
async function api(url, options = {}, showProgress = true) {
  if (showProgress) changePending(1);
  try {
    const method = options.method ?? 'GET';
    const headers = new Headers(options.headers);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) headers.set('csrf-token', await getCsrf());
    if (options.body && !(options.body instanceof FormData)) headers.set('content-type', 'application/json');
    const response = await fetch(url, { ...options, method, headers, credentials: 'include' });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(data?.error || `HTTP ${response.status}`, response.status, data, response.headers.get('Retry-After'));
    return data;
  } catch (error) {
    const unexpected = !(error instanceof ApiError) || error.status >= 500 || error.message === 'internal_error';
    const authForm = /^\/api\/auth\/(register|login|email\/|password\/)/.test(url);
    const rejectedAction = options.method && !['GET','HEAD','OPTIONS'].includes(options.method) && error.status >= 400;
    if (showProgress && (unexpected || rejectedAction) && !authForm) {
      toast({title:unexpected ? supportMessage : 'Nie udało się wykonać tej czynności.', description:createElement(SupportContact), variant:'destructive'});
    }
    if (!(error instanceof ApiError)) throw new ApiError(supportMessage, 0);
    throw error;
  } finally {
    if (showProgress) changePending(-1);
  }
}
function entityClient(name) {
  const base = `/api/entities/${name}`;
  return {
    list(sort, limit, offset) { const q = new URLSearchParams(); if (offset) q.set('offset', String(offset)); if (sort) q.set('sort', sort); if (limit) q.set('limit', String(limit)); return api(`${base}?${q}`); },
    filter(filter = {}, sort, limit) { const q = new URLSearchParams({ filter: JSON.stringify(filter) }); if (sort) q.set('sort', sort); if (limit) q.set('limit', String(limit)); return api(`${base}?${q}`); },
    create(data) { return api(base, { method: 'POST', body: JSON.stringify(data) }); },
    update(id, data) { return api(`${base}/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(data) }); },
    delete(id) { return api(`${base}/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  };
}
const entityNames = ['User', 'Item', 'Auction', 'Bid', 'LiveAuction', 'ChatMessage', 'Message', 'Order', 'Portfolio', 'PromoCode', 'PromotePayment', 'SiteBanner', 'Favorite', 'UserFollow', 'UserReview'];
const entities = Object.fromEntries(entityNames.map(name => [name, entityClient(name)]));
async function uploadFile({ file, private: isPrivate = false }) { const form = new FormData(); form.append('file', file); return api(`/api/uploads${isPrivate ? '?private=1' : ''}`, { method: 'POST', body: form }); }

function reportMetric(kind,id){
  try{
    if(!id || location.hostname!=='dzikitarg.pl' || localStorage.getItem('dzikitarg.googleAnalyticsConsent.v2')!=='granted')return;
    api('/api/studio-metrics',{method:'POST',keepalive:true,body:JSON.stringify({kind,id})},false).catch(()=>{});
  }catch{/* analytics is optional */}
}
window.addEventListener('dzikitarg:metric',({detail})=>{
  if(['view_item','view_studio','add_to_cart'].includes(detail?.kind))reportMetric(detail.kind,detail.item_id);
});
window.addEventListener('dzikitarg:begin_checkout',({detail})=>reportMetric('begin_checkout',detail?.item_id));

export const base44 = {
  performance:days=>api('/api/workshop/performance?days='+days),
  watch:()=>api('/api/workshop/watch'),
  saveWatch:data=>api('/api/workshop/watch',{method:'POST',body:JSON.stringify(data)}),
  adminOrders: {list: filters => api('/api/admin/orders?' + new URLSearchParams(filters))},
  aiUsage: {summary: () => api('/api/admin/ai-usage')},
  offerSuggestions: {
    availability: () => api('/api/offer-suggestions', {}, false),
    create: imageIds => api('/api/offer-suggestions', { method: 'POST', body: JSON.stringify({imageIds}) }, false),
  },
  entities,
  catalog: { similar: id => api('/api/catalog/similar/'+encodeURIComponent(id),{},false), categoryItems: id => api('/api/catalog/categories/' + encodeURIComponent(id) + '/items') },
  orders: { guest: data => api('/api/orders/guest', { method: 'POST', body: JSON.stringify(data) }) },
  workshop: {
    templates: () => api('/api/workshop/templates'),
    saveTemplate: (name, values) => api('/api/workshop/templates', {method:'POST', body:JSON.stringify({name,values})}),
    removeTemplate: id => api('/api/workshop/templates/' + encodeURIComponent(id), {method:'DELETE'}),
    followed: () => api('/api/workshop/followed'),
    saved: () => api('/api/workshop/saved'),
    lists: () => api('/api/workshop/lists'),
    createList: (name, firstItem) => api('/api/workshop/lists', {method:'POST',body:JSON.stringify({name,firstItem})}),
    include: (id,item,included) => api('/api/workshop/lists/' + encodeURIComponent(id) + '/items/' + encodeURIComponent(item), {method:'PUT',body:JSON.stringify({included})}),
    share: (id,enabled) => api('/api/workshop/lists/' + encodeURIComponent(id) + '/share', {method:'PUT',body:JSON.stringify({enabled})}),
    shared: token => api('/api/workshop/shared/' + encodeURIComponent(token)),
  },
  studios: { list: () => api('/api/studios') },
  auth: {
    async me() {
      const { user } = await api('/api/auth/me?optional=1');
      if (!user) throw new ApiError('unauthorized', 401, { error: 'unauthorized' });
      return user;
    },
    register: ({ email, password, invite }) => api('/api/auth/register', { method: 'POST', body: JSON.stringify({ email, password, invite }) }),
    loginViaEmailPassword: (email, password) => api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    verifyOtp: ({ email, otpCode }) => api('/api/auth/email/verify', { method: 'POST', body: JSON.stringify({ email, code: otpCode }) }),
    resendOtp: email => api('/api/auth/email/resend', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPasswordRequest: email => api('/api/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPassword: ({ resetToken, newPassword }) => api('/api/auth/password/reset', { method: 'POST', body: JSON.stringify({ token: resetToken, password: newPassword }) }),
    async updateMe(data) { return (await api('/api/auth/me', { method: 'PATCH', body: JSON.stringify(data) })).user; },
    async logout(redirectTo = '/') { await api('/api/auth/logout', { method: 'POST' }); if (redirectTo !== false) window.location.assign(redirectTo); },
    redirectToLogin(returnTo = window.location.pathname + window.location.search + window.location.hash) { window.location.assign(`/login?returnTo=${encodeURIComponent(returnTo)}`); },
    loginWithProvider(provider, returnTo = '/') { if (provider !== 'google') throw new Error('Unsupported login provider'); window.location.assign('/api/auth/google?returnTo=' + encodeURIComponent(returnTo)); },
    setToken() {},
  },
  integrations: { Core: { UploadFile: uploadFile, InvokeLLM: async () => { throw new ApiError('ai_feature_disabled', 503); } } },
  functions: { invoke: (name, payload) => api(`/api/functions/${encodeURIComponent(name)}`, { method: 'POST', body: JSON.stringify(payload ?? {}) }) },
  studioTrust: id => api('/api/studios/'+encodeURIComponent(id)+'/trust',{},false),
  activity: {
    seo: () => api('/api/admin/seo', {}, false),
    source: source => api('/api/activity/source',{method:'POST',body:JSON.stringify({source})},false),
    async heartbeat(guestId) {
      try {
        return await api('/api/activity/heartbeat', {
          method: 'POST', body: guestId ? JSON.stringify({ guestId }) : undefined,
        }, false);
      } catch (error) {
        // Another tab may have replaced the CSRF cookie during its first visit.
        if (error.status === 403) csrfToken = undefined;
        throw error;
      }
    },
    async clicks(report) {
      try {
        return await api('/api/activity/clicks', {method:'POST', body:JSON.stringify(report), keepalive:true}, false);
      } catch (error) {
        if (error.status === 403) csrfToken = undefined;
        throw error;
      }
    },
    accounts: range => api('/api/admin/activity/accounts?' + new URLSearchParams(range), {}, false),
    summary: () => api('/api/admin/activity', {}, false),
    history: range => api('/api/admin/activity/history?' + new URLSearchParams(range), {}, false),
  },
  payments: {
    seller: () => api('/api/payments/seller'),
    connect: data => api('/api/payments/connect', {method:'POST',body:JSON.stringify(data)}),
    config: () => api('/api/payments/config'),
    checkout: data => api('/api/payments/checkout', { method: 'POST', body: JSON.stringify(data) }),
  },
};
