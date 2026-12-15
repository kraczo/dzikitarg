import { ShipmentForm, TrackingLinks } from '@/components/profile/ShipmentTracking';
import OrderPaymentDetails from '@/components/profile/OrderPaymentDetails';
import { confirmedOrderLabel } from '@/lib/saleStatus';
import PaymentDetailsNotice from '@/components/profile/PaymentDetailsNotice';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate, Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { ArrowLeft, Clock, Check, Tag, Phone, Package, X, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReviewModal from '@/components/review/ReviewModal';

const formatPrice = value => Number(value).toLocaleString('pl-PL', { style: 'currency', currency: 'PLN' });

function CopyContact({ value, label }) {
  const [message, setMessage] = useState('');
  if (!value) return null;
  return <button type="button" className="text-xs underline" aria-label={`Kopiuj ${label}`}
    onBlur={() => setMessage('')} onClick={async () => {
      try { await navigator.clipboard.writeText(value); setMessage('Skopiowano'); }
      catch { setMessage('Zaznacz i skopiuj ręcznie'); }
    }}><span aria-live="polite">{message || 'Kopiuj'}</span></button>;
}

function DeliveryAddress({ order }) {
  if (order.shipping_method === 'paczkomat') {
    return <p className="text-sm text-[#f5f0e8]">
      <strong>{order.paczkomat_id}</strong>
      <span className="block">{order.pickup_point_address || 'Adres punktu nie został zapisany przy zakupie. Sprawdź kod punktu przed nadaniem.'}</span>
    </p>;
  }
  return order.shipping_address && <p className="text-sm text-[#f5f0e8]">
    {order.shipping_address}, {order.shipping_postal} {order.shipping_city}
  </p>;
}

function InpostLabel({ order }) {
  if (order.status !== 'confirmed' || order.payment_status !== 'paid') return null;
  const locker = order.shipping_method === 'paczkomat';
  if (!locker && !(order.shipping_method === 'courier' && order.shipping_size)) return null;

  const mini = order.shipping_size === 'XS';
  const large = order.shipping_size === 'D';
  const url = new URL(mini ? 'https://inpost.pl/aplikacja-mobilna' : large ? 'https://manager.paczkomaty.pl/' : 'https://inpost.pl/SzybkieNadania/pl');
  if (locker && order.paczkomat_id && !mini && !large) url.searchParams.set('point', order.paczkomat_id);

  return <div className="space-y-2">
    <Button asChild><a href={url.href} target="_blank" rel="noopener noreferrer">
      {mini ? 'Nadaj paczkę Mini w InPost Mobile' : 'Wygeneruj etykietę InPost'}
    </a></Button>
    <p className="text-sm text-[#c4bcb3]">
      {mini ? 'Gabaryt XS nadasz z kodem w aplikacji InPost Mobile.' :
        large ? 'Gabaryt D nadasz w Managerze Paczek. Po opłaceniu pobierz etykietę.' :
        locker ? 'Sprawdź punkt odbiorcy, wybierz gabaryt i uzupełnij dane w InPost. Po opłaceniu pobierz etykietę.' :
        'W InPost wybierz dostawę do domu lub firmy i gabaryt paczki. Po opłaceniu pobierz etykietę.'}
      {' '}Za nadanie płacisz jako sprzedawca.
      {order.parcels > 1 && ` Liczba paczek w zamówieniu: ${order.parcels}. Każdą nadaj osobno.`}
    </p>
  </div>;
}

function PendingOrderCard({ order, item, seller, onConfirm, onReject, isLoading }) {
  const pickup = order.shipping_method === 'pickup';
  const [shippingCost, setShippingCost] = useState(pickup ? '0' : '');
  const validPrice = /^\d{1,10}([.,]\d{1,2})?$/.test(shippingCost);
  const [chosenMethod, setChosenMethod] = useState('');
  const [destination, setDestination] = useState('');
  const deferred = order.payment_method === 'arrange';
  const method = deferred ? (chosenMethod || (seller?.bank_account && !seller?.blik_number ? 'transfer' : 'blik')) : order.payment_method;
  const savedDestination = method === 'blik' ? seller?.blik_number : seller?.bank_account;
  const needsDestination = !savedDestination?.trim();
  const total = Number(order.amount) + Number(shippingCost.replace(',', '.'));
  const shippingLabel = {
    paczkomat: 'Paczkomat InPost',
    courier: 'Kurier',
    poczta: 'Poczta Polska',
    pickup: 'Odbiór osobisty',
  }[order.shipping_method] || order.shipping_method;

  return (
    <div className="rounded-xl overflow-hidden border-2 border-[#5a6650] bg-[#1e2a1e]">
      {/* Green banner */}
      <div className="bg-[#2d4a2d] px-4 py-2.5 flex items-center gap-2">
        <div className="w-2.5 h-2.5 rounded-full bg-[#7cb587] animate-pulse flex-shrink-0" />
        <p className="text-[#7cb587] text-xs font-bold uppercase tracking-wide">
          🛒 Nowe zamówienie – wymagane zatwierdzenie
        </p>
      </div>

      {/* Item + buyer info */}
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#3d3a35] flex-shrink-0">
            <img
              src={item?.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100'}
              alt={item?.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[#f5f0e8] font-semibold text-sm truncate">{item?.title || '...'}</p>
            <p className="text-lg font-bold text-[#c4a77d]">{order.total_amount?.toLocaleString('pl-PL')} zł</p>
            <p className="text-xs text-[#8b8580]">{order.quantity || 1} szt.</p>
          </div>
        </div>

        {order.basket?.map(line=><p className="text-sm" key={line.item_id}>{line.title} {line.size} · {Number(line.price).toLocaleString('pl-PL')} zł</p>)}
                  {/* Buyer details */}
        <div className="bg-[#2d2a26] rounded-xl p-3 space-y-2">
          <p className="text-xs text-[#8b8580] font-semibold uppercase tracking-wide mb-2">Dane kupującego</p>
          <div className="flex items-center gap-2">
            <span className="text-[#c4a77d] text-sm">👤</span>
            <span className="text-sm text-[#f5f0e8]">{order.buyer_name || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#c4a77d] flex-shrink-0" />
            {order.buyer_phone ? (
              <a href={`tel:${order.buyer_phone}`} className="text-sm text-[#f5f0e8] font-semibold">{order.buyer_phone}</a>
            ) : (
              <span className="text-sm text-[#6b6560]">Brak numeru</span>
            )}
            <CopyContact value={order.buyer_phone} label="telefon" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#c4a77d] text-sm">✉</span>
            <span className="text-sm text-[#f5f0e8]">{order.buyer_email}</span> <CopyContact value={order.buyer_email} label="e-mail" />
          </div>
          {order.payment_method && (
            <div className="flex items-center gap-2">
              <span className="text-[#c4a77d] text-sm">💳</span>
              <span className="text-sm text-[#f5f0e8]">
                Preferowana płatność: <span className="font-semibold">
                  {order.payment_method === 'stripe' ? 'Stripe · karta lub BLIK' : order.payment_method === 'blik' ? '📱 BLIK' : order.payment_method === 'transfer' ? '🏦 Przelew bankowy' : order.payment_method === 'arrange' ? 'Sprzedawca podaje dane do wpłaty' : order.payment_method}
                </span>
              </span>
            </div>
          )}
          <div className="flex items-start gap-2">
            <Package className="w-4 h-4 text-[#c4a77d] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-[#f5f0e8]">{shippingLabel}</p>
              <DeliveryAddress order={order} />
            </div>
          </div>
        </div>

        <form onSubmit={event => {
          event.preventDefault();
          if (validPrice && !isLoading) onConfirm(order, shippingCost, {
            method, ...(needsDestination ? { destination: destination.trim() } : {}),
          });
        }} className="space-y-3">
          {pickup ? <p>Odbiór osobisty · 0,00 zł</p> : <label className="block">
            Koszt wysyłki (zł)
            <input className="block mt-1 p-2 rounded bg-[#2d2a26] text-[#f5f0e8]" type="text"
              inputMode="decimal" required pattern={String.raw`[0-9]{1,10}([.,][0-9]{1,2})?`}
              placeholder="np. 15,99" value={shippingCost} onChange={e => setShippingCost(e.target.value)} />
          </label>}
          {deferred && <label className="block">Metoda płatności dla tego zamówienia
            <select className="block mt-1 p-2 rounded bg-[#2d2a26] text-[#f5f0e8]" value={method} onChange={event => { setChosenMethod(event.target.value); setDestination(''); }}>
              <option value="blik">BLIK na telefon</option>
              <option value="transfer">Przelew bankowy</option>
            </select>
          </label>}
          {needsDestination && <label className="block">
            {method === 'blik' ? 'Numer telefonu do BLIK' : 'Numer konta bankowego'}
            <input className="block mt-1 p-2 rounded bg-[#2d2a26] text-[#f5f0e8]" type={method === 'blik' ? 'tel' : 'text'}
              value={destination} required maxLength={64} onChange={event => setDestination(event.target.value)} />
            <small>Dane zostaną użyte tylko dla tego zamówienia.</small>
          </label>}
          {validPrice && <p>Razem do zapłaty <strong>{formatPrice(total)}</strong></p>}
          <p className="text-sm">Po akceptacji kupujący otrzyma pełną kwotę i dane do płatności {order.guest ? 'e-mailem' : 'w wiadomościach'}.</p>
          <div className="flex gap-2">
            <Button type="submit" disabled={isLoading || !validPrice || (needsDestination && !destination.trim())}
              className="flex-1 bg-[#5a6650] hover:bg-[#6a7660] text-white font-bold flex items-center justify-center gap-2 h-12">
              <Check className="w-5 h-5" /> Zaakceptuj zamówienie
            </Button>
            <Button
              type="button" aria-label="Odrzuć zamówienie" onClick={() => onReject(order)}
              disabled={isLoading}
              variant="ghost"
              className="w-12 h-12 p-0 text-[#c23a3a] hover:bg-[#c23a3a]/10 flex-shrink-0"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MySales() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('sold');
  const [reviewTarget, setReviewTarget] = useState(null);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const { data: myListings = [] } = useQuery({
    queryKey: ['myListings', user?.email],
    queryFn: () => user ? base44.entities.Item.filter({ created_by: user.email }) : [],
    enabled: !!user
  });

  const { data: pendingOrders = [] } = useQuery({
    queryKey: ['pendingOrders', user?.email],
    queryFn: () => base44.entities.Order.filter({ seller_email: user.email, status: 'pending' }, '-created_date'),
    enabled: !!user,
    refetchInterval: 10000
  });

  async function refreshOrders() {
    await Promise.all(['pendingOrders', 'allSellerOrders', 'readyToShip', 'pendingOrdersForProfile', 'orders', 'myListings', 'item', 'items', 'orderItems', 'soldItems']
      .map(key => queryClient.invalidateQueries({ queryKey: [key] })));
  }

  const changeOrder = useMutation({
    mutationFn: ({ id, changes }) => base44.entities.Order.update(id, changes),
    onSuccess: async (_order, { changes }) => {
      if (changes.status === 'confirmed') setActiveTab('sold');
      await refreshOrders();
    },
    onError: error => { if (error.message === 'order_state_changed') refreshOrders(); },
  });

  const getItem = (itemId) => myListings.find(i => i.id === itemId);

  // All orders for seller's items (confirmed/shipped/delivered)
  const { data: allSellerOrders = [] } = useQuery({
    queryKey: ['allSellerOrders', user?.email],
    queryFn: () => base44.entities.Order.filter({
      seller_email: user.email, status: { $in: ['confirmed', 'shipped', 'delivered'] },
    }, '-created_date'),
    enabled: !!user,
    refetchOnMount: true,
  });

  const { data: readyToShip = [] } = useQuery({
    queryKey: ['readyToShip', user?.email],
    queryFn: async () => {
      const orders = await base44.entities.Order.filter({ seller_email: user.email, status: 'confirmed',
        payment_status: 'paid', shipping_method: { $ne: 'pickup' } }, 'created_date', 1000);
      return orders.sort((a, b) => (a.payment_confirmed_at || a.created_date).localeCompare(b.payment_confirmed_at || b.created_date));
    },
    enabled: !!user,
  });
  const unpaid=allSellerOrders.filter(o=>o.status==='confirmed' && o.payment_status==='pending')
    .sort((a,b)=>a.created_date.localeCompare(b.created_date));
  const visibleOrders = activeTab==='unpaid' ? unpaid : activeTab === 'ready' ? readyToShip : allSellerOrders;

  const { data: mySellerReviews = [] } = useQuery({
    queryKey: ['mySellerReviews', user?.email],
    queryFn: () => base44.entities.UserReview.filter({ reviewer_email: user.email, role: 'seller_reviews_buyer' }),
    enabled: !!user
  });

  const reviewedOrderIds = new Set(mySellerReviews.map(r => r.order_id));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Sprzedaję</h1>
        </div>
      </header>

      <div className="px-4 py-4">
        <PaymentDetailsNotice user={user} listings={myListings} />
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          <button onClick={()=>setActiveTab('unpaid')} aria-pressed={activeTab==='unpaid'} className="rounded-lg px-4 py-2 text-sm aria-pressed:bg-[#5a6650]">Bez wpłaty ({unpaid.length})</button>
          <button onClick={() => setActiveTab('ready')} aria-pressed={activeTab === 'ready'}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'ready' ? 'bg-[#5a6650] text-white' : 'bg-[#2d2a26] text-[#c4bcb3]'}`}>
            <Package className="w-4 h-4" /> Do wysłania ({readyToShip.length})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all relative ${
              activeTab === 'pending'
                ? 'bg-[#c4a77d] text-[#1a1a1a]'
                : 'bg-[#2d2a26] text-[#8b8580]'
            }`}
          >
            <Clock className="w-4 h-4" />
            Starsze do akceptacji
            {pendingOrders.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 bg-[#c23a3a] text-white text-xs font-bold rounded-full">
                {pendingOrders.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('sold')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'sold'
                ? 'bg-[#5a6650] text-white'
                : 'bg-[#2d2a26] text-[#8b8580]'
            }`}
          >
            <Tag className="w-4 h-4" />
            Sprzedane ({allSellerOrders.length})
          </button>
        </div>

        {changeOrder.isError && <p role="alert" className="my-3 text-sm">
          {changeOrder.error.message === 'payment_method_unavailable'
            ? <>Uzupełnij w <Link className="underline" to="/EditProfile#dane-do-platnosci">profilu</Link> dane dla metody wybranej przez kupującego, a następnie zaakceptuj zamówienie.</>
            : changeOrder.error.message === 'invalid_payment_destination' ? 'Sprawdź numer telefonu do BLIK lub numer rachunku.'
            : changeOrder.error.message === 'order_state_changed' ? 'Stan zamówienia się zmienił. Sprawdź aktualny status.'
            : 'Nie udało się zapisać zmiany. Sprawdź dane i spróbuj ponownie.'}
        </p>}

        {/* Pending orders */}
        {activeTab === 'pending' && (
          <div className="space-y-3">
            {pendingOrders.length === 0 && (
              <div className="text-center py-12 bg-[#2d2a26] rounded-xl">
                <Clock className="w-12 h-12 text-[#3d3a35] mx-auto mb-3" />
                <p className="text-[#8b8580]">Brak oczekujących zamówień</p>
              </div>
            )}
            {pendingOrders.map(order => (
              <PendingOrderCard
                key={order.id}
                order={order}
                item={getItem(order.item_id)}
                seller={user}
                onConfirm={(order, cost, payment) => changeOrder.mutate({ id: order.id, changes: { status: 'confirmed', shipping_cost: cost, payment } })}
                onReject={order => {if(window.confirm('Odrzucić zamówienie i zwolnić rezerwację?'))changeOrder.mutate({ id: order.id, changes: { status: 'cancelled' } })}}
                isLoading={changeOrder.isPending}
              />
            ))}
          </div>
        )}

        {/* Sold items - last transactions */}
        {activeTab !== 'pending' && (
          <div className="space-y-3">
            {visibleOrders.length === 0 && (
              <div className="text-center py-12 bg-[#2d2a26] rounded-xl">
                <p className="text-[#8b8580]">{activeTab === 'ready' ? 'Brak opłaconych zamówień do wysłania' : 'Brak transakcji sprzedaży'}</p>
              </div>
            )}
            {visibleOrders.map(order => {
              const item = getItem(order.item_id);
              const alreadyReviewed = reviewedOrderIds.has(order.id);
              const shippingLabel = {
                paczkomat: 'Paczkomat InPost',
                courier: 'Kurier',
                poczta: 'Poczta Polska',
                pickup: 'Odbiór osobisty',
              }[order.shipping_method] || order.shipping_method;

              const statusLabel = {
                confirmed: { label: confirmedOrderLabel(order), color: 'text-[#c4a77d] bg-[#c4a77d]/10' },
                shipped: { label: 'Wysłane', color: 'text-blue-400 bg-blue-400/10' },
                delivered: { label: 'Dostarczone', color: 'text-[#7cb587] bg-[#7cb587]/10' },
              }[order.status] || { label: order.status, color: 'text-[#8b8580] bg-[#8b8580]/10' };

              return (
                <div key={order.id} className="bg-[#2d2a26] rounded-xl p-4 space-y-3">
                  {/* Item row */}
                  <Link to={createPageUrl(`ItemDetail?id=${order.item_id}`)} className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#3d3a35] flex-shrink-0">
                      <img
                        src={item?.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100'}
                        alt={item?.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[#f5f0e8] font-semibold text-sm truncate">{item?.title || '—'}</p>
                      <p className="text-sm font-bold text-[#c4a77d]">{order.total_amount?.toLocaleString('pl-PL')} zł</p>
                      <p className="text-xs text-[#6b6560]">{new Date(order.created_date).toLocaleDateString('pl-PL')}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-bold rounded-full flex-shrink-0 ${statusLabel.color}`}>
                      {statusLabel.label}
                    </span>
                  </Link>

                  {order.basket?.map(line=><p className="text-sm" key={line.item_id}>{line.title} {line.size} · {Number(line.price).toLocaleString('pl-PL')} zł</p>)}
                  {/* Buyer details */}
                  <div className="bg-[#1a1a1a] rounded-xl p-3 space-y-1.5">
                    <p className="text-xs text-[#8b8580] font-semibold uppercase tracking-wide mb-2">Dane kupującego</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[#c4a77d] text-sm">👤</span>
                      <span className="text-sm text-[#f5f0e8]">{order.buyer_name || '—'}</span>
                    </div>
                    {order.buyer_phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-[#c4a77d] flex-shrink-0" />
                        <a href={`tel:${order.buyer_phone}`} className="text-sm text-[#f5f0e8] font-semibold">{order.buyer_phone}</a>
                        <CopyContact value={order.buyer_phone} label="telefon" />
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-[#c4a77d] text-sm">✉</span>
                      <span className="text-sm text-[#f5f0e8]">{order.buyer_email}</span> <CopyContact value={order.buyer_email} label="e-mail" />
                    </div>
                    {order.payment_method && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#c4a77d] text-sm">💳</span>
                        <span className="text-sm text-[#f5f0e8]">
                          {order.payment_method === 'stripe' ? 'Stripe · karta lub BLIK' : order.payment_method === 'blik' ? '📱 BLIK' : order.payment_method === 'transfer' ? '🏦 Przelew bankowy' : order.payment_method === 'arrange' ? 'Sprzedawca podaje dane do wpłaty' : order.payment_method}
                        </span>
                      </div>
                    )}
                    <div className="flex items-start gap-2">
                      <Package className="w-4 h-4 text-[#c4a77d] flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-[#f5f0e8]">{shippingLabel}</p>
                        <DeliveryAddress order={order} />
                      </div>
                    </div>
                  </div>

                  {order.variant_size && <p>Rozmiar {order.variant_size} · {formatPrice(order.variant_unit_price)}/szt.</p>}
                  <p>Produkty {formatPrice(order.amount)} + dostawa {formatPrice(order.shipping_cost)} = <strong>{formatPrice(order.total_amount)}</strong></p>
                  {order.shipping_size && order.shipping_method !== 'pickup' && <p>Gabaryt InPost {order.shipping_size} · paczki {order.parcels}</p>}
                  {order.status==='confirmed' && order.payment_status==='pending' && order.payment_method!=='stripe' && <div className="space-y-2 text-sm">
                    {order.payment_method!=='arrange' && <p>{order.reservation_due_at && <strong>{Date.now()>=Date.parse(order.reservation_due_at)?'Minął termin rezerwacji':'Rezerwacja do'} · {new Date(order.reservation_due_at).toLocaleString('pl-PL')}. </strong>}Przed anulowaniem sprawdź wpływy na koncie.</p>}
                    {order.reminder_at && <p role="status">Przypomnienie wysłano {new Date(order.reminder_at).toLocaleString('pl-PL')}</p>}
                    {['blik','transfer'].includes(order.payment_method) && !order.payment_email_pending && Date.now()-Date.parse(order.reminder_at || order.created_date)>=86400000 && (!order.reservation_due_at || Date.parse(order.reservation_due_at)<=Date.now()+48*3600000) &&
                      <Button disabled={changeOrder.isPending} onClick={()=>{if(window.confirm('Wysłać kupującemu przypomnienie o wpłacie?'))changeOrder.mutate({id:order.id,changes:{remind:true}})}}>Przypomnij o wpłacie</Button>}
                  </div>}
                  {order.status === 'confirmed' && order.payment_method === 'arrange' &&
                    <OrderPaymentDetails seller={user} busy={changeOrder.isPending} onSend={payment => changeOrder.mutate({id:order.id,changes:{payment}})}/>}
                  {order.payment_email_pending && <div role="status">
                    <p>E-mail z danymi do płatności oczekuje na wysłanie.</p>
                    <Button disabled={changeOrder.isPending} onClick={() => changeOrder.mutate({ id: order.id, changes: { resend_payment_email: true } })}>
                      Ponów wysyłkę danych
                    </Button>
                  </div>}
                  {order.payment_status === 'pending' && !['arrange','stripe'].includes(order.payment_method) && <Button disabled={changeOrder.isPending}
                    onClick={() => changeOrder.mutate({ id: order.id, changes: { payment_status: 'paid' } })}>
                    Potwierdź otrzymanie wpłaty · {formatPrice(order.total_amount)}
                  </Button>}
                  {order.payment_method === 'stripe' && order.payment_status === 'paid' && <p>Prowizja Dzikiego Targu: {formatPrice(order.platform_fee_grosz / 100)}</p>}
                  {order.payment_status === 'paid' && <p role="status">Wpłata potwierdzona{order.payment_confirmed_at && ' · ' + new Date(order.payment_confirmed_at).toLocaleDateString('pl-PL')}</p>}
                  <InpostLabel order={order} />

                  {order.status === 'confirmed' && order.payment_status === 'pending' && order.payment_method !== 'stripe' && <Button variant="outline" disabled={changeOrder.isPending}
                    onClick={() => { if (window.confirm('Anulować nieopłacone zamówienie i zwolnić przedmiot?')) changeOrder.mutate({id:order.id,changes:{status:'cancelled'}}); }}>
                    Anuluj nieopłacone zamówienie
                  </Button>}
                  {order.payment_status === 'paid' && order.shipping_method !== 'pickup' &&
                    (order.status === 'confirmed' || (order.status === 'shipped' && !order.tracking_number)) &&
                    <ShipmentForm order={order} busy={changeOrder.isPending} onSave={changes => changeOrder.mutate({ id: order.id, changes })} />}
                  <TrackingLinks order={order} />
                  {order.tracking_email_pending && <p role="status">E-mail ze śledzeniem czeka na wysłanie. Wysyłkę ponowimy automatycznie.</p>}
                  {order.status === 'confirmed' && order.payment_status === 'paid' && order.shipping_method === 'pickup' &&
                    <Button disabled={changeOrder.isPending} onClick={() => changeOrder.mutate({ id: order.id, changes: { status: 'delivered' } })}>
                      Potwierdź wydanie przedmiotu
                    </Button>}

                  {/* Review */}
                  {alreadyReviewed ? (
                    <div className="flex items-center gap-2 px-3 py-2 bg-[#1a1a1a] rounded-lg">
                      <Star className="w-4 h-4 fill-[#c4a77d] text-[#c4a77d]" />
                      <span className="text-xs text-[#8b8580]">Ocena kupującego wystawiona</span>
                    </div>
                  ) : order.status==='delivered' && order.payment_status==='paid' && !order.guest && (
                    <Button
                      size="sm"
                      onClick={() => setReviewTarget({ order, item })}
                      className="w-full bg-[#2d4a2d] hover:bg-[#3d5a3d] text-[#7cb587] border border-[#5a6650] font-medium"
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Oceń kupującego
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {reviewTarget && (
        <ReviewModal
          open={!!reviewTarget}
          onClose={(submitted) => {
            if (submitted) queryClient.invalidateQueries({queryKey:['mySellerReviews', user?.email]});
            setReviewTarget(null);
          }}
          order={reviewTarget.order}
          item={reviewTarget.item}
          currentUser={user}
          role="seller_reviews_buyer"
        />
      )}
    </div>
  );
}
