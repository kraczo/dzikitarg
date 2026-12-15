import { PersonalizationField, PersonalizationText } from '@/components/item/Personalization';
import {cartQuery} from '@/components/item/Basket';
import {readCart,writeCart,resolveCart,compatible,parcels} from '@/lib/basket';
import DeliveryAddressFields from '@/components/DeliveryAddressFields';
import { formatGrosz, tariffs, effectiveSize } from '../../server/shipping';
import React, { useCallback, useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { checkoutSessionQuery } from '@/lib/checkoutSession';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useNoIndex } from '@/lib/useSeoMeta';
import { productPath } from '@/lib/productPath';
import { createPageUrl } from '../utils';
import { ArrowLeft, MapPin, Check, Package, Truck, User, Phone, MessageCircle, Smartphone, CreditCard } from 'lucide-react';
import SizePicker from '@/components/item/SizePicker';
import PaczkomatPicker from '@/components/create/PaczkomatPicker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';

const shippingMethods = [
  { id: 'paczkomat', label: 'Paczkomat', icon: Package, desc: 'Odbiór w wybranym punkcie InPost' },
  { id: 'courier', label: 'Kurier', icon: Truck, desc: 'Dostawa na adres domowy' },
  { id: 'pickup', label: 'Odbiór osobisty', icon: User, desc: 'Po uzgodnieniu ze sprzedawcą' },
];

const paymentMethods = [
  { id: 'stripe', label: 'Karta lub BLIK', icon: CreditCard, desc: 'Bezpieczna płatność w Stripe' },
  { id: 'blik', label: 'BLIK na telefon', icon: Smartphone, desc: 'Przelew na numer telefonu sprzedawcy' },
  { id: 'transfer', label: 'Przelew bankowy', icon: CreditCard, desc: 'Przelew na rachunek sprzedawcy' },
];

const checkoutError = error => error?.data?.message || error?.message;

export default function Checkout() {
  const params = new URLSearchParams(useLocation().search);
  const itemId = params.get('id');
  const requestedSize = params.get('rozmiar') || '';
  const cart=params.get('koszyk');
  return <OrderForm cart={cart} key={JSON.stringify([itemId, requestedSize,cart])} itemId={itemId} requestedSize={requestedSize}/>;
}

function OrderForm({ itemId, requestedSize,cart }) {
  useNoIndex();
  const navigate = useNavigate();
  const {state} = useLocation();
  const fromProduct = state?.fromProduct;
  const canReturnToProduct = fromProduct?.id === itemId && Number.isInteger(fromProduct?.index)
    && window.history.state?.idx === fromProduct.index + 1;
  const queryClient = useQueryClient();

  const [preferredShipping, setShippingMethod] = useState('paczkomat');
  const [preferredMethod, setPreferredMethod] = useState('');
  const [receiptItem, setReceiptItem] = useState(null);
  useEffect(() => {
    if (receiptItem) {
      document.getElementById('order-confirmed')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [receiptItem]);
  const [guestEmailSent, setGuestEmailSent] = useState(true);
  const [receipt, setReceipt] = useState(null);
  const [checkoutKey] = useState(() => crypto.randomUUID());
  const [answers, setAnswers] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [guest, setGuest] = useState({ name: '', email: '', terms: false, website: '' });

  const [formData, setFormData] = useState({
    phone: '',
    address: '',
    city: '',
    postal: '',
    paczkomatId: '',
    pickupPointAddress: '',
  });

  const setPickupPoint = useCallback((code, address = '') => setFormData(previous => ({ ...previous, paczkomatId: code, pickupPointAddress: address })), []);

  const { data: listing, isLoading: loadingItem, isError: itemError, refetch } = useQuery({
    queryKey: ['item', itemId],
    queryFn: () => base44.entities.Item.filter({ id: itemId }).then(res => res[0] ?? null),
    enabled: !!itemId
  });

  const item = receiptItem || listing;
  const [sizeChoice, setSizeChoice] = useState(requestedSize);
  const variants = item?.size_variants || [];
  const variant = variants.find(option => option.size === sizeChoice);
  const unitPrice = variant?.price ?? item?.price ?? 0;
  const needsSize = !variant && (variants.length > 0 || Boolean(sizeChoice));
  const size = effectiveSize(item?.shipping_size);
  const fees = { ...tariffs[size], pickup: 0 };
  const deliveries = shippingMethods.filter(method => fees[method.id] !== null);
  const shippingMethod = deliveries.find(method => method.id === preferredShipping)?.id ?? deliveries[0].id;
  const group=useQuery({...cartQuery,enabled:!!cart && !receipt});
  let rows=[];
  try{const parsed=JSON.parse(cart);if(Array.isArray(parsed)&&parsed.length<=10&&parsed.every(r=>typeof r?.id==='string' && (!r.size||typeof r.size==='string')))rows=parsed}catch{/* invalid cart link */}
  const lines=resolveCart(rows,group.data||[]);
  const multi=lines.length>1;
  const parcelCount=receipt?.parcels ?? (multi?parcels([item||{},...lines.slice(1)]):quantity);
  const deliveryFee = fees[shippingMethod] * parcelCount;
  const subtotal=Math.round(unitPrice*100)*quantity+lines.slice(1).reduce((n,x)=>n+Math.round(x.price*100),0);
  const total = subtotal + deliveryFee;
  const works = [item,...lines.slice(1)];
  const answer = work => work?.workshop?.personalization ? answers[work.id]?.trim() || undefined : undefined;
  const personalized = works.filter(work => work?.workshop?.personalization);
  const invalidAnswer = personalized.some(work => {
    const rule = work.workshop.personalization;
    return (rule.required && !answer(work)) || answers[work.id]?.length > rule.limit;
  });
  const quote = { personalization:answer(item),
    ...(multi && {extras:lines.slice(1).map(work=>({id:work.id,size:work.size,personalization:answer(work)}))}), ...(variant && {variant_size:variant.size}), checkout_key: checkoutKey, total_grosz: total };
  const availableMethods = paymentMethods.filter(method => item?.available_payment_methods?.includes(method.id));
  const selectedMethod = availableMethods.find(method => method.id === preferredMethod) ?? availableMethods[0];
  const paymentMethod = selectedMethod?.id ?? 'arrange';
  const paymentLabel = selectedMethod?.label ?? 'Sprzedawca prześle dane do wpłaty';

  const session = useQuery(checkoutSessionQuery);
  const user = session.data;
  const isGuest = user === null;

  useEffect(() => {
    if (!user) return;
    setFormData(current => ({
      ...current,
      phone: current.phone || user.phone || '',
      address: current.address || user.address || '',
      city: current.city || user.city || '',
      postal: current.postal || user.postal_code || '',
    }));
  }, [user]);

  const { data: sellerInfo } = useQuery({
    queryKey: ['sellerInfo', item?.created_by],
    queryFn: async () => {
      if (!item?.created_by) return null;
      const users = await base44.entities.User.filter({ email: item.created_by });
      return users[0] || null;
    },
    enabled: !!item?.created_by
  });

  const sendRequest = useMutation({
    mutationFn: async () => {
      const point = shippingMethod === 'paczkomat' ? {
        paczkomat_id: formData.paczkomatId.trim(),
        pickup_point_address: formData.pickupPointAddress.trim(),
      } : {};
      if (isGuest) return base44.orders.guest({
        ...quote, item_id: itemId, buyer_name: guest.name.trim(), buyer_email: guest.email.trim(),
        buyer_phone: formData.phone.trim(), quantity, payment_method: paymentMethod,
        shipping_method: shippingMethod, shipping_address: shippingMethod === 'courier' ? formData.address.trim() : '',
        shipping_city: shippingMethod === 'courier' ? formData.city.trim() : '',
        shipping_postal: shippingMethod === 'courier' ? formData.postal.trim() : '',
        ...point, terms_accepted: guest.terms, website: guest.website,
      });
      return base44.entities.Order.create({
        ...quote, item_id: itemId,
        buyer_email: user.email,
        buyer_name: user.shipping_name || user.full_name,
        buyer_phone: formData.phone,
        quantity,
        payment_method: paymentMethod,
        shipping_method: shippingMethod,
        shipping_address: shippingMethod === 'courier' ? formData.address : '',
        shipping_city: shippingMethod === 'courier' ? formData.city : '',
        shipping_postal: shippingMethod === 'courier' ? formData.postal : '',
        ...point,
      });
    },
    onError: error => {
      if (['payment_method_unavailable','checkout_quote_changed','item_unavailable','personalization_changed'].includes(checkoutError(error))){refetch();if(cart)group.refetch()}
    },
    onSuccess: result => {
      queryClient.invalidateQueries({queryKey:cartQuery.queryKey});
      if(cart)writeCart(readCart().filter(x=>!rows.some(r=>r.id===x.id && r.size===x.size)));
      let sent=false;
      const proceed=result.checkout_url ? ()=>{if(!sent){sent=true;window.location.assign(result.checkout_url)}} : undefined;
      const immediate=window.dispatchEvent(new CustomEvent('dzikitarg:purchase', { cancelable:true, detail: {
        proceed,items:result.basket?.map(({item_id,price,quantity})=>({item_id,price,quantity})),
        transaction_id: result.id, item_id: result.item_id, quantity: result.quantity,
        value: result.amount, shipping: result.shipping_cost,
      } }));
      if(proceed){if(immediate)proceed();else window.setTimeout(proceed,800);return}
      setReceipt(result);
      if (isGuest) setGuestEmailSent(result.email_sent);
      queryClient.invalidateQueries({ queryKey: ['item', itemId] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      setReceiptItem(item);
    }
  });

  if (!receiptItem && session.failureReason?.status === 429) {
    return <section className="checkout-notice" role="status">
      <h1>Sprawdzamy Twoją sesję</h1>
      <p>Serwer otrzymał zbyt wiele zapytań. Za chwilę automatycznie ponowimy sprawdzenie.</p>
    </section>;
  }

  if (!receiptItem && (session.isPending || session.isFetching || (itemId && loadingItem))) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const returnHref = item ? productPath(item) : '/';
  function handleReturn(event) {
    if (canReturnToProduct && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      navigate(-1);
    }
  }

  if (!receiptItem && session.isError) {
    return <section className="checkout-notice" role="status">
      <h1>Nie udało się potwierdzić sesji.</h1>
      <p>Sprawdź połączenie i spróbuj ponownie.</p>
      <Button onClick={() => session.refetch()}>Sprawdź ponownie</Button>
      <Link to={returnHref} onClick={handleReturn}>Wróć do {item || canReturnToProduct ? 'oferty' : 'strony głównej'}</Link>
    </section>;
  }

  if (!item || (!receiptItem && (item.status !== 'available' || item.quantity === 0 || item.type === 'auction'))) {
    return <section className="checkout-notice" role="status">
      <h1>{itemError ? 'Nie udało się pobrać oferty.' : 'Oferta jest niedostępna.'}</h1>
      {itemError && <Button onClick={() => refetch()}>Spróbuj ponownie</Button>}
      <Link to={returnHref} onClick={handleReturn}>{item || canReturnToProduct ? 'Wróć do oferty' : 'Wróć do strony głównej'}</Link>
    </section>;
  }

  if(cart && !receipt && group.isPending)return <p>Sprawdzamy koszyk…</p>;
  if(cart && !receipt && (!rows.length || rows[0].id!==item.id || lines.some(i=>i.missing || !compatible(item,i))))return <p role="alert">Zawartość koszyka uległa zmianie. <Link to="/koszyk">Sprawdź koszyk</Link></p>;
  const orderedQty = receipt?.quantity ?? quantity;
  const goods = receipt ? Math.round(receipt.amount * 100) : subtotal;
  const delivery = receipt?.shipping_method ?? shippingMethod;
  const chargedFee = receipt ? Math.round(receipt.shipping_cost * 100) : deliveryFee;
  const destination = receipt ? [receipt.shipping_address, [receipt.shipping_postal, receipt.shipping_city].filter(Boolean).join(' ')] : [formData.address, [formData.postal, formData.city].filter(Boolean).join(' ')];
  const locker = receipt?.paczkomat_id ?? formData.paczkomatId;
  const paidBy = receipt ? paymentMethods.find(method => method.id === receipt.payment_method)?.label ?? 'Sprzedawca prześle dane do wpłaty' : paymentLabel;
  const summary = <section className="checkout-summary">
    <h2>Podsumowanie zamówienia</h2>
    <p>{item.title}</p>
    <PersonalizationText text={receipt ? receipt.basket?.[0]?.personalization : answer(item)}/>
    {multi && (receipt?.basket||lines).slice(1).map(i=><div key={i.item_id||i.id}>
      <p>+ {i.title} {i.size} · {formatGrosz(i.price*100)}</p>
      <PersonalizationText text={receipt ? i.personalization : answer(i)}/>
    </div>)}
    <dl>
      {(receipt?.variant_size || variant?.size) && <div><dt>Rozmiar</dt><dd>{receipt?.variant_size || variant.size}</dd></div>}
      <div><dt>Wartość produktów</dt><dd>{multi?'Liczba prac · '+lines.length+' · ':orderedQty+' × '+formatGrosz(receipt ? goods / orderedQty : Math.round(unitPrice * 100))+' = '}{formatGrosz(goods)}</dd></div>
      <div><dt>Sposób dostawy</dt><dd>{shippingMethods.find(method => method.id === delivery).label}</dd></div>
      {delivery === 'courier' && destination[0] && <div><dt>Adres dostawy</dt><dd>{destination.filter(Boolean).join(', ')}</dd></div>}
      {delivery === 'paczkomat' && locker && <div><dt>Kod punktu InPost</dt><dd>{locker}<span className="block">{receipt?.pickup_point_address ?? formData.pickupPointAddress}</span></dd></div>}
      {delivery !== 'pickup' && (orderedQty > 1 || multi) && <div><dt>Liczba paczek</dt><dd>{parcelCount}</dd></div>}
      <div><dt>Koszt dostawy</dt><dd>{formatGrosz(chargedFee)}</dd></div>
      {delivery !== 'pickup' && <div><dt>Gabaryt InPost</dt><dd>{receipt?.shipping_size ?? size} · {parcelCount} × {formatGrosz(receipt ? chargedFee / parcelCount : fees[delivery])}</dd></div>}
      <div><dt>Razem do zapłaty</dt><dd><strong>{formatGrosz(receipt ? Math.round(receipt.total_amount * 100) : total)}</strong></dd></div>
      <div><dt>Metoda płatności</dt><dd>{paidBy}</dd></div>
    </dl>
  </section>;

  if (receiptItem) {
    return (
      <div className="checkout-flow checkout-receipt min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-20 h-20 rounded-full bg-[#c4a77d]/20 border-2 border-[#c4a77d] flex items-center justify-center mb-4"
        >
          <Check className="w-10 h-10 text-[#c4a77d]" />
        </motion.div>
        <h1 id="order-confirmed" tabIndex={-1} className="text-2xl font-bold text-[#f5f0e8] mb-2">Zamówienie złożone!</h1>
        <p className="text-xs text-[#8b8580] mb-2">Numer zamówienia: {receipt.id.slice(-8).toUpperCase()}</p>
        <p className="text-[#8b8580] mb-1 text-sm">Przedmiot został zamówiony.</p>
        {isGuest && <p className="text-[#8b8580] mb-3 text-sm">{guestEmailSent ? `Potwierdzenie wysłaliśmy na ${guest.email}.` : 'Zapisz numer zamówienia. Jeśli potwierdzenie nie dotrze e-mailem, skontaktuj się z obsługą.'}</p>}

        {summary}

        <section className="w-full max-w-sm p-4 text-left">
          <h2 className="font-semibold">Dane do wpłaty</h2>
          {receipt.payment_instructions
            ? <p className="whitespace-pre-line select-text">{receipt.payment_instructions}</p>
            : <p>Sprzedawca prześle dane do wpłaty {user ? 'w wiadomości na Dziki Targ' : 'na podany adres e-mail'}. Kwota zamówienia jest już ustalona.</p>}
        </section>

        {sellerInfo?.phone && sellerInfo.show_phone !== false && (
          <div className="w-full max-w-sm bg-[#2d2a26] rounded-xl p-3 mb-5 flex items-center gap-3 text-left">
            <Phone className="w-4 h-4 text-[#c4a77d] flex-shrink-0" />
            <div>
              <p className="text-[10px] text-[#6b6560]">Telefon sprzedawcy</p>
              <a href={`tel:${sellerInfo.phone}`} className="text-[#f5f0e8] text-sm font-medium">{sellerInfo.phone}</a>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 w-full max-w-sm">
          {user && <Button
            onClick={() => navigate(`/Messages?item_id=${itemId}&seller=${item?.created_by}`)}
            className="w-full bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold flex items-center gap-2"
          >
            <MessageCircle className="w-5 h-5" />
            Przejdź do wiadomości
          </Button>}
          <Button onClick={() => navigate(createPageUrl('Home'))} variant="ghost" className="w-full text-[#8b8580]">
            Wróć do strony głównej
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-flow min-h-screen pb-12">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-4">
          <Link aria-label="Wróć do oferty" to={returnHref} onClick={handleReturn} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </Link>
        <h1 className="text-lg font-bold text-[#f5f0e8]">Złóż zamówienie</h1>
        </div>
      </header>

      {multi && <div className="p-4"><Link to="/koszyk" className="underline">Edytuj koszyk</Link>
        {lines.slice(1).map(i=><p key={i.id}>{i.title} {i.size} · {formatGrosz(i.price*100)}</p>)}</div>}
      {/* Item Summary */}
      <div className="px-4 py-4">
        <div className="bg-[#2d2a26] rounded-xl p-4 flex gap-4">
          <img
            src={item.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100'}
            alt={item.title}
            className="w-20 h-20 rounded-lg object-cover"
          />
          <div className="flex-1">
            <h3 className="font-semibold text-[#f5f0e8] mb-1">{item.title}</h3>
            <p className="text-2xl font-bold text-[#c4a77d]">{(unitPrice * quantity).toLocaleString('pl-PL')} zł</p>
            <p className="text-xs text-[#8b8580]">{quantity} × {unitPrice.toLocaleString('pl-PL')} zł</p>
            
          </div>
        </div>
      </div>

      <form className="px-4 space-y-4" onSubmit={event => { event.preventDefault(); if (!needsSize && !invalidAnswer && !sendRequest.isPending) sendRequest.mutate(); }}>
        {variants.length > 0 && <SizePicker variants={variants} value={variant?.size || ''} onChange={setSizeChoice}/>}
        {needsSize && sizeChoice && <p role="alert">Wybrany rozmiar jest już niedostępny. <Link to={returnHref}>Wróć do oferty</Link></p>}
        {!multi && item.quantity > 1 && <div>
          <Label htmlFor="quantity" className="text-[#8b8580] text-sm">Liczba sztuk (dostępnych: {item.quantity})</Label>
          <Input id="quantity" required type="number" min="1" max={Math.min(100, item.quantity)} step="1" value={quantity || ''}
            onChange={e => setQuantity(Number(e.target.value))}
            className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]" />
        </div>}
        {personalized.map(work => <PersonalizationField key={work.id} item={work} quantity={multi ? 1 : quantity}
          value={answers[work.id] || ''} onChange={text=>setAnswers(previous=>({...previous,[work.id]:text}))}/>)}
        {isGuest && <div className="space-y-3 rounded-xl border border-[#c4a77d]/30 bg-[#2d2a26] p-4">
          <h2 className="font-semibold text-[#f5f0e8]">Kupujesz bez zakładania konta</h2>
          <p className="text-xs text-[#8b8580]">Potwierdzenie i dalsze informacje o zamówieniu otrzymasz e-mailem.</p>
          <div><Label htmlFor="guest-name" className="text-[#8b8580]">Imię i nazwisko *</Label><Input id="guest-name" required minLength={2} maxLength={160} pattern={String.raw`.*\S.*\S.*`} value={guest.name} onChange={e=>setGuest(g=>({...g,name:e.target.value}))} autoComplete="name" className="mt-1 bg-[#1a1a1a] text-[#f5f0e8]" /></div>
          <div><Label htmlFor="guest-email" className="text-[#8b8580]">Adres e-mail *</Label><Input id="guest-email" required maxLength={320} pattern={String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`} type="email" value={guest.email} onChange={e=>setGuest(g=>({...g,email:e.target.value}))} autoComplete="email" className="mt-1 bg-[#1a1a1a] text-[#f5f0e8]" /></div>
          <label className="checkout-consent"><input required type="checkbox" checked={guest.terms} onChange={e=>setGuest(g=>({...g,terms:e.target.checked}))} /><span>Akceptuję <a href="/Terms" target="_blank" rel="noopener" className="underline">regulamin</a> i przekazanie danych sprzedawcy w celu realizacji zamówienia.</span></label>
          <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" value={guest.website} onChange={e=>setGuest(g=>({...g,website:e.target.value}))} />
          <p className="text-xs text-[#8b8580]">Masz konto? <a href={`/login?returnTo=${encodeURIComponent(window.location.pathname+window.location.search)}`} className="underline">Zaloguj się</a></p>
        </div>}
        <h2 className="text-base font-semibold text-[#f5f0e8] flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#c4a77d]" />
          Wybierz sposób dostawy
        </h2>

        <div className="space-y-2">
          {deliveries.map(method => {
            const Icon = method.icon;
            return (
              <button
                key={method.id} type="button" aria-pressed={shippingMethod === method.id}
                onClick={() => setShippingMethod(method.id)}
                className={`w-full p-4 rounded-xl border-2 transition-all flex items-center gap-4 ${
                  shippingMethod === method.id
                    ? 'border-[#c4a77d] bg-[#c4a77d]/10'
                    : 'border-[#3d3a35] bg-[#2d2a26]'
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-[#3d3a35] flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#c4a77d]" />
                </div>
                <div className="text-left flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[#f5f0e8] text-sm">{method.label}</p>
                    {(
                      <span className="text-xs font-bold text-[#c4a77d]">{formatGrosz(fees[method.id] * parcelCount)}</span>
                    )}
                  </div>
                  <p className="text-xs text-[#8b8580]">{method.desc}</p>
                </div>
                {shippingMethod === method.id && (
                  <div className="w-5 h-5 rounded-full bg-[#c4a77d] flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-[#1a1a1a]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Phone always required */}
        <div>
          <Label htmlFor="phone" className="text-[#8b8580] text-sm">Telefon kontaktowy *</Label>
          <Input id="phone" required pattern={String.raw`.*(?:[0-9].*){6,}`} minLength={6} maxLength={50} autoComplete="tel"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData(f => ({ ...f, phone: e.target.value }))}
            placeholder="+48 123 456 789"
            className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
          />
        </div>

        {shippingMethod === 'paczkomat' && (
          <div>
            <Label htmlFor="locker" className="text-[#8b8580] text-sm mb-2 block">Punkt odbioru InPost *</Label>
            <PaczkomatPicker id="locker"
              value={formData.paczkomatId} address={formData.pickupPointAddress}
              onChange={setPickupPoint}
            />
          </div>
        )}

        {shippingMethod === 'courier' && <DeliveryAddressFields checkout data={formData} update={setFormData}/>}

        {/* Payment method */}
        <h2 className="text-base font-semibold text-[#f5f0e8] flex items-center gap-2 pt-2">
          <CreditCard className="w-5 h-5 text-[#c4a77d]" />
          Metoda płatności
        </h2>
        <div className="space-y-2">
          {!selectedMethod && <p className="text-sm">Możesz zamówić teraz. Sprzedawca poda numer do wpłaty osobno – łączna kwota jest już ustalona.</p>}
          {availableMethods.map(method => {
            const Icon = method.icon;
            return (
              <button
                key={method.id} type="button" aria-pressed={paymentMethod === method.id}
                onClick={() => setPreferredMethod(method.id)}
                className={`w-full p-4 rounded-xl border-2 transition-all flex items-center gap-4 ${
                  paymentMethod === method.id
                    ? 'border-[#c4a77d] bg-[#c4a77d]/10'
                    : 'border-[#3d3a35] bg-[#2d2a26]'
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-[#3d3a35] flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#c4a77d]" />
                </div>
                <div className="text-left flex-1">
                  <p className="font-semibold text-[#f5f0e8] text-sm">{method.label}</p>
                  <p className="text-xs text-[#8b8580]">{method.desc}</p>
                </div>
                {paymentMethod === method.id && (
                  <div className="w-5 h-5 rounded-full bg-[#c4a77d] flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-[#1a1a1a]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {summary}
        <div className="bg-[#2d2a26] rounded-xl p-3">
          <p className="text-xs text-[#8b8580]">
            {paymentMethod === 'stripe' ? 'Po złożeniu zamówienia zapłacisz w Stripe.' : selectedMethod ? 'Dane do przelewu zobaczysz od razu po zamówieniu.' : 'Dane do wpłaty prześle sprzedawca.'}
          </p>
        </div>

        <Button
          type="submit"
          disabled={sendRequest.isPending || needsSize || invalidAnswer}
          className="w-full h-12 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold mt-2"
        >
          {sendRequest.isPending ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <><span>Zamawiam z obowiązkiem zapłaty</span>{' · '}{formatGrosz(total)}</>
          )}
        </Button>
        {sendRequest.isError && <p role="alert" className="text-sm text-[#c23a3a]">{checkoutError(sendRequest.error) === 'personalization_changed' ? 'Sprawdź wymagania personalizacji i uzupełnij treść dla każdej pracy.' : checkoutError(sendRequest.error) === 'checkout_quote_changed' ? 'Cena lub dostawa uległa zmianie. Sprawdź aktualną kwotę i zamów ponownie.' : checkoutError(sendRequest.error) === 'payment_method_unavailable' ? 'Sprzedawca zmienił dostępne metody płatności. Sprawdź wybór i złóż zamówienie ponownie.' : checkoutError(sendRequest.error) === 'item_unavailable' ? 'Wybrana liczba sztuk nie jest już dostępna. Odśwież stronę.' : 'Nie udało się złożyć zamówienia. Sprawdź dane i spróbuj ponownie.'}</p>}
      </form>
    </div>
  );
}
