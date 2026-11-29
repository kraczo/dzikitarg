export function isStorefrontCard(id) {
  return typeof id === 'string' && /^(kafelek|polka)-/.test(id);
}

// Mark the current history entry before the link pushes its destination.
export function rememberCard(event, anchor = event.currentTarget.id) {
  if (!anchor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const entry = window.history.state;
  if (isStorefrontCard(anchor)) {
    window.history.replaceState({...entry, usr:{...entry?.usr, returnCard:anchor}}, '', location.pathname + location.search);
  } else {
    window.history.replaceState(entry, '', '#' + anchor);
  }
}
