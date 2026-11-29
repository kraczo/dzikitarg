import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useNoIndex } from '@/lib/useSeoMeta';
import { productPath } from '@/lib/productPath';
import { createPageUrl } from '../utils';
import { ArrowLeft, MapPin, Check, Package, Truck, User, Phone, MessageCircle, Smartphone, CreditCard } from 'lucide-react';
import PaczkomatPicker from '@/components/create/PaczkomatPicker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';

const shippingMethods = [
  { id: 'paczkomat', label: 'Paczkomat', icon: Package, desc: 'Odbiór 24/7 z paczkomatu', note: 'Sprzedawca poda koszt przy akceptacji zamówienia' },
  { id: 'courier', label: 'Kurier', icon: Truck, desc: 'Dostawa na adres domowy', note: 'Sprzedawca poda koszt przy akceptacji zamówienia' },
  { id: 'pickup', label: 'Odbiór osobisty', icon: User, desc: 'Po uzgodnieniu ze sprzedawcą', price: 'Bezpłatnie' },
];

const paymentMethods = [
  { id: 'blik', label: 'BLIK na telefon', icon: Smartphone, desc: 'Dane do płatności otrzymasz od sprzedawcy' },
  { id: 'transfer', label: 'Przelew bankowy', icon: CreditCard, desc: 'Dane do przelewu otrzymasz od sprzedawcy' },
];

export default function Checkout() {
  const itemId = new URLSearchParams(window.location.search).get('id');
  return <OrderForm key={itemId} itemId={itemId}/>;
}

function OrderForm({ itemId }) {
  useNoIndex();
  const navigate = useNavigate();
  const {state} = useLocation();
  const fromProduct = state?.fromProduct;
  const canReturnToProduct = fromProduct?.id === itemId && Number.isInteger(fromProduct?.index)
    && window.history.state?.idx === fromProduct.index + 1;
  const queryClient = useQueryClient();

  const [shippingMethod, setShippingMethod] = useState('paczkomat');
  const [preferredMethod, setPreferredMethod] = useState('');
  const [receiptItem, setReceiptItem] = useState(null);
  useEffect(() => {
    if (receiptItem) {
      document.getElementById('order-confirmed')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [receiptItem]);
  const [guestEmailSent, setGuestEmailSent] = useState(true);
  const [orderId, setOrderId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [guest, setGuest] = useState({ name: '', email: '', terms: false, website: '' });

  const [formData, setFormData] = useState({
    phone: '',
    address: '',
    city: '',
    postal: '',
    paczkomatId: '',
  });

  const { data: listing, isLoading: loadingItem, isError: itemError, refetch } = useQuery({
    queryKey: ['item', itemId],
    queryFn: () => base44.entities.Item.filter({ id: itemId }).then(res => res[0] ?? null),
    enabled: !!itemId
  });

  const item = receiptItem || listing;
  const availableMethods = paymentMethods.filter(method => item?.available_payment_methods?.includes(method.id));
  const selectedMethod = availableMethods.find(method => method.id === preferredMethod) ?? availableMethods[0];
  const paymentMethod = selectedMethod?.id;

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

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
      if (!user) return base44.orders.guest({
        item_id: itemId, buyer_name: guest.name.trim(), buyer_email: guest.email.trim(),
        buyer_phone: formData.phone.trim(), quantity, payment_method: paymentMethod,
        shipping_method: shippingMethod, shipping_address: shippingMethod === 'courier' ? formData.address.trim() : '',
        shipping_city: shippingMethod === 'courier' ? formData.city.trim() : '',
        shipping_postal: shippingMethod === 'courier' ? formData.postal.trim() : '',
        paczkomat_id: shippingMethod === 'paczkomat' ? formData.paczkomatId.trim() : '', terms_accepted: guest.terms, website: guest.website,
      });
      const selectedShippingLabel = shippingMethods.find(s => s.id === shippingMethod)?.label || shippingMethod;
      const selectedPaymentLabel = paymentMethods.find(p => p.id === paymentMethod)?.label || paymentMethod;

      let shippingDetails = `Metoda wysyłki: ${selectedShippingLabel}\n`;
      if (shippingMethod === 'paczkomat') shippingDetails += `Numer paczkomatu: ${formData.paczkomatId}\n`;
      if (shippingMethod === 'courier') {
        shippingDetails += `Adres: ${formData.address}, ${formData.postal} ${formData.city}\n`;
      }
      if (formData.phone) shippingDetails += `Telefon: ${formData.phone}\n`;
      shippingDetails += `Metoda płatności: ${selectedPaymentLabel}`;

      const order = await base44.entities.Order.create({
        item_id: itemId,
        buyer_email: user.email,
        buyer_name: user.shipping_name || user.full_name,
        buyer_phone: formData.phone,
        quantity,
        payment_method: paymentMethod,
        payment_status: 'pending',
        status: 'pending',
        shipping_method: shippingMethod,
        shipping_address: shippingMethod === 'courier' ? formData.address : '',
        shipping_city: shippingMethod === 'courier' ? formData.city : '',
        shipping_postal: shippingMethod === 'courier' ? formData.postal : '',
        paczkomat_id: shippingMethod === 'paczkomat' ? formData.paczkomatId : '',
      });
      await base44.entities.Message.create({
        item_id: itemId, sender_email: user.email, sender_name: user.full_name,
        receiver_email: item.created_by,
        message: `Zamówienie ${order.id.slice(-8).toUpperCase()}: ${quantity} × "${item.title}".\n\n${shippingDetails}`,
        type: 'message'
      }).catch(() => {});
      return order;
    },
    onError: error => {
      if (error.message === 'payment_method_unavailable') refetch();
    },
    onSuccess: result => {
      setOrderId(result.id);
      if (!user) setGuestEmailSent(result.email_sent);
      queryClient.invalidateQueries({ queryKey: ['item', itemId] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      setReceiptItem(item);
    }
  });

  if (userLoading || (itemId && loadingItem && !receiptItem)) {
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

  if (!item || (!receiptItem && (item.status !== 'available' || item.quantity === 0 || item.type === 'auction'))) {
    return <section className="checkout-notice" role="status">
      <h1>{itemError ? 'Nie udało się pobrać oferty.' : 'Oferta jest niedostępna.'}</h1>
      {itemError && <Button onClick={() => refetch()}>Spróbuj ponownie</Button>}
      <Link to={returnHref} onClick={handleReturn}>{item || canReturnToProduct ? 'Wróć do oferty' : 'Wróć do strony głównej'}</Link>
    </section>;
  }

  if (!selectedMethod) return <section className="checkout-notice" role="status">
    <h1>Sprzedawca nie udostępnił jeszcze metody płatności.</h1>
    <Link to={returnHref} onClick={handleReturn}>Wróć do oferty</Link>
  </section>;

  const subtotal = (Number(item.price) * quantity).toLocaleString('pl-PL') + ' zł';
  const summary = <section className="checkout-summary">
    <h2>Podsumowanie zamówienia</h2>
    <p>{item.title}</p>
    <dl>
      <div><dt>Wartość produktów</dt><dd>{quantity} × {Number(item.price).toLocaleString('pl-PL')} zł = {subtotal}</dd></div>
      <div><dt>Sposób dostawy</dt><dd>{shippingMethods.find(method => method.id === shippingMethod).label}</dd></div>
      {shippingMethod === 'courier' && formData.address && <div><dt>Adres dostawy</dt><dd>{[formData.address, [formData.postal, formData.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</dd></div>}
      {shippingMethod === 'paczkomat' && formData.paczkomatId && <div><dt>Numer paczkomatu</dt><dd>{formData.paczkomatId}</dd></div>}
      <div><dt>Koszt dostawy</dt><dd>{shippingMethod === 'pickup' ? 'Bezpłatnie' : 'Sprzedawca poda przy akceptacji'}</dd></div>
      <div><dt>Metoda płatności</dt><dd>{selectedMethod.label}</dd></div>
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
        <p className="text-xs text-[#8b8580] mb-2">Numer zamówienia: {orderId.slice(-8).toUpperCase()}</p>
        <p className="text-[#8b8580] mb-1 text-sm">Twoje zamówienie oczekuje na zatwierdzenie przez sprzedawcę.</p>
        {!user && <p className="text-[#8b8580] mb-3 text-sm">{guestEmailSent ? `Potwierdzenie wysłaliśmy na ${guest.email}.` : 'Nie udało się wysłać potwierdzenia e-mail. Zapisz numer zamówienia i skontaktuj się z obsługą.'}</p>}

        {summary}

        {/* Status info */}
        <div className="w-full max-w-sm bg-[#2d2a26] rounded-2xl p-5 mb-5 text-left space-y-4 border border-[#c4a77d]/20">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#c4a77d]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[#c4a77d] text-xs font-bold">1</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#f5f0e8]">Czeka na zatwierdzenie</p>
              <p className="text-xs text-[#8b8580]">Sprzedawca musi potwierdzić dostępność przedmiotu i zaakceptować Twoje zgłoszenie.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#3d3a35] flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[#8b8580] text-xs font-bold">2</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#f5f0e8]">Ustalenie płatności</p>
              <p className="text-xs text-[#8b8580]">Po akceptacji otrzymasz kwotę z dostawą i dane do płatności {user ? 'w wiadomościach' : 'e-mailem'}.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#3d3a35] flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[#8b8580] text-xs font-bold">3</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#f5f0e8]">{shippingMethod === 'pickup' ? 'Odbiór osobisty' : 'Wysyłka'}</p>
              <p className="text-xs text-[#8b8580]">{shippingMethod === 'pickup' ? 'Termin odbioru uzgodnisz ze sprzedawcą.' : 'Po zaksięgowaniu płatności sprzedawca wyśle przedmiot.'}</p>
            </div>
          </div>
        </div>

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
            <p className="text-2xl font-bold text-[#c4a77d]">{(Number(item.price) * quantity).toLocaleString('pl-PL')} zł</p>
            <p className="text-xs text-[#8b8580]">{quantity} × {Number(item.price).toLocaleString('pl-PL')} zł</p>
            
          </div>
        </div>
      </div>

      <form className="px-4 space-y-4" onSubmit={event => { event.preventDefault(); if (!sendRequest.isPending) sendRequest.mutate(); }}>
        {item.quantity > 1 && <div>
          <Label htmlFor="quantity" className="text-[#8b8580] text-sm">Liczba sztuk (dostępnych: {item.quantity})</Label>
          <Input id="quantity" required type="number" min="1" max={Math.min(100, item.quantity)} step="1" value={quantity || ''}
            onChange={e => setQuantity(Number(e.target.value))}
            className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]" />
        </div>}
        {!user && <div className="space-y-3 rounded-xl border border-[#c4a77d]/30 bg-[#2d2a26] p-4">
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
          {shippingMethods.map(method => {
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
                    {method.price && (
                      <span className="text-xs font-bold text-[#c4a77d]">{method.price}</span>
                    )}
                  </div>
                  <p className="text-xs text-[#8b8580]">{method.desc}</p>
                  {method.note && shippingMethod === method.id && (
                    <p className="text-xs text-[#c4a77d]/70 mt-1 italic">{method.note}</p>
                  )}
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
            <Label htmlFor="locker" className="text-[#8b8580] text-sm mb-2 block">Numer paczkomatu *</Label>
            <PaczkomatPicker id="locker"
              value={formData.paczkomatId}
              onChange={(val) => setFormData(f => ({ ...f, paczkomatId: val }))}
              userCity={user?.city}
            />
          </div>
        )}

        {shippingMethod === 'courier' && (
          <>
            <div>
              <Label htmlFor="address" className="text-[#8b8580] text-sm">Ulica i numer *</Label>
              <Input id="address" required pattern={String.raw`.*\S.*`} autoComplete="street-address" maxLength={300}
                value={formData.address}
                onChange={(e) => setFormData(f => ({ ...f, address: e.target.value }))}
                placeholder="ul. Przykładowa 123/4"
                className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="city" className="text-[#8b8580] text-sm">Miasto *</Label>
                <Input id="city" required pattern={String.raw`.*\S.*`} autoComplete="address-level2" maxLength={120}
                  value={formData.city}
                  onChange={(e) => setFormData(f => ({ ...f, city: e.target.value }))}
                  placeholder="Warszawa"
                  className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
                />
              </div>
              <div>
                <Label htmlFor="postal" className="text-[#8b8580] text-sm">Kod pocztowy *</Label>
                <Input id="postal" required pattern={String.raw`.*\S.*`} autoComplete="postal-code" maxLength={30}
                  value={formData.postal}
                  onChange={(e) => setFormData(f => ({ ...f, postal: e.target.value }))}
                  placeholder="00-000"
                  className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
                />
              </div>
            </div>
          </>
        )}

        {/* Payment method */}
        <h2 className="text-base font-semibold text-[#f5f0e8] flex items-center gap-2 pt-2">
          <CreditCard className="w-5 h-5 text-[#c4a77d]" />
          Metoda płatności
        </h2>
        <div className="space-y-2">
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
            Po akceptacji zamówienia dostaniesz pełną kwotę i dane do płatności {user ? 'w wiadomościach' : 'e-mailem'}.
          </p>
        </div>

        <Button
          type="submit"
          disabled={sendRequest.isPending}
          className="w-full h-12 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold mt-2"
        >
          {sendRequest.isPending ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            'Złóż zamówienie'
          )}
        </Button>
        {sendRequest.isError && <p role="alert" className="text-sm text-[#c23a3a]">{sendRequest.error?.message === 'payment_method_unavailable' ? 'Sprzedawca zmienił dostępne metody płatności. Sprawdź wybór i złóż zamówienie ponownie.' : sendRequest.error?.message === 'item_unavailable' ? 'Wybrana liczba sztuk nie jest już dostępna. Odśwież stronę.' : 'Nie udało się złożyć zamówienia. Sprawdź dane i spróbuj ponownie.'}</p>}
      </form>
    </div>
  );
}
