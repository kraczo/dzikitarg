const listeners = new Set();
let pending = 0;

export const isRequestPending = () => pending > 0;
export function subscribeRequests(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function changePending(delta) {
  const before = isRequestPending();
  pending += delta;
  if (before !== isRequestPending()) listeners.forEach(listener => listener());
}
