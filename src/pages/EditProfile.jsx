import ParcelSizeField from '@/components/create/ParcelSizeField';
import { formatGrosz, effectiveSize, tariffs } from '../../server/shipping';
import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { ArrowLeft, Camera, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export default function EditProfile() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const paymentHeading = useRef(null);
  const queryClient = useQueryClient();
  const [avatarError, setAvatarError] = useState('');

  const { data: user, isLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const [formData, setFormData] = useState({
    shipping_size: null,
    full_name: '',
    phone: '',
    shipping_name: '',
    address: '',
    city: '',
    postal_code: '',
    bio: '',
    blik_number: '',
    bank_account: '',
    notifications_enabled: true,
    newsletter_enabled: false,
    show_phone: true,
    show_email: false,
  });

  useEffect(() => {
    if (user) {
      setFormData({
        shipping_size: user.shipping_size ?? null,
        full_name: user.full_name || '',
        phone: user.phone || '',
        shipping_name: user.shipping_name || user.full_name || '',
        address: user.address || '',
        city: user.city || '',
        postal_code: user.postal_code || '',
        bio: user.bio || '',
        blik_number: user.blik_number || '',
        bank_account: user.bank_account || '',
        notifications_enabled: user.notifications_enabled ?? true,
        newsletter_enabled: user.newsletter_enabled ?? false,
        show_phone: user.show_phone ?? true,
        show_email: user.show_email ?? false,
      });
    }
  }, [user]);

  useEffect(() => {
    if (hash === '#dane-do-platnosci' && !isLoading && paymentHeading.current) {
      paymentHeading.current.focus({ preventScroll: true });
      paymentHeading.current.scrollIntoView({ block: 'start' });
    }
  }, [hash, isLoading]);

  const updateProfile = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: updatedUser => {
      queryClient.setQueryData(['currentUser'], updatedUser);
      navigate(createPageUrl('Profile'));
    }
  });

  const rate = tariffs[effectiveSize(null, formData.shipping_size)];
  const handleSubmit = (e) => {
    e.preventDefault();
    updateProfile.mutate(formData);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarError('');
      try {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        await base44.auth.updateMe({ avatar_url: file_url });
        await queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      } catch {
        setAvatarError('Nie udało się dodać zdjęcia. Spróbuj ponownie.');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2 -ml-2">
              <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
            </button>
            <h1 className="text-lg font-bold text-[#f5f0e8]">Edytuj profil</h1>
          </div>
          <Button
            onClick={handleSubmit}
            disabled={updateProfile.isPending}
            size="sm"
            className="bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a]"
          >
            <Save className="w-4 h-4 mr-1" />
            Zapisz
          </Button>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="px-4 py-6 space-y-6">
        {/* Avatar */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#c4a77d] to-[#8b7355] flex items-center justify-center overflow-hidden">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[#1a1a1a] font-bold text-3xl">
                  {user?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#c4a77d] flex items-center justify-center cursor-pointer">
              <Camera className="w-4 h-4 text-[#1a1a1a]" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
          <p className="text-sm text-[#8b8580] mt-2">{user?.email}</p>
          {avatarError && <p role="alert" className="text-sm text-[#b53f2b] mt-2">{avatarError}</p>}
        </div>

        {/* Personal Info */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-[#c4a77d] uppercase tracking-wider">Dane osobowe</h2>
          
          <div>
            <Label className="text-[#f5f0e8] font-semibold">Nazwa wyświetlana *</Label>
            <p className="text-xs text-[#8b8580] mb-1">Widoczna publicznie na profilu. Może być pseudonim.</p>
            <Input
              value={formData.full_name}
              onChange={(e) => setFormData(f => ({ ...f, full_name: e.target.value }))}
              placeholder="np. Pracownia Kowalskich"
              className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
              required
            />
          </div>

          <div>
            <Label className="text-[#8b8580]">Telefon</Label>
            <Input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData(f => ({ ...f, phone: e.target.value }))}
              placeholder="+48 123 456 789"
              className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
            />
          </div>

          <div>
            <Label className="text-[#8b8580]">O mnie</Label>
            <Textarea
              value={formData.bio}
              onChange={(e) => setFormData(f => ({ ...f, bio: e.target.value }))}
              placeholder="Napisz coś o sobie..."
              rows={3}
              className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8] resize-none"
            />
          </div>
        </div>

        {/* Address */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-[#c4a77d] uppercase tracking-wider">Adres dostawy</h2>
          
          <div>
            <Label className="text-[#8b8580]">Imię i nazwisko (do przesyłek)</Label>
            <Input
              value={formData.shipping_name}
              onChange={(e) => setFormData(f => ({ ...f, shipping_name: e.target.value }))}
              placeholder="Jan Kowalski"
              className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
            />
          </div>

          <div>
            <Label className="text-[#8b8580]">Ulica i numer</Label>
            <Input
              value={formData.address}
              onChange={(e) => setFormData(f => ({ ...f, address: e.target.value }))}
              placeholder="ul. Przykładowa 123/4"
              className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-[#8b8580]">Miasto</Label>
              <Input
                value={formData.city}
                onChange={(e) => setFormData(f => ({ ...f, city: e.target.value }))}
                placeholder="Warszawa"
                className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
              />
            </div>
            <div>
              <Label className="text-[#8b8580]">Kod pocztowy</Label>
              <Input
                value={formData.postal_code}
                onChange={(e) => setFormData(f => ({ ...f, postal_code: e.target.value }))}
                placeholder="00-000"
                className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
              />
            </div>
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="font-semibold">Cennik dostawy pracowni</h2>
          <ParcelSizeField studio value={formData.shipping_size} onChange={shipping_size => setFormData(f=>({...f,shipping_size}))}/>
          <p>{rate.paczkomat !== null && 'Paczkomat ' + formatGrosz(rate.paczkomat) + ' · '}{rate.courier !== null && 'Kurier ' + formatGrosz(rate.courier) + ' · '}Odbiór osobisty 0 zł</p>
        </section>

        {/* Payment info */}
        <div className="space-y-4">
          <h2 id="dane-do-platnosci" ref={paymentHeading} tabIndex={-1} className="scroll-mt-24 text-sm font-semibold text-[#c4a77d] uppercase tracking-wider">Dane do płatności</h2>
          <p className="text-xs text-[#8b8580] -mt-2">Kupujący otrzyma zapisane dane od razu po zamówieniu. Możesz też podać je osobno do zamówienia.</p>

          <div>
            <Label htmlFor="blik-number" className="text-[#8b8580]">Numer telefonu do BLIK</Label>
            <Input
              id="blik-number" type="tel"
              value={formData.blik_number}
              onChange={(e) => setFormData(f => ({ ...f, blik_number: e.target.value }))}
              placeholder="+48 123 456 789"
              className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
            />
          </div>

          <div>
            <Label htmlFor="bank-account" className="text-[#8b8580]">Numer konta bankowego</Label>
            <Input
              id="bank-account"
              value={formData.bank_account}
              onChange={(e) => setFormData(f => ({ ...f, bank_account: e.target.value }))}
              placeholder="PL00 0000 0000 0000 0000 0000 0000"
              className="mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]"
            />
          </div>
        </div>

        {/* Visibility */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-[#c4a77d] uppercase tracking-wider">Widoczność danych</h2>
          <p className="text-xs text-[#8b8580] -mt-2">Wybierz, jakie dane kontaktowe będą widoczne dla innych użytkowników na Twoim profilu.</p>

          <div className="flex items-center justify-between p-4 bg-[#2d2a26] rounded-xl">
            <div>
              <p className="text-[#f5f0e8] font-medium">Numer telefonu</p>
              <p className="text-xs text-[#8b8580]">Widoczny na stronie ogłoszenia</p>
            </div>
            <Switch
              checked={formData.show_phone}
              onCheckedChange={(v) => setFormData(f => ({ ...f, show_phone: v }))}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-[#2d2a26] rounded-xl">
            <div>
              <p className="text-[#f5f0e8] font-medium">Adres e-mail</p>
              <p className="text-xs text-[#8b8580]">Widoczny na stronie ogłoszenia</p>
            </div>
            <Switch
              checked={formData.show_email}
              onCheckedChange={(v) => setFormData(f => ({ ...f, show_email: v }))}
            />
          </div>
        </div>

        {/* Preferences */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-[#c4a77d] uppercase tracking-wider">Preferencje</h2>
          
          <div className="flex items-center justify-between p-4 bg-[#2d2a26] rounded-xl">
            <div>
              <p className="text-[#f5f0e8] font-medium">Powiadomienia push</p>
              <p className="text-xs text-[#8b8580]">O nowych aukcjach i ofertach</p>
            </div>
            <Switch
              checked={formData.notifications_enabled}
              onCheckedChange={(v) => setFormData(f => ({ ...f, notifications_enabled: v }))}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-[#2d2a26] rounded-xl">
            <div>
              <p className="text-[#f5f0e8] font-medium">Newsletter</p>
              <p className="text-xs text-[#8b8580]">Cotygodniowe podsumowanie</p>
            </div>
            <Switch
              checked={formData.newsletter_enabled}
              onCheckedChange={(v) => setFormData(f => ({ ...f, newsletter_enabled: v }))}
            />
          </div>
        </div>
        {updateProfile.isError && <p role="alert" className="text-[#b53f2b] px-4">Nie udało się zapisać profilu. Sprawdź dane i spróbuj ponownie.</p>}
      </form>
    </div>
  );
}
