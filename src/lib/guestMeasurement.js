import { useSyncExternalStore } from 'react';

const key = 'dzikitarg.guestMeasurement';
const changeEvent = 'guest-measurement-change';
let fallback = null;

function readChoice() {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function subscribe(listener) {
  function onStorage(event) {
    if (event.key === key || event.key === null) {
      fallback = null;
      listener();
    }
  }
  window.addEventListener('storage', onStorage);
  window.addEventListener(changeEvent, listener);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(changeEvent, listener);
  };
}

export function useGuestMeasurement() {
  return useSyncExternalStore(subscribe, readChoice);
}

export function chooseGuestMeasurement(allow) {
  const current = readChoice();
  const choice = allow ? (current && current !== 'off' ? current : crypto.randomUUID()) : 'off';
  try {
    localStorage.setItem(key, choice);
  } catch {
    // When storage is unavailable, respect the choice for this page only.
  }
  fallback = choice;
  window.dispatchEvent(new Event(changeEvent));
}
