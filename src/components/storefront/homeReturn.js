// Older history entries use shelfReturn for links opened from a carousel.
export function savedHomeView(state) {
  return state?.homeReturn || state?.shelfReturn;
}

export function homeReturnUrl(state, fallback = '/') {
  const view = savedHomeView(state);
  return view ? '/' + view.search + '#' + view.id : fallback;
}

export function openFromHome(event, navigate, destination, anchor, position) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openResultsFromList(navigate, destination, anchor, true, position, position == null ? anchor : event.currentTarget);
}

export function openResultsFromList(navigate, destination, anchor, isHome, position, offsetElement = anchor) {
  const view = {
    id: anchor.id,
    search: window.location.search,
    headingTop: offsetElement.getBoundingClientRect().top,
    categoryScroll: anchor.closest('.category-bar')?.scrollLeft,
    position,
  };
  const entry = window.history.state;
  const sourceState = {...entry?.usr, [isHome ? 'homeReturn' : 'resultsReturn']:view};
  window.history.replaceState({...entry, usr:sourceState}, '', '#' + anchor.id);
  const homeReturn = savedHomeView(sourceState);
  navigate(destination, {state:homeReturn ? {homeReturn, homeVisit:sourceState.homeVisit} : null});
}

// Some browsers discard pushState data when a deep link is reloaded.
export function preserveHomeReturnOnReload() {
  const key = 'storefront:home-return-on-reload';
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (saved?.url === location.href && performance.getEntriesByType('navigation')[0]?.type === 'reload' && !savedHomeView(history.state?.usr)) {
      history.replaceState({...history.state, usr:{...history.state?.usr, homeReturn:saved.view}}, '');
    }
  } catch { /* History navigation also works when session storage is unavailable. */ }
  window.addEventListener('pagehide', () => {
    const view = savedHomeView(history.state?.usr);
    try {
      if (view) sessionStorage.setItem(key, JSON.stringify({url:location.href, view}));
      else sessionStorage.removeItem(key);
    } catch { /* Session storage is optional. */ }
  });
}
