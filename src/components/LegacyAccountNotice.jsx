import React from 'react';
import { Link } from 'react-router-dom';

export default function LegacyAccountNotice({ email }) {
  const resetUrl = email ? '/forgot-password?email=' + encodeURIComponent(email) : '/forgot-password';

  return (
    <aside aria-label="Zmiana nazwy portalu" className="rounded-xl border border-current/20 px-4 py-3 text-sm">
      <p className="font-semibold">Z Ręki zmienia nazwę na Dziki Targ</p>
      <p className="mt-1">Twoje konto i wystawione przedmioty z zreki.pl są już na dzikitarg.pl. Przy pierwszym logowaniu hasłem ustaw nowe hasło, używając tego samego adresu e-mail.</p>
      <Link to={resetUrl} className="mt-1 inline-block font-semibold underline underline-offset-4">Ustaw nowe hasło</Link>
    </aside>
  );
}
