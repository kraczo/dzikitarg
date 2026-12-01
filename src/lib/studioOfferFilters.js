import { currentCategoryName } from '../../server/wallDecor';
import { directoryFiltersFrom } from './studioDirectoryFilters';

export function studioOfferFilters(search) {
  const params = new URLSearchParams(search);
  const order = params.get('sort');
  const limit = Number(params.get('limit'));
  return {
    category: currentCategoryName(params.get('kategoria')) || '',
    order: ['asc', 'desc', 'new'].includes(order) ? order : 'picked',
    limit: Number.isSafeInteger(limit) && limit >= 8 ? limit : 8,
  };
}

export function studioOfferSearch(search, {category, order, limit}, fromStudio = false) {
  const params = new URLSearchParams(directoryFiltersFrom(search));
  if (category) params.set('kategoria', category);
  if (order !== 'picked') params.set('sort', order);
  if (limit > 8) params.set('limit', String(limit));
  if (fromStudio) params.set('z', 'pracowni');
  return params.size ? '?' + params.toString() : '';
}

export function studioOfferAnchor(itemId) {
  return 'oferta-' + itemId;
}
