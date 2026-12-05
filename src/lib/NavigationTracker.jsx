import { useEffect } from 'react';
import { useGuestMeasurement } from './guestMeasurement';
import { useAuth } from './AuthContext';
import { base44 } from '@/api/base44Client';

export default function NavigationTracker() {
  const { user, isAuthenticated, isLoadingAuth, authError } = useAuth();
  const choice = useGuestMeasurement();
  const guestId = choice && choice !== 'off' ? choice : undefined;

  useEffect(() => {
    if (isLoadingAuth || authError || (!isAuthenticated && !guestId)) return;
    let pending = false;
    async function heartbeat() {
      if (document.visibilityState !== 'visible' || pending) return;
      pending = true;
      try {
        await base44.activity.heartbeat(guestId);
      } catch {
        // A temporary connection failure is retried on the next heartbeat.
      } finally {
        pending = false;
      }
    }
    heartbeat();
    const timer = window.setInterval(heartbeat, 60_000);
    document.addEventListener('visibilitychange', heartbeat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', heartbeat);
    };
  }, [isAuthenticated, isLoadingAuth, authError, guestId]);

  useEffect(() => {
    if (!user?.id) return;
    const stream = crypto.randomUUID();
    const counts = new Map();
    const sent = new Map();
    const clock = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Warsaw'});
    let timer;
    function flush() {
      clearTimeout(timer);
      timer = undefined;
      for (const [day, clicks] of counts) {
        if (clicks <= (sent.get(day) || 0)) continue;
        base44.activity.clicks({account:user.id, stream, day, clicks}).then(() => {
          sent.set(day, Math.max(clicks, sent.get(day) || 0));
        }).catch(() => { /* The next flush retries the cumulative count. */ });
      }
    }
    function click(event) {
      if (!event.isTrusted || event.button !== 0) return;
      const day = clock.format(new Date());
      counts.set(day, (counts.get(day) || 0) + 1);
      if (!timer) timer = setTimeout(flush, 1500);
    }
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    const retry = setInterval(flush, 30000);
    document.addEventListener('click', click, true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      clearInterval(retry);
      document.removeEventListener('click', click, true);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [user?.id]);

  return null;
}
