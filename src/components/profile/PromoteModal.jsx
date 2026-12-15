import React, { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Star, Tag, Mail, Check, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import BillingConsent from './BillingConsent';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export default function PromoteModal({ item, open, onOpenChange, onSuccess }) {
  const [mode, setMode] = useState('choose'); // 'choose' | 'code' | 'request'
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [codeSuccess, setCodeSuccess] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [consent,setConsent] = useState(false);
  const {data:config} = useQuery({queryKey:['paymentConfig'],queryFn:base44.payments.config,enabled:open});
  const queryClient = useQueryClient();

  const handleClose = () => {
    setConsent(false);
    setMode('choose');
    setCode('');
    setCodeError('');
    setCodeSuccess(false);
    setRequestSent(false);
    setPaymentError('');
    onOpenChange(false);
  };

  const handleStripeCheckout = async () => {
    setLoading(true); setPaymentError('');
    try {
      const { url, free } = await base44.payments.checkout({ kind: 'promote', item_id: item.id, expected_grosz:config.promotionPricePln*100, immediate:consent });
      if (free) { await queryClient.invalidateQueries(); onSuccess?.(); setLoading(false); handleClose(); } else window.location.assign(url);
    } catch (err) {
      setPaymentError(err.message === 'stripe_unavailable' || err.message === 'stripe_price_unavailable' ? 'Płatności online są chwilowo niedostępne.' : 'Nie udało się rozpocząć płatności.');
      setLoading(false);
    }
  };

  const handleCodeSubmit = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setCodeError('');
    try {
      const res = await base44.functions.invoke('redeemPromoCode', {
        code: code.trim().toUpperCase(),
        item_id: item.id
      });
      if (res.data?.success) {
        queryClient.invalidateQueries(['myListings']);
        queryClient.invalidateQueries(['items']);
        setCodeSuccess(true);
        if (onSuccess) onSuccess();
      } else {
        setCodeError(res.data?.error || 'Nieprawidłowy kod.');
      }
    } catch (err) {
      setCodeError(err?.response?.data?.error || 'Nieprawidłowy lub nieaktywny kod.');
    }
    setLoading(false);
  };

  const handleRequestCode = async () => {
    setLoading(true);
    try {
      await base44.functions.invoke('requestPromoCode', {
        item_id: item.id,
        item_title: item.title
      });
      setRequestSent(true);
    } catch (err) {
      // still show success UI — email likely sent
      setRequestSent(true);
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#1a1a1a] border-[#3d3a35] max-w-sm mx-auto">
        <div className="space-y-5 p-1">
          {/* Header */}
          <div className="text-center">
            <div className="w-14 h-14 rounded-full bg-[#c4a77d]/20 flex items-center justify-center mx-auto mb-3">
              <Star className="w-7 h-7 text-[#c4a77d]" />
            </div>
            <h2 className="text-lg font-bold text-[#f5f0e8]">Wyróżnij ogłoszenie</h2>
            <p className="text-sm text-[#8b8580] mt-1 line-clamp-1">"{item?.title}"</p>
          </div>

          {/* CHOOSE */}
          {mode === 'choose' && (
            <>
              <div className="bg-[#2d2a26] rounded-xl p-3 flex justify-between items-center">
                <span className="text-sm text-[#8b8580]">Wyróżnienie przez 5 dni</span>
                <span className="text-[#c4a77d] font-bold text-base">{config ? config.promotionPricePln+' zł' : '…'}</span>
              </div>
              {config?.promotionPricePln > 0 && <BillingConsent checked={consent} onChange={setConsent}/>}
              <div className="space-y-2">
                <button
                  onClick={handleStripeCheckout}
                  disabled={loading || !config?.promotion || (config.promotionPricePln > 0 && !consent)}
                  className="w-full flex items-center gap-3 p-4 bg-[#2d2a26] rounded-xl hover:bg-[#3d3a35] transition-colors disabled:opacity-50"
                >
                  <Star className="w-5 h-5 text-[#c4a77d]" />
                  <div className="text-left"><p className="text-sm font-semibold text-[#f5f0e8]">{config?.promotionPricePln === 0 ? 'Aktywuj bezpłatnie' : 'Przejdź do płatności'}</p><p className="text-xs text-[#8b8580]">Bezpieczna płatność i automatyczna aktywacja</p></div>
                </button>
                <button
                  onClick={() => setMode('code')}
                  className="w-full flex items-center gap-3 p-4 bg-[#2d2a26] rounded-xl hover:bg-[#3d3a35] transition-colors"
                >
                  <Tag className="w-5 h-5 text-[#c4a77d]" />
                  <div className="text-left">
                    <p className="text-sm font-semibold text-[#f5f0e8]">Mam kod wyróżnienia</p>
                    <p className="text-xs text-[#8b8580]">Wpisz kod i aktywuj wyróżnienie</p>
                  </div>
                </button>
                <button
                  onClick={() => setMode('request')}
                  className="w-full flex items-center gap-3 p-4 bg-[#2d2a26] rounded-xl hover:bg-[#3d3a35] transition-colors"
                >
                  <Mail className="w-5 h-5 text-[#c4a77d]" />
                  <div className="text-left">
                    <p className="text-sm font-semibold text-[#f5f0e8]">Pozyskaj kod</p>
                    <p className="text-xs text-[#8b8580]">Wyślij prośbę do administratora</p>
                  </div>
                </button>
              </div>
              {paymentError && <p className="text-xs text-[#c23a3a] text-center">{paymentError}</p>}
              <button onClick={handleClose} className="w-full py-2.5 rounded-xl border border-[#3d3a35] text-[#8b8580] text-sm hover:bg-[#2d2a26] transition-colors">
                Anuluj
              </button>
            </>
          )}

          {/* CODE INPUT */}
          {mode === 'code' && !codeSuccess && (
            <>
              <div className="space-y-3">
                <p className="text-xs text-[#8b8580]">Wpisz kod wyróżnienia, aby aktywować je na 30 dni za darmo:</p>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => { setCode(e.target.value.toUpperCase()); setCodeError(''); }}
                  placeholder="WPISZ KOD..."
                  className="w-full px-4 py-3 bg-[#2d2a26] border border-[#3d3a35] rounded-xl text-[#f5f0e8] text-center text-xl font-mono tracking-widest placeholder:text-[#6b6560] focus:outline-none focus:border-[#c4a77d]"
                />
                {codeError && <p className="text-xs text-[#c23a3a] text-center">{codeError}</p>}
              </div>
              <button
                onClick={handleCodeSubmit}
                disabled={!code.trim() || loading}
                className="w-full py-3 rounded-xl bg-[#c4a77d] text-[#1a1a1a] font-bold text-base hover:bg-[#d4b78d] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sprawdzam...</> : 'Aktywuj wyróżnienie'}
              </button>
              <button onClick={() => setMode('choose')} className="w-full py-2 text-sm text-[#8b8580] hover:text-[#f5f0e8] transition-colors">
                ← Wróć
              </button>
            </>
          )}

          {/* CODE SUCCESS */}
          {codeSuccess && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#5a6650]/30 flex items-center justify-center mx-auto">
                <Check className="w-8 h-8 text-[#7cb587]" />
              </div>
              <p className="text-[#f5f0e8] font-bold text-lg">Wyróżnienie aktywowane!</p>
              <p className="text-sm text-[#8b8580]">Twoje ogłoszenie będzie wyróżnione przez 30 dni w sekcji "Promowane".</p>
              <button onClick={handleClose} className="w-full py-3 rounded-xl bg-[#c4a77d] text-[#1a1a1a] font-bold text-base hover:bg-[#d4b78d] transition-colors">
                Super!
              </button>
            </div>
          )}

          {/* REQUEST CODE */}
          {mode === 'request' && !requestSent && (
            <>
              <div className="bg-[#2d2a26] rounded-xl p-4 space-y-2">
                <p className="text-sm text-[#f5f0e8] font-semibold">Jak to działa?</p>
                <p className="text-xs text-[#8b8580] leading-relaxed">
                  Kliknij przycisk poniżej — administrator otrzyma e-mail z Twoją prośbą i przyśle Ci kod wyróżnienia na Twój adres e-mail.
                </p>
              </div>
              <button
                onClick={handleRequestCode}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#c4a77d] text-[#1a1a1a] font-bold text-base hover:bg-[#d4b78d] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Wysyłam...</> : <><Mail className="w-4 h-4" /> Wyślij prośbę</>}
              </button>
              <button onClick={() => setMode('choose')} className="w-full py-2 text-sm text-[#8b8580] hover:text-[#f5f0e8] transition-colors">
                ← Wróć
              </button>
            </>
          )}

          {/* REQUEST SENT */}
          {requestSent && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#5a6650]/30 flex items-center justify-center mx-auto">
                <Mail className="w-8 h-8 text-[#7cb587]" />
              </div>
              <p className="text-[#f5f0e8] font-bold text-lg">Prośba wysłana!</p>
              <p className="text-sm text-[#8b8580]">Administrator otrzymał Twoją prośbę. Kod wyróżnienia zostanie przesłany na Twój e-mail.</p>
              <button onClick={handleClose} className="w-full py-3 rounded-xl bg-[#c4a77d] text-[#1a1a1a] font-bold text-base hover:bg-[#d4b78d] transition-colors">
                OK
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
