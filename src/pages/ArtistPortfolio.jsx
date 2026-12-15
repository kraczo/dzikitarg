import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { ArrowLeft, Instagram, Globe, Plus, X, Loader2, Edit, Palette, Columns2, Grid2X2, PanelsTopLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { hasStudioContent } from '../../server/studioContent';
import { StudioPreviewDialog } from '@/components/seller/StudioPreview';
import PortfolioPayModal from '../components/profile/PortfolioPayModal';
import PortfolioCard, { themes, palettes } from '../components/seller/PortfolioCard';

const layoutIcons = { studio:Columns2, gallery:Grid2X2, journal:PanelsTopLeft };
const ART_STYLES = ['Malarstwo', 'Rysunek', 'Fotografia', 'Rzeźba', 'Grafika', 'Ilustracja', 'Street art', 'Ceramika', 'Kolaż', 'Digital art', 'Metaloplastyka', 'Drewno'];

export default function ArtistPortfolio() {
  const queryClient = useQueryClient();
  const [previewOpen,setPreviewOpen] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [params, setParams] = useSearchParams();

  const { data: user } = useQuery({
    queryKey: ['me'],
    queryFn: () => base44.auth.me(),
  });
  const { data: paymentConfig } = useQuery({ queryKey: ['paymentConfig'], queryFn: base44.payments.config });

  const { data: portfolios = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['portfolio', user?.email],
    queryFn: () => base44.entities.Portfolio.filter({ artist_email: user.email }),
    enabled: !!user?.email,
  });

  const portfolio = portfolios[0];
  const activationRequired = !portfolio && !(user?.can_create_portfolio ?? (user?.portfolio_active || user?.role === 'admin'));
  const published = hasStudioContent(portfolio);
  const editing = previewOpen || !published || params.get('tryb') === 'edycja';


  const offers=useQuery({queryKey:['myListings',user?.email],queryFn:()=>base44.entities.Item.filter({created_by:user.email}),enabled:!!user&&!portfolio});
  const examples=(offers.data||[]).filter(i=>i.status==='available' && i.images?.length).slice(0,6);
  const [form, setForm] = useState({
    theme: 'studio', palette: 'clay',
    bio: '',
    images: [],
    instagram: '',
    website: '',
    styles: [],
  });

  useEffect(() => {
    if (portfolio) {
      setForm({
        theme: portfolio.theme || 'studio', palette: portfolio.palette || 'clay',
        bio: portfolio.bio || '',
        images: portfolio.images || [],
        instagram: portfolio.instagram || '',
        website: portfolio.website || '',
        styles: portfolio.styles || [],
      });
    }
  }, [portfolio?.id, isLoading]);

  const saveMutation = useMutation({
    mutationFn: async ({data}) => {
      if (portfolio) {
        return base44.entities.Portfolio.update(portfolio.id, data);
      }
      return base44.entities.Portfolio.create({ ...data, artist_email: user.email });
    },
    onSuccess: (saved, {fromPreview}) => {
      queryClient.setQueryData(['portfolio',user.email], [saved]);
      queryClient.invalidateQueries({queryKey:['portfolio',user.email]});
      for (const key of ['studioDirectory', 'studioIdentity', 'sellerInfo', 'followedUserProfiles']) {
        queryClient.invalidateQueries({queryKey:[key]});
      }
      const next = new URLSearchParams(params);
      if (fromPreview) next.set('tryb','edycja');
      else next.delete('tryb');
      if (next.toString() !== params.toString()) setParams(next, {replace:true});
    },
  });

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || uploading) return;
    setUploading(true);
    setUploadError('');
    e.target.value = '';
    const failed = [];
    try {
      for (let index = 0; index < files.length; index++) {
        setUploadProgress({ current: index + 1, total: files.length });
        try {
          const { file_url } = await base44.integrations.Core.UploadFile({ file: files[index] });
          setForm(f => ({ ...f, images: [...f.images, file_url] }));
        } catch {
          failed.push(files[index].name);
        }
      }
      if (failed.length) {
        setUploadError(`Nie udało się dodać ${failed.length} z ${files.length} zdjęć: ${failed.join(', ')}. Pozostałe zostały dodane. Wybierz ponownie tylko nieudane pliki.`);
      }
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const removeImage = (idx) => {
    setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  };

  const toggleStyle = (style) => {
    setForm(f => ({
      ...f,
      styles: f.styles.includes(style) ? f.styles.filter(s => s !== style) : [...f.styles, style],
    }));
  };

  const canPublish = hasStudioContent(form);
  const handleSave = () => {
    if (!canPublish) return;
    if (activationRequired) {
      setShowPayModal(true);
    } else {
      saveMutation.mutate({data:form, fromPreview:previewOpen});
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#1a1a1a] flex items-center justify-center">
        <p className="text-[#8b8580]">Musisz być zalogowany</p>
      </div>
    );
  }
  if (isLoading) return <p role="status" className="min-h-screen bg-[#1a1a1a] p-8 text-center text-[#c4a77d]">Wczytywanie portfolio…</p>;

  if (isError) return <div className="p-6" role="alert"><p>Nie udało się pobrać portfolio.</p><button onClick={()=>refetch()}>Spróbuj ponownie</button></div>;
  if (activationRequired) {
    return <div className="min-h-screen bg-[#1a1a1a] px-4 py-12 text-[#f5f0e8]">
      <div className="mx-auto max-w-xl rounded-2xl border border-[#c4a77d]/30 bg-[#2d2a26] p-6 text-center">
        <Palette className="mx-auto mb-4 h-10 w-10 text-[#c4a77d]" />
        <h1 className="text-2xl font-semibold">Twoja pracownia z portfolio</h1>
        <p className="mt-3 text-sm font-semibold text-[#c4a77d]">Jednorazowa opłata aktywacyjna: {paymentConfig?.portfolioPricePln ?? 29} zł</p>
        <p className="mt-3 text-sm text-[#8b8580]">Po potwierdzeniu płatności wyślemy Ci e-mail. Wtedy uzupełnisz opis, zdjęcia i linki swojej pracowni na tym koncie.</p>
        {paymentConfig?.enabled && paymentConfig?.portfolio ?
          <button onClick={()=>setShowPayModal(true)} className="mt-6 rounded-lg bg-[#c4a77d] px-6 py-3 font-semibold text-[#1a1a1a]">Aktywuj portfolio</button> :
          <p className="mt-6 rounded-lg bg-[#1a1a1a] p-3 text-sm text-[#c4a77d]">Płatności za portfolio są w przygotowaniu. Wróć tutaj, gdy zostaną uruchomione.</p>}
        <div className="mt-5"><Link to="/Profile" className="text-sm underline">Wróć do konta</Link></div>
      </div>
      <PortfolioPayModal open={showPayModal} onOpenChange={setShowPayModal} />
    </div>;
  }

  const publicStudioUrl = '/SellerProfile?' + new URLSearchParams({ email:user.email, tab:'portfolio' });

  return (
    <div className="min-h-screen bg-[#1a1a1a] pb-20">
      <header className="px-4 py-4 flex items-center gap-3 border-b border-[#3d3a35] sticky top-0 bg-[#1a1a1a]/95 z-10">
        <Link to="/Profile" className="text-[#c4a77d]"><ArrowLeft className="w-5 h-5" /></Link>
        <h1 className="text-lg font-bold text-[#f5f0e8]">{published ? 'Moja pracownia' : 'Załóż pracownię'}</h1>
        <div className="ml-auto flex items-center gap-2">
          {portfolio && !editing && (
            <button
              onClick={() => setParams(next => { next.set('tryb','edycja'); return next; }, {replace:true})}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2d2a26] text-[#c4a77d] text-sm font-semibold border border-[#c4a77d]/30"
            >
              <Edit className="w-4 h-4" />
              Edytuj
            </button>
          )}
          {published && editing && (
            <>
              <button
                onClick={handleSave}
                disabled={!canPublish || saveMutation.isPending || uploading}
                className="px-4 py-2 rounded-xl bg-[#c23a3a] text-white text-sm font-semibold"
              >
                {saveMutation.isPending ? 'Zapisuję...' : 'Zapisz'}
              </button>
            </>
          )}
          {!published && (
            <button
              onClick={handleSave}
              disabled={!canPublish || saveMutation.isPending || uploading}
              className="px-4 py-2 rounded-xl bg-[#c23a3a] text-white text-sm font-semibold"
            >
              {saveMutation.isPending ? 'Zapisuję...' : 'Opublikuj pracownię'}
            </button>
          )}
        </div>
      </header>

      {saveMutation.isError && <p role="alert">Nie udało się zapisać portfolio. Spróbuj ponownie.</p>}
      {/* VIEW MODE - show portfolio card */}
      {!editing && portfolio && (
        <div className="py-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#6b6560] uppercase tracking-widest">Podgląd Twojej wizytówki</p>
            <Link className="inline-flex min-h-11 items-center rounded px-4 py-2 font-semibold bg-[#4a3326] text-[#fffaf1]"
              to={publicStudioUrl}>
              Zobacz moją pracownię
            </Link>
          </div>
          <PortfolioCard portfolio={{...portfolio,bio:portfolio.bio || user.bio}} sellerInfo={user} />
        </div>
      )}

      {/* EDIT MODE - show form */}
      {editing && (
        <div className="folio-editor px-4 py-6 space-y-6">
          {!published && examples.length>0 && !form.bio && !form.images.length && <button className="underline" type="button" onClick={()=>setForm(prev=>({...prev,
            bio:'W mojej pracowni znajdziesz m.in. '+examples.slice(0,3).map(i=>'„'+i.title+'”').join(', ')+'. Zapraszam do obejrzenia moich prac.',
            images:[...new Set(examples.map(i=>i.images[0]))]}))}>Przygotuj szkic pracowni z moich ofert</button>}
          {!portfolio && paymentConfig?.portfolioFeeWaived && <p>Obecnie możesz bezpłatnie utworzyć i opublikować portfolio.</p>}
          {!published && <p>Dodaj opis pracowni lub co najmniej jedno zdjęcie, a następnie wybierz „Opublikuj pracownię”.</p>}
          {published && !canPublish && <p role="status">Aby zapisać zmiany, pozostaw opis lub co najmniej jedno zdjęcie pracowni.</p>}
          <button type="button" className="studio-preview-toggle" aria-haspopup="dialog" disabled={uploading || saveMutation.isPending}
            onClick={()=>{saveMutation.reset(); setPreviewOpen(true);}}>Podgląd całej pracowni</button>
          {previewOpen && <StudioPreviewDialog draft={form} email={user.email}
            publicStudioUrl={publicStudioUrl} canPublish={canPublish} published={published} onSave={handleSave} saveStatus={saveMutation.status}
            onDesignChange={design=>{saveMutation.reset(); setForm(current=>({...current,...design}));}} onClose={()=>setPreviewOpen(false)}/>}
          <fieldset><legend>Motyw portfolio</legend>
            <div className="folio-choices">{Object.entries(themes).map(([id,label]) => {
              const Icon = layoutIcons[id];
              return <label key={id}><input type="radio" name="portfolio-theme" checked={form.theme===id}
                onChange={()=>setForm(f=>({...f,theme:id}))}/><Icon aria-hidden="true" size={18}/>{label}</label>;})}</div>
          </fieldset>
          <fieldset><legend>Kolor akcentu</legend>
            <div className="folio-choices">{Object.entries(palettes).map(([id,label]) =>
              <label key={id}><input type="radio" name="portfolio-palette" checked={form.palette===id}
                onChange={()=>setForm(f=>({...f,palette:id}))}/><i aria-hidden="true" className={'folio-swatch ' + id}/>{label}</label>)}</div>
          </fieldset>
          <section><h2 className="mb-3 font-semibold">Podgląd portfolio</h2>
            <PortfolioCard portfolio={{...form,bio:form.bio || user.bio}} sellerInfo={user}/>
          </section>
          {/* Bio */}
          <div>
            <label className="text-[#c4a77d] text-sm font-semibold mb-2 block">Opis / Bio</label>
            <textarea
              value={form.bio}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
              placeholder="Jak powstała Twoja pracownia? Z jakich materiałów korzystasz i co wykonujesz samodzielnie?"
              className="w-full bg-[#2d2a26] text-[#f5f0e8] placeholder:text-[#6b6560] rounded-xl p-3 text-sm resize-none h-24 border border-[#3d3a35] focus:outline-none focus:border-[#c4a77d]"
            />
          </div>

          <p className="offer-note">Pokaż pracownię od środka. Dodaj do portfolio zdjęcie procesu tworzenia, opisz technikę i odpowiedz w notce na najczęstsze pytanie klientów. Pomiń prywatne dane.</p>
          {/* Art styles */}
          <div>
            <label className="text-[#c4a77d] text-sm font-semibold mb-2 block">Styl twórczości</label>
            <div className="flex flex-wrap gap-2">
              {ART_STYLES.map(style => (
                <button
                  key={style}
                  type="button"
                  aria-pressed={form.styles.includes(style)}
                  onClick={() => toggleStyle(style)}
                  className={`px-3 py-1 rounded-full text-sm border transition-all ${
                    form.styles.includes(style)
                      ? 'bg-[#c4a77d] border-[#c4a77d] text-[#1a1a1a] font-semibold'
                      : 'border-[#3d3a35] text-[#8b8580]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Links */}
          <div className="space-y-3">
            <label className="text-[#c4a77d] text-sm font-semibold block">Linki</label>
            <div className="flex items-center gap-2 bg-[#2d2a26] rounded-xl px-3 py-2 border border-[#3d3a35]">
              <Instagram className="w-4 h-4 text-[#c4a77d]" />
              <input
                value={form.instagram}
                onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))}
                placeholder="instagram.com/twojkonto"
                className="flex-1 bg-transparent text-[#f5f0e8] placeholder:text-[#6b6560] text-sm focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2 bg-[#2d2a26] rounded-xl px-3 py-2 border border-[#3d3a35]">
              <Globe className="w-4 h-4 text-[#c4a77d]" />
              <input
                value={form.website}
                onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
                placeholder="twojastrona.pl"
                className="flex-1 bg-transparent text-[#f5f0e8] placeholder:text-[#6b6560] text-sm focus:outline-none"
              />
            </div>
          </div>

          {uploadError && <p role="alert">{uploadError}</p>}
          {uploadProgress && <p role="status">Dodawanie zdjęcia {uploadProgress.current} z {uploadProgress.total}…</p>}
          {/* Images */}
          <div>
            <label className="text-[#c4a77d] text-sm font-semibold mb-2 block">Zdjęcia prac</label>
            <p className="text-sm text-[#8b8580] mb-2">Możesz zaznaczyć kilka zdjęć naraz.</p>
            <div className="grid grid-cols-3 gap-2">
              {form.images.map((url, idx) => (
                <div key={idx} className="relative aspect-square">
                  <img src={url} alt="" className="w-full h-full object-cover rounded-xl" />
                  {idx === 0 ? <span className="folio-cover-mark">Okładka</span> :
                    <button type="button" className="folio-cover-mark" onClick={()=>setForm(f=>({...f,images:[f.images[idx], ...f.images.filter((_,i)=>i!==idx)]}))}>Ustaw jako okładkę</button>}
                  <button
                    aria-label="Usuń zdjęcie"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
              <label className="aspect-square border-2 border-dashed border-[#3d3a35] rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-[#c4a77d] transition-colors">
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[#c4a77d]" />
                ) : (
                  <>
                    <Plus className="w-6 h-6 text-[#6b6560]" />
                    <span className="text-[10px] text-[#6b6560] mt-1">Dodaj</span>
                  </>
                )}
                <input type="file" accept="image/*" multiple aria-label="Dodaj zdjęcia prac" className="hidden" onChange={handleImageUpload} disabled={uploading} />
              </label>
            </div>
          </div>
        </div>
      )}

      <PortfolioPayModal
        open={showPayModal}
        onOpenChange={setShowPayModal}
        onSuccess={() => {
          setShowPayModal(false);
          queryClient.invalidateQueries({queryKey:['me']});
        }}
      />
    </div>
  );
}
