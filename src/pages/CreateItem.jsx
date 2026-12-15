import { productPath, prototypeSite } from '@/lib/productPath';
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, Camera, Plus, X, Tag, Gavel
} from 'lucide-react';
import { CITY_COORDS } from '../lib/cityCoords';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import WorkshopOfferForm from '@/components/create/WorkshopOfferForm';
import CitySearch from '@/components/create/CitySearch';
import { supportsSizes } from '../../server/sizeVariants';
import { formVariants, categoriesWithOriginal, categoryFields, mainCategories, uploadPhoto } from '@/components/create/offerFields';

import { OfferDraft, useOfferAutosave } from '@/components/create/OfferDraft';

import { emptyWorkshop, workshopForImages } from '@/lib/workshop';

const emptyFields = {
  workshop: emptyWorkshop,
  series: null,
  title: '',
  description: '',
  price: '',
  size_variants: [],
  category: '',
  subcategory: '',
  style: '',
  condition: '',
  negotiable: false,
  city: '',
  province: '',
  isTown: null,
  auctionDuration: '24',
  startingPrice: '',
  bidIncrement: '10',
  quantity: '1',
  shippingMethods: {
    paczkomat: false,
    courier: false,
    pickup: false,
  },
};
const emptyDraft = { ...emptyFields, images: [], type: 'listing', tags: [], tagInput: '', aiUsed: false };

export default function CreateItem() {
  const [params] = useSearchParams();
  const sourceId = prototypeSite ? params.get('podobna') : null;
  const user = useQuery({ queryKey: ['currentUser'], queryFn: () => base44.auth.me().catch(() => null) });
  const source = useQuery({
    queryKey: ['item', sourceId],
    queryFn: () => base44.entities.Item.filter({ id: sourceId }).then(rows => rows[0] || null),
    enabled: !!sourceId && !!user.data,
  });
  if (user.isLoading || source.isLoading) return <p role="status">Wczytywanie formularza…</p>;
  if (!user.data) {
    const next = '/CreateItem' + (sourceId ? '?podobna=' + encodeURIComponent(sourceId) : '');
    return <Navigate replace to={prototypeSite ? '/login?returnTo=' + encodeURIComponent(next) : '/login'}/>;
  }
  if (sourceId && source.isError) return <p role="alert">Nie udało się wczytać oferty. <button onClick={() => source.refetch()}>Spróbuj ponownie</button></p>;
  if (sourceId && (!source.data || source.data.created_by !== user.data.email)) {
    return <p>Wybierz własną ofertę w sekcji <Link to="/Profile">Moje ogłoszenia</Link>.</p>;
  }
  if (!prototypeSite) return <CreateForm/>;
  return <OfferDraft key={JSON.stringify([user.data.id, sourceId])} account={user.data.id || user.data.email}>
    {session => <CreateForm account={user.data.id} source={sourceId ? source.data : null} session={session}/>}
  </OfferDraft>;
}

function CreateForm({ source, session, account }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const billing = useQuery({queryKey:['sellerBilling',account],queryFn:base44.payments.seller});
  const config = useQuery({queryKey:['paymentConfig'],queryFn:base44.payments.config});
  const [choice,setChoice] = useState('');
  const restored = session?.restored;
  const [formData, setFormData] = useState(() => {
    if (restored) {
      const fields = { ...emptyFields };
      for (const key of [...Object.keys(fields), 'originalCategory']) {
        if (key in restored) fields[key] = restored[key];
      }
      return fields.category ? { ...fields, ...categoryFields(fields) } : fields;
    }
    if (!source) return emptyFields;
    return {
      ...emptyFields, ...categoryFields(source), description: source.description || '',
      size_variants: source.size_variants || [],
      price: String(source.price ?? ''), startingPrice: String(source.price ?? ''),
      originalCategory: { category: source.category, subcategory: source.subcategory },
    };
  });
  const [type, setType] = useState((restored ? restored.type : source?.type) || 'listing');
  const [images, setImages] = useState(restored?.images || []);
  const [uploading, setUploading] = useState(false);
  
  const [tags, setTags] = useState(restored?.tags || []);
  const [tagInput, setTagInput] = useState(restored?.tagInput || '');

  const addTag = (value) => {
    const tag = value.trim().toLowerCase();
    if (tag && tags.length < 10 && !tags.includes(tag)) {
      setTags(prev => [...prev, tag]);
    }
    setTagInput('');
  };

  const removeTag = (tag) => setTags(prev => prev.filter(t => t !== tag));

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const [sellerTermsAccepted, setSellerTermsAccepted] = useState(false);
  const [sellerTermsError, setSellerTermsError] = useState(false);
  const [categoryError, setCategoryError] = useState(false);
  const [aiUsed, setAiUsed] = useState(restored?.aiUsed || false);

  const original = formData.originalCategory;
  const sourceCategory = original ? categoryFields(original) : null;
  const keepCategory = sourceCategory && formData.category === sourceCategory.category && formData.subcategory === sourceCategory.subcategory;
  const categoryOptions = categoriesWithOriginal(sourceCategory?.category);
  useOfferAutosave(session, emptyDraft, { ...formData, images, type, tags, tagInput, aiUsed }, formData.title || 'Nowa oferta');

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    setUploading(true);
    
    for (const file of files) {
      const file_url = await uploadPhoto(file);
      setImages(prev => [...prev, file_url]);
    }
    
    setUploading(false);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const createItem = useMutation({
    mutationFn: async () => {
      const item = await base44.entities.Item.create({
        ...(prototypeSite ? {workshop:workshopForImages(formData.workshop,images)} : {}),
        ...(prototypeSite && type === 'listing' && supportsSizes(formData.subcategory) ? {size_variants:formVariants(formData)} : {}),
        ...(prototypeSite && config.data?.portfolioFeeWaived && formData.series && type==='listing' && !formData.size_variants?.length && images.length>=2 && images.length<=10 && {series:images.map((image,index)=>({image,
          title:index?formData.series[image]?.title:formData.title,price:Number(index?formData.series[image]?.price:formData.price)}))}),
        title: formData.title,
        description: formData.description,
        price: type === 'auction' ? parseFloat(formData.startingPrice) : parseFloat(formData.price),
        category: keepCategory ? original.category : mainCategories.find(c => c.id === formData.category)?.parent || 'handmade',
        subcategory: keepCategory ? original.subcategory : formData.subcategory || formData.category || undefined,
        tags: (() => {
          const allTags = [...tags, ...(formData.quickTypes || []).map(qt => `__type:${qt}`)];
          return allTags.length > 0 ? allTags : undefined;
        })(),
        style: formData.style || undefined,
        condition: formData.condition,
        status: 'available',
        images,
        negotiable: formData.negotiable,
        type,
        quantity: type === 'listing' ? Math.max(1, parseInt(formData.quantity) || 1) : 1,
        city: formData.city || undefined,
        province: formData.province || undefined,
        lat: formData.isTown !== false && formData.city ? CITY_COORDS[formData.city]?.lat : undefined,
        lng: formData.isTown !== false && formData.city ? CITY_COORDS[formData.city]?.lng : undefined,
        ai_used: aiUsed, billing_choice:choice,
      });

      if (type === 'auction') {
        const endTime = new Date();
        endTime.setHours(endTime.getHours() + parseInt(formData.auctionDuration));
        
        await base44.entities.Auction.create({
          item_id: item.id,
          starting_price: parseFloat(formData.startingPrice),
          current_bid: null,
          bid_increment: parseFloat(formData.bidIncrement),
          end_time: endTime.toISOString(),
          status: 'active',
          bid_count: 0,
        });
      }

      return item;
    },
    onSuccess: (item) => {
      session?.complete();
      for (const key of ['myListings', 'items', 'sellerItems', 'studioDirectory','sellerBilling','cart-catalog']) {
        client.invalidateQueries({ queryKey: [key] });
      }
      navigate(formData.series && type==='listing' ? '/Profile' : productPath(item), { replace: true });
    },
    onError: (error) => {
      if (error.message === 'listing_limit_reached') billing.refetch();
      console.error('Error creating item:', error);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.category) {
      setCategoryError(true);
      document.getElementById('category-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setCategoryError(false);
    if (!sellerTermsAccepted) {
      setSellerTermsError(true);
      return;
    }
    createItem.mutate();
  };

  const publication = config.data && !config.data.portfolioFeeWaived && billing.data &&
    <section><h2>Rozliczenie ogłoszenia</h2>
      {billing.data.pro && type !== 'auction' ? <p>Pro · 6% od sprzedaży przez Stripe.</p> : billing.data.remaining > 0 ?
        <p>Bezpłatne publikacje pozostałe w tym miesiącu: {billing.data.remaining} z 20.</p> :
        <><p>Wykorzystano 20 bezpłatnych publikacji. <Link className="underline" to="/Cennik">Cennik i zakup dodatkowych ogłoszeń</Link></p>
          {billing.data.credits > 0 && <label><input type="radio" checked={choice==='credit'} onChange={()=>setChoice('credit')}/> Wykorzystaj jedną zakupioną publikację (pozostało {billing.data.credits})</label>}
          {type !== 'auction' && billing.data.connected && billing.data.commissionBps > 0 && <label><input type="radio" checked={choice===billing.data.commissionBps} onChange={()=>setChoice(billing.data.commissionBps)}/> Zapłacę {billing.data.commissionBps/100}% od sprzedaży przez Stripe</label>}</>}
    </section>;
  const extraFields = <>
        {/* Tags */}
        <div>
          <Label className="text-[#8b8580] mb-2 block">
            Tagi <span className="text-[#6b6560]">(do 10, poprawią wyszukiwanie)</span>
          </Label>
          <div className="flex flex-wrap gap-2 mb-2">
            {tags.map(tag => (
              <span key={tag} className="flex items-center gap-1 px-2.5 py-1 bg-[#c4a77d]/20 border border-[#c4a77d]/40 rounded-full text-xs text-[#c4a77d]">
                #{tag}
                <button type="button" onClick={() => removeTag(tag)} className="hover:text-white transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          {tags.length < 10 && (
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="np. unitra, prl, gramofon..."
                className="bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560]"
              />
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="px-3 py-2 bg-[#3d3a35] rounded-lg text-[#c4a77d] hover:bg-[#4d4a45] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
          <p className="text-xs text-[#6b6560] mt-1">Wciśnij Enter lub przecinek, aby dodać tag</p>
        </div>

        {/* Location */}
        <div>
          <Label htmlFor="listing-city" className="text-[#8b8580] mb-2 block">Lokalizacja</Label>
          <CitySearch value={formData.city} onChange={(city, province, isTown) => setFormData(f => ({ ...f, city, province, isTown }))} />
        </div>

        {/* Shipping Methods */}
        <div>
          <Label className="text-[#8b8580] mb-3 block">Metody dostawy</Label>
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-[#2d2a26] rounded-xl px-4 py-3">
              <span className="text-[#f5f0e8]">InPost Paczkomat</span>
              <Switch
                checked={formData.shippingMethods.paczkomat}
                onCheckedChange={(v) => setFormData(f => ({ 
                  ...f, 
                  shippingMethods: { ...f.shippingMethods, paczkomat: v } 
                }))}
              />
            </div>
            <div className="flex items-center justify-between bg-[#2d2a26] rounded-xl px-4 py-3">
              <span className="text-[#f5f0e8]">Kurier</span>
              <Switch
                checked={formData.shippingMethods.courier}
                onCheckedChange={(v) => setFormData(f => ({ 
                  ...f, 
                  shippingMethods: { ...f.shippingMethods, courier: v } 
                }))}
              />
            </div>
            <div className="flex items-center justify-between bg-[#2d2a26] rounded-xl px-4 py-3">
              <span className="text-[#f5f0e8]">Odbiór osobisty</span>
              <Switch
                checked={formData.shippingMethods.pickup}
                onCheckedChange={(v) => setFormData(f => ({ 
                  ...f, 
                  shippingMethods: { ...f.shippingMethods, pickup: v } 
                }))}
              />
            </div>
          </div>
        </div>

        {/* AI declaration */}
        <div>
          <label className="flex items-start gap-3 cursor-pointer">
            <div
              onClick={() => setAiUsed(v => !v)}
              className={`w-5 h-5 rounded flex-shrink-0 mt-0.5 border-2 flex items-center justify-center transition-all ${aiUsed ? 'bg-[#c4a77d] border-[#c4a77d]' : 'border-[#3d3a35]'}`}
            >
              {aiUsed && <span className="text-[#1a1a1a] text-xs font-bold">✓</span>}
            </div>
            <span className="text-xs text-[#8b8580] leading-relaxed">
              Zaznacz, jeśli użyto AI do tworzenia tego przedmiotu.
            </span>
          </label>
        </div>

  </>;

  if (prototypeSite) return <WorkshopOfferForm allowSeries={config.data?.portfolioFeeWaived} applyTags={phrases=>setTags(old=>[...new Set([...old,...phrases])].slice(0,10))} account={account} draftSaved={session.saved} data={formData} setData={setFormData} type={type} setType={setType}
    images={images} setImages={setImages} upload={uploadPhoto} categories={categoryOptions}
    busy={uploading} setBusy={setUploading} accepted={sellerTermsAccepted} setAccepted={setSellerTermsAccepted}
    publication={publication} publish={createItem.mutate} pending={createItem.isPending} publishError={createItem.isError}>
    {extraFields}
  </WorkshopOfferForm>;

  return (
    <div className="min-h-screen pb-8">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate(createPageUrl('Home'));
              }
            }} 
            className="p-2 -ml-2"
          >
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Dodaj przedmiot</h1>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="px-4 py-4 space-y-6">
        {/* Type Selection */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setType('listing')}
            className={`flex-1 py-3 rounded-xl font-medium transition-all ${
              type === 'listing'
                ? 'bg-[#c4a77d] text-[#1a1a1a]'
                : 'bg-[#2d2a26] text-[#8b8580]'
            }`}
          >
            <Tag className="w-4 h-4 inline mr-2" />
            Ogłoszenie
          </button>
          <button
            type="button"
            onClick={() => setType('auction')}
            className={`flex-1 py-3 rounded-xl font-medium transition-all ${
              type === 'auction'
                ? 'bg-[#c4a77d] text-[#1a1a1a]'
                : 'bg-[#2d2a26] text-[#8b8580]'
            }`}
          >
            <Gavel className="w-4 h-4 inline mr-2" />
            Aukcja
          </button>
        </div>

        {/* Images */}
        <div>
          <Label className="text-[#8b8580] mb-2 block">Zdjęcia</Label>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {images.map((img, idx) => (
              <div key={idx} className="relative min-w-[100px] w-[100px] h-[100px] rounded-xl overflow-hidden">
                <img src={img} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            ))}
            <label className="min-w-[100px] w-[100px] h-[100px] rounded-xl border-2 border-dashed border-[#3d3a35] flex flex-col items-center justify-center cursor-pointer hover:border-[#c4a77d] transition-colors">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
              {uploading ? (
                <div className="w-6 h-6 border-2 border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Camera className="w-6 h-6 text-[#6b6560]" />
                  <span className="text-[10px] text-[#6b6560] mt-1">Dodaj</span>
                </>
              )}
            </label>
          </div>
        </div>

        {/* Title */}
        <div>
          <Label htmlFor="title" className="text-[#8b8580] mb-2 block">Nazwa przedmiotu</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData(f => ({ ...f, title: e.target.value }))}
            placeholder="np. Gramofon Unitra Fonica"
            className="bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560]"
            required
          />

        </div>

        {/* Description */}
        <div>
          <Label className="text-[#8b8580] mb-2 block">Opis</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData(f => ({ ...f, description: e.target.value }))}
            placeholder="Szczegółowy opis przedmiotu..."
            rows={4}
            className="bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560] resize-none"
          />
        </div>

        {/* Category */}
        <div id="category-section">
          <Label className="text-[#8b8580] mb-2 block">
            Kategoria <span className="text-[#c23a3a]">*</span>
          </Label>
          <div className="flex flex-wrap gap-2">
            {mainCategories.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => { setFormData(f => ({ ...f, category: f.category === cat.id ? '' : cat.id, subcategory: '' })); setCategoryError(false); }}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  formData.category === cat.id
                    ? 'bg-[#c4a77d] text-[#1a1a1a]'
                    : categoryError
                      ? 'bg-[#2d2a26] text-[#8b8580] ring-1 ring-[#c23a3a] hover:bg-[#3d3a35]'
                      : 'bg-[#2d2a26] text-[#8b8580] hover:bg-[#3d3a35]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          {categoryError && <p className="text-[#c23a3a] text-xs mt-2">Wybór kategorii jest wymagany</p>}
          {formData.category && mainCategories.find(c => c.id === formData.category)?.subcategories?.length > 0 && (
            <>
              <Label className="text-[#8b8580] mt-4 mb-2 block">Podkategoria</Label>
              <div className="flex flex-wrap gap-2">
                {mainCategories.find(c => c.id === formData.category).subcategories.map(sub => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setFormData(f => ({ ...f, subcategory: f.subcategory === sub.id ? '' : sub.id }))}
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                      formData.subcategory === sub.id
                        ? 'bg-[#c4a77d] text-[#1a1a1a]'
                        : 'bg-[#2d2a26] text-[#8b8580] hover:bg-[#3d3a35]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Price */}
        {type === 'listing' ? (
          <div>
            <Label className="text-[#8b8580] mb-2 block">Cena (zł)</Label>
            <Input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData(f => ({ ...f, price: e.target.value }))}
              placeholder="0"
              className="bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560]"
              required
            />
            <div className="flex items-center gap-3 mt-3">
              <Switch
                checked={formData.negotiable}
                onCheckedChange={(v) => setFormData(f => ({ ...f, negotiable: v }))}
              />
              <span className="text-sm text-[#8b8580]">Cena do negocjacji</span>
            </div>

            <div className="mt-4">
              <Label className="text-[#8b8580] mb-2 block">Ilość dostępnych sztuk</Label>
              <Input
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData(f => ({ ...f, quantity: e.target.value }))}
                placeholder="1"
                className="bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560]"
              />
              <p className="text-xs text-[#6b6560] mt-1">Domyślnie 1. Po zakupie ilość zmniejszy się automatycznie.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <Label className="text-[#8b8580] mb-2 block">Cena wywoławcza (zł)</Label>
              <Input
                type="number"
                value={formData.startingPrice}
                onChange={(e) => setFormData(f => ({ ...f, startingPrice: e.target.value }))}
                placeholder="0"
                className="bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560]"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[#8b8580] mb-2 block">Czas trwania</Label>
                <Select value={formData.auctionDuration} onValueChange={(v) => setFormData(f => ({ ...f, auctionDuration: v }))}>
                  <SelectTrigger className="bg-[#2d2a26] border-none text-[#f5f0e8]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#2d2a26] border-[#3d3a35]">
                    <SelectItem value="24" className="text-[#f5f0e8]">24 godziny</SelectItem>
                    <SelectItem value="48" className="text-[#f5f0e8]">48 godzin</SelectItem>
                    <SelectItem value="72" className="text-[#f5f0e8]">72 godziny</SelectItem>
                    <SelectItem value="168" className="text-[#f5f0e8]">7 dni</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[#8b8580] mb-2 block">Min. podbicie (zł)</Label>
                <Input
                  type="number"
                  value={formData.bidIncrement}
                  onChange={(e) => setFormData(f => ({ ...f, bidIncrement: e.target.value }))}
                  className="bg-[#2d2a26] border-none text-[#f5f0e8]"
                />
              </div>
            </div>
          </div>
        )}

        {publication}{extraFields}

        {/* Seller Terms */}
        <div>
          <label className="flex items-start gap-3 cursor-pointer">
            <div
              onClick={() => { setSellerTermsAccepted(v => !v); setSellerTermsError(false); }}
              className={`w-5 h-5 rounded flex-shrink-0 mt-0.5 border-2 flex items-center justify-center transition-all ${sellerTermsAccepted ? 'bg-[#c4a77d] border-[#c4a77d]' : sellerTermsError ? 'border-[#c23a3a]' : 'border-[#3d3a35]'}`}
            >
              {sellerTermsAccepted && <span className="text-[#1a1a1a] text-xs font-bold">✓</span>}
            </div>
            <span className="text-xs text-[#8b8580] leading-relaxed">
              Zapoznałem się z{' '}
              <Link to="/SellerTerms" target="_blank" className="text-[#c4a77d] underline">Regulaminem Sprzedającego</Link>
              {' '}i akceptuję jego postanowienia. *
            </span>
          </label>
          {sellerTermsError && <p className="text-[#c23a3a] text-xs mt-1 ml-8">Wymagana akceptacja Regulaminu Sprzedającego</p>}
        </div>

        {/* Submit */}
        <Button
          type="submit"
          disabled={createItem.isPending}
          className="w-full h-12 bg-[#c23a3a] hover:bg-[#d44a4a] text-white font-bold"
        >
          {createItem.isPending ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            type === 'auction' ? 'Rozpocznij aukcję' : 'Dodaj ogłoszenie'
          )}
        </Button>
      </form>
    </div>
  );
}
