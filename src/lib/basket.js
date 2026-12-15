const key = 'dzikitarg.basket.v1';
export function readCart() {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || '[]');
    return rows.filter((r) => typeof r?.id === 'string' && (!r.size || typeof r.size === 'string')).slice(0, 60);
  } catch {
    return [];
  }
}
export function writeCart(rows) {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
    window.dispatchEvent(new Event('cartchange'));
    return true;
  } catch {
    return false;
  }
}
export function compatible(a, b) {
  return (
    a.seller_id &&
    a.seller_id === b.seller_id &&
    a.billing_group === b.billing_group &&
    a.shipping_size === b.shipping_size &&
    a.workshop?.time === b.workshop?.time &&
    a.workshop?.mode === b.workshop?.mode
  );
}
export function parcels(items) {
  return items.every((i) => i.workshop?.bundleLimit >= items.length) ? 1 : items.length;
}
export function resolveCart(rows, items) {
  return rows.map(({ id, size }) => {
    const i = items.find((a) => a.id === id && a.status === 'available' && a.type === 'listing' && a.quantity > 0);
    const v = i?.size_variants?.find((o) => o.size === size);
    if (!i || (!v && (size || i.size_variants?.length))) return { id, missing: true };
    return { ...i, size, price: Number(v?.price ?? i.price) };
  });
}
