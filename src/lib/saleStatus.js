const labels = {
  reserved: 'Zarezerwowane · oczekuje na akceptację',
  awaiting_payment: 'Sprzedane · oczekuje na wpłatę',
  paid: 'Sprzedane · opłacone',
};

export function soldItemLabel(item) {
  return labels[item.sale_stage] ?? 'Sprzedane';
}

export function confirmedOrderLabel(order) {
  if (order.payment_method === 'arrange' && order.payment_status === 'pending') return 'Sprzedane · oczekuje na dane do wpłaty';
  if (order.payment_status === 'paid') return labels.paid;
  if (order.payment_status === 'pending') return labels.awaiting_payment;
  if (order.payment_status === 'refunded') return 'Płatność zwrócona';
  if (order.payment_status === 'failed') return 'Płatność nieudana';
  return 'Potwierdzone';
}
