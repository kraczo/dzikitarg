export function directoryFilterSearch(query, field) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (field) params.set('dziedzina', field);
  const search = params.toString();
  return search ? '?' + search : '';
}

export function directoryFiltersFrom(search) {
  const params = new URLSearchParams(search);
  return directoryFilterSearch(params.get('q'), params.get('dziedzina'));
}

export function directoryCardAnchor(studioPath) {
  return 'pracownia-' + studioPath.split('/')[2];
}
