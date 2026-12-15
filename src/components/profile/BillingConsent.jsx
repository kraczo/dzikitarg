import React from 'react';

export default function BillingConsent({ checked, onChange }) {
  return (
    <label className="flex items-start gap-2 text-sm leading-relaxed">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        Akceptuję{' '}
        <a className="underline" href="/Terms" target="_blank" rel="noreferrer">
          regulamin
        </a>{' '}
        i proszę o rozpoczęcie usługi przed upływem 14 dni. Przyjmuję do wiadomości, że po pełnym wykonaniu
        usługi utracę prawo odstąpienia.
      </span>
    </label>
  );
}
