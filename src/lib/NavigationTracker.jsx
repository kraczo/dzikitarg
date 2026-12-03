import { useEffect } from 'react';
import { useGuestMeasurement } from './guestMeasurement';
import { useAuth } from './AuthContext';
import { base44 } from '@/api/base44Client';

export default function NavigationTracker() {
  const { isAuthenticated, isLoadingAuth, authError } = useAuth();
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

  return null;
}
