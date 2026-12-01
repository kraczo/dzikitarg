import React, { useState } from 'react';

export default function OrderPaymentDetails({ seller, busy, onSend }) {
  const [method, setMethod] = useState(seller?.bank_account && !seller?.blik_number ? 'transfer' : 'blik');
  const [destination, setDestination] = useState('');
  const saved = method === 'blik' ? seller?.blik_number : seller?.bank_account;
  return <form className="space-y-2" onSubmit={event => {
    event.preventDefault();
    onSend({method, ...(saved ? {} : {destination:destination.trim()})});
  }}>
    <p>Kupujący czeka na dane do wpłaty.</p>
    <label className="block">Metoda płatności
      <select value={method} onChange={event => {setMethod(event.target.value); setDestination('');}}>
        <option value="blik">BLIK na telefon</option><option value="transfer">Przelew bankowy</option>
      </select>
    </label>
    {saved ? <p>Użyjemy danych zapisanych w profilu.</p> : <label className="block">
      {method === 'blik' ? 'Numer telefonu do BLIK' : 'Numer konta bankowego'}
      <input required maxLength={64} value={destination} onChange={event=>setDestination(event.target.value)} />
    </label>}
    <button className="underline" disabled={busy || (!saved && !destination.trim())}>Wyślij dane do wpłaty</button>
  </form>;
}
