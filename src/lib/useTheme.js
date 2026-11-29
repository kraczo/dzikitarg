import { useEffect, useSyncExternalStore } from 'react';
import { prototypeSite } from './productPath';

function savedTheme() {
  try { return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'; }
  catch { return 'light'; }
}

let theme = savedTheme();
const listeners = new Set();

function applyTheme(value) {
  theme = value;
  const root = document.documentElement;
  if (prototypeSite) {
    root.classList.toggle('dark', value === 'dark');
    root.classList.toggle('market-dark', value === 'dark');
  } else {
    root.classList.toggle('light', value === 'light');
  }
  listeners.forEach(listener => listener());
}

// Restore the saved palette before React paints the first route.
if (prototypeSite) applyTheme(theme);
window.addEventListener('storage', event => {
  if (event.key === 'theme' || event.key === null) applyTheme(savedTheme());
});

function toggle() {
  const next = theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', next); } catch { /* Keep the choice for this visit. */ }
  applyTheme(next);
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme() {
  useEffect(() => {
    if (!prototypeSite) applyTheme(theme);
  }, []);
  return { theme: useSyncExternalStore(subscribe, () => theme), toggle };
}
