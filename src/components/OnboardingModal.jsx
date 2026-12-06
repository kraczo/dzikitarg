import BrandLogo from '@/components/BrandLogo';
import { prototypeSite } from '@/lib/productPath';
import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { User, MapPin, Phone, Loader2 } from 'lucide-react';

import { StreetAddressFields } from './DeliveryAddressFields';
import AddressSuggestionInput from './AddressSuggestionInput';
import { provinces } from '@/lib/addressSuggestions';

export default function OnboardingModal({ onComplete }) {
  const [saving, setSaving] = useState(false);
  const [localityId, setLocalityId] = useState('');
  const [errors, setErrors] = useState({});
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    full_name: '',
    city: '',
    province: '',
    address: '',
    postal_code: '',
    phone: '',
    terms: false,
    rodo: false,
  });

  const validate = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = 'Podaj imię i nazwisko';
    if (!form.city.trim()) e.city = 'Podaj miejscowość';
    if (!form.province) e.province = 'Wybierz województwo';
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 9) e.phone = 'Podaj poprawny numer telefonu';
    if (!form.terms) e.terms = 'Wymagana zgoda na regulamin';
    if (!form.rodo) e.rodo = 'Wymagana zgoda RODO';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    await base44.auth.updateMe({
      full_name: form.full_name.trim(),
      city: form.city.trim(),
      province: form.province,
      ...(form.address.trim() && {address:form.address.trim()}),
      ...(form.postal_code.trim() && {postal_code:form.postal_code.trim()}),
      phone: form.phone.trim(),
      terms_accepted: true,
      onboarding_done: true,
    });
    queryClient.invalidateQueries(['currentUser']);
    setSaving(false);
    onComplete();
  };

  const set = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => ({ ...e, [field]: undefined }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1a1a] flex flex-col overflow-y-auto">
      <div className="flex-1 flex flex-col items-center justify-start px-5 py-8 max-w-sm mx-auto w-full">

        <div className="mb-6 text-center">
          <BrandLogo className={prototypeSite ? 'onboard-brand-logo' : 'onboard-brand-logo legacy-brand-logo'} />
          <h1 className="text-2xl font-bold text-[#f5f0e8]">Witaj na dzikitarg.pl!</h1>
          <p className="text-[#8b8580] text-sm mt-1">Uzupełnij profil, aby zacząć</p>
        </div>

        <div className="w-full space-y-4">
          <div>
            <label className="text-xs text-[#c4a77d] font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Imię i nazwisko *
            </label>
            <input
              value={form.full_name}
              onChange={e => set('full_name', e.target.value)}
              placeholder="Jan Kowalski"
              className={`w-full h-12 px-4 bg-[#2d2a26] rounded-xl text-[#f5f0e8] placeholder:text-[#6b6560] text-sm border focus:outline-none focus:border-[#c4a77d] transition-colors ${errors.full_name ? 'border-[#c23a3a]' : 'border-[#3d3a35]'}`}
            />
            {errors.full_name && <p className="text-[#c23a3a] text-xs mt-1">{errors.full_name}</p>}
          </div>

          <div>
            <label htmlFor="onboard-city" className="text-xs text-[#c4a77d] font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Miejscowość *
            </label>
            <AddressSuggestionInput id="onboard-city" autoComplete="address-level2" maxLength={120}
              onPick={({city, province, id}) => {
                setLocalityId(id);
                setForm(f => ({...f, city, province}));
                setErrors(e => ({...e, city:undefined, province:undefined}));
              }}
              value={form.city}
              onChange={e => { setLocalityId(''); set('city', e.target.value); set('province', ''); }}
              placeholder="np. Warszawa"
              className={`w-full h-12 px-4 bg-[#2d2a26] rounded-xl text-[#f5f0e8] placeholder:text-[#6b6560] text-sm border focus:outline-none focus:border-[#c4a77d] transition-colors ${errors.city ? 'border-[#c23a3a]' : 'border-[#3d3a35]'}`}
            />
            {errors.city && <p className="text-[#c23a3a] text-xs mt-1">{errors.city}</p>}
          </div>

          <div>
            <label htmlFor="onboard-province" className="text-xs text-[#c4a77d] font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Województwo *
            </label>
            <select id="onboard-province" autoComplete="address-level1"
              value={form.province}
              onChange={e => { setLocalityId(''); set('province', e.target.value); }}
              className={`w-full h-12 px-4 bg-[#2d2a26] rounded-xl text-sm border focus:outline-none focus:border-[#c4a77d] transition-colors appearance-none ${form.province ? 'text-[#f5f0e8]' : 'text-[#6b6560]'} ${errors.province ? 'border-[#c23a3a]' : 'border-[#3d3a35]'}`}
            >
              <option value="">Wybierz województwo</option>
              {provinces.map(p => (
                <option key={p} value={p} className="bg-[#2d2a26] text-[#f5f0e8]">{p}</option>
              ))}
            </select>
            {errors.province && <p className="text-[#c23a3a] text-xs mt-1">{errors.province}</p>}
          </div>

          <div>
            <label className="text-xs text-[#c4a77d] font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Numer telefonu *
            </label>
            <input
              type="tel" autoComplete="tel"
              value={form.phone}
              onChange={e => set('phone', e.target.value)}
              placeholder="+48 123 456 789"
              className={`w-full h-12 px-4 bg-[#2d2a26] rounded-xl text-[#f5f0e8] placeholder:text-[#6b6560] text-sm border focus:outline-none focus:border-[#c4a77d] transition-colors ${errors.phone ? 'border-[#c23a3a]' : 'border-[#3d3a35]'}`}
            />
            {errors.phone && <p className="text-[#c23a3a] text-xs mt-1">{errors.phone}</p>}
          </div>

          <details className="text-[#f5f0e8]">
            <summary className="cursor-pointer text-sm font-semibold">Adres dostawy (opcjonalnie)</summary>
            <div className="mt-3 space-y-3">
              <StreetAddressFields data={form} localityId={localityId}
                change={fields => setForm(f => ({...f, ...fields}))}/>
            </div>
          </details>

          <div className="space-y-3 pt-1">
            <label className="flex items-start gap-3 cursor-pointer">
              <div
                onClick={() => set('terms', !form.terms)}
                className={`w-5 h-5 rounded flex-shrink-0 mt-0.5 border-2 flex items-center justify-center transition-all ${form.terms ? 'bg-[#c4a77d] border-[#c4a77d]' : errors.terms ? 'border-[#c23a3a]' : 'border-[#3d3a35]'}`}
              >
                {form.terms && <span className="text-[#1a1a1a] text-xs font-bold">✓</span>}
              </div>
              <span className="text-xs text-[#8b8580] leading-relaxed">
                Zapoznałem się z{' '}
                <Link to="/Terms" target="_blank" className="text-[#c4a77d] underline">Regulaminem</Link>
                {' '}i akceptuję jego postanowienia. *
              </span>
            </label>
            {errors.terms && <p className="text-[#c23a3a] text-xs -mt-1 ml-8">{errors.terms}</p>}

            <label className="flex items-start gap-3 cursor-pointer">
              <div
                onClick={() => set('rodo', !form.rodo)}
                className={`w-5 h-5 rounded flex-shrink-0 mt-0.5 border-2 flex items-center justify-center transition-all ${form.rodo ? 'bg-[#c4a77d] border-[#c4a77d]' : errors.rodo ? 'border-[#c23a3a]' : 'border-[#3d3a35]'}`}
              >
                {form.rodo && <span className="text-[#1a1a1a] text-xs font-bold">✓</span>}
              </div>
              <span className="text-xs text-[#8b8580] leading-relaxed">
                Zapoznałem się z{' '}
                <Link to="/PrivacyPolicy" target="_blank" className="text-[#c4a77d] underline">Polityką Prywatności</Link>
                . *
              </span>
            </label>
            {errors.rodo && <p className="text-[#c23a3a] text-xs -mt-1 ml-8">{errors.rodo}</p>}
          </div>

          <button
            onClick={handleSubmit}
            disabled={saving}
            className="w-full h-12 rounded-xl bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold text-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-60 transition-all"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Przejdź na dzikitarg.pl'}
          </button>
        </div>
      </div>
    </div>
  );
}
