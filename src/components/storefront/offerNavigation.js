import { catalogHref } from '../../../server/catalogSeo';
import { browseCollections as collections, sectionLabel } from './catalog';

export function storefrontCardId(itemId, shelf = '') {
  return shelf ? 'polka-' + shelf + '-' + itemId : 'kafelek-' + itemId;
}

export function resultLabel(query, section, categoryName) {
  return query ? `Wyniki dla „${query}”` : sectionLabel(categoryName, section) || categoryName;
}

function listParams(params) {
  const result = new URLSearchParams();
  for (const key of ['kolekcja','kategoria','typ','q','sort','limit','realizacja','strona']) {
    const value = params.get(key);
    if (value) result.set(key,value);
  }
  return result;
}

export function storefrontProductSearch(params, shelf) {
  const result = listParams(params);
  result.set('z','katalogu');
  if (shelf) result.set('polka',shelf);
  return '?' + result.toString();
}

export function storefrontReturn(search, itemId) {
  const params = new URLSearchParams(search);
  if (params.get('z') !== 'katalogu') return null;
  const list = listParams(params);
  const shelf = collections.find(c=>c.id===params.get('polka'));
  const collection = collections.find(c=>c.id===list.get('kolekcja'));
  const label = shelf?.name || collection?.name || resultLabel(list.get('q'), list.get('typ'), list.get('kategoria'));
  const href = catalogHref(list);
  return {href, card:storefrontCardId(itemId,shelf?.id), label, onHome:!collection && !list.get('kategoria') && !list.get('q')};
}
