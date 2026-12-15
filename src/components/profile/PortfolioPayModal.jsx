import React, { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Palette, Loader2 } from 'lucide-react';
import BillingConsent from './BillingConsent';
import { base44 } from '@/api/base44Client';

export default function PortfolioPayModal({ open, onOpenChange, onSuccess }) {
  const [consent,setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setLoading(true); setError('');
    try {
      const { url } = await base44.payments.checkout({ kind: 'portfolio', expected_grosz:2900, immediate:consent });
      window.location.assign(url);
    } catch (err) {
      setError(err.message === 'stripe_unavailable' || err.message === 'stripe_price_unavailable' ? 'Płatności online są chwilowo niedostępne.' : 'Nie udało się rozpocząć płatności.');
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError('');
    setConsent(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#1a1a1a] border-[#3d3a35] max-w-sm mx-auto">
        <div className="space-y-5 p-1">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-[#c4a77d]/20 flex items-center justify-center mx-auto mb-3">
                <Palette className="w-7 h-7 text-[#c4a77d]" />
              </div>
              <h2 className="text-lg font-bold text-[#f5f0e8]">Portfolio Artysty</h2>
              <p className="text-sm text-[#8b8580] mt-1">Aktywuj swoje portfolio i zaprezentuj twórczość</p>
            </div>

            <div className="bg-[#2d2a26] rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-sm font-bold">
                <span className="text-[#f5f0e8]">Do zapłaty</span>
                <span className="text-[#c4a77d] text-base">29 zł jednorazowo</span>
              </div>
            </div>

            <p className="text-xs text-[#8b8580] text-center">
              Portfolio zostanie aktywowane automatycznie po potwierdzeniu płatności przez Stripe.
            </p>
            <BillingConsent checked={consent} onChange={setConsent}/>
            {error && <p className="text-xs text-[#c23a3a] text-center">{error}</p>}

            <button
              onClick={handleConfirm}
              disabled={loading || !consent}
              className="w-full py-3 rounded-xl bg-[#c4a77d] text-[#1a1a1a] font-bold text-base hover:bg-[#d4b78d] transition-colors disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />} Przejdź do bezpiecznej płatności
            </button>
          </div>
      </DialogContent>
    </Dialog>
  );
}
