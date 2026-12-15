const key = 'dzikitarg:home-visit';

export function nextVisit() {
  try {
    const previous = localStorage.getItem(key);
    const visit = previous === null ? 0 : (Number(previous) + 1) % 1_000_000_000;
    const value = Number.isSafeInteger(visit) && visit >= 0 ? visit : 0;
    localStorage.setItem(key, String(value));
    return value;
  } catch {
    // Browsers can disable storage. Keep a single draw for this history entry.
    return Math.floor(Math.random() * 1_000_000_000);
  }
}

// Reloading the default homepage is a fresh visit. Keep the order when
// restoring a specific page, an expanded list, a filter or a return anchor.
export function resetVisitOnReload() {
  const entry = history.state;
  if (entry?.usr?.homeVisit == null || location.pathname !== '/' || (location.hash && location.hash !== '#produkty') ||
      performance.getEntriesByType('navigation')[0]?.type !== 'reload') return;
  const params = new URLSearchParams(location.search);
  if (['strona','limit','realizacja','sort','kolekcja','q','kategoria','typ'].some(k => params.has(k))) return;
  history.replaceState({...entry, usr:{...entry.usr, homeVisit:undefined, returnCard:null}}, '');
}
