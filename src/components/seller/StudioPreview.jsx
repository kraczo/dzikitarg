import React, { useEffect, useRef, useState } from 'react';
import { Check, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { createPortal } from 'react-dom';
import { themes, palettes } from './PortfolioCard';
import SellerProfile from '@/pages/SellerProfile';
import { useStudioIdentity } from '@/lib/useStudioIdentity';
import { useNoIndex } from '@/lib/useSeoMeta';

const previewPath = '/ArtistPortfolio/podglad';
const readyMessage = 'studio-preview-ready';
const draftMessage = 'studio-preview-draft';

export function StudioPreviewDialog({ draft, email, publicStudioUrl, onDesignChange, onSave, saveStatus, onClose }) {
  const saving = saveStatus === 'pending';
  const dialog = useRef(null);
  const frame = useRef(null);
  const stage = useRef(null);
  // Keep the choices in place while the draft moves the cover to the first slot.
  const [coverPhotos] = useState(() => draft.images.slice());
  const [coverIndex, setCoverIndex] = useState(0);
  function chooseCover(index) {
    setCoverIndex(index);
    onDesignChange({images:[coverPhotos[index], ...coverPhotos.filter((_,i)=>i !== index)]});
  }
  const [previewPort, setPreviewPort] = useState(null);
  const [device, setDevice] = useState(() => window.matchMedia('(max-width: 700px)').matches ? 'phone' : 'desktop');
  const [size, setSize] = useState(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      if (width && height) setSize({width, height});
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  const previewWidth = device === 'phone' ? 390 : 1280;
  const scale = size ? Math.min(1, size.width / previewWidth) : 1;

  useEffect(() => {
    function connect(event) {
      if (event.origin === location.origin && event.source === frame.current?.contentWindow &&
          event.data === readyMessage && event.ports[0]) setPreviewPort(event.ports[0]);
    }
    window.addEventListener('message', connect);
    const modal = dialog.current;
    modal.showModal();
    return () => {
      window.removeEventListener('message', connect);
      modal.close();
    };
  }, []);
  useEffect(() => () => previewPort?.close(), [previewPort]);
  useEffect(() => {
    previewPort?.postMessage({type:draftMessage, draft, email});
  }, [previewPort, draft, email]);
  return createPortal(<dialog className="studio-preview-dialog" ref={dialog} aria-labelledby="studio-preview-title"
    onCancel={e=>{e.preventDefault();if (!saving) onClose();}}>
    <div className="studio-preview-bar"><h2 id="studio-preview-title">Podgląd pracowni</h2>
      <div className="studio-preview-devices" role="group" aria-label="Urządzenie podglądu">
        <button type="button" aria-pressed={device==='phone'} onClick={()=>setDevice('phone')}><Smartphone size={17} aria-hidden="true"/>Telefon</button>
        <button type="button" aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}><Monitor size={17} aria-hidden="true"/>Komputer</button>
      </div>
      <div className="studio-preview-design">
        <label><span>Motyw portfolio</span>
          <select disabled={saving} value={draft.theme} onChange={e=>onDesignChange({theme:e.target.value})}>
            {Object.entries(themes).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label><span>Kolor akcentu</span>
          <select disabled={saving} value={draft.palette} onChange={e=>onDesignChange({palette:e.target.value})}>
            {Object.entries(palettes).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      <button type="button" autoFocus disabled={saving} onClick={onClose}>Wróć do edycji</button>
    </div>
    <div className="studio-preview-covers" role="group" aria-labelledby="preview-cover-label">
      <span id="preview-cover-label">Okładka</span>
      {coverPhotos.length ? <div className="studio-preview-thumbs">
        {coverPhotos.map((src,i)=><button key={i} type="button" disabled={saving} aria-pressed={i === coverIndex}
          aria-label={'Zdjęcie ' + (i+1)} onClick={()=>chooseCover(i)}>
          <img src={src} alt="" loading="lazy"/>
          {i === coverIndex && <Check size={16} aria-hidden="true"/>}
        </button>)}
      </div> : <p>Dodaj zdjęcia w edytorze, aby wybrać okładkę.</p>}
    </div>
    <div className="studio-preview-stage" ref={stage}>
      <iframe ref={frame} src={previewPath} title="Podgląd pracowni" style={size ? {
        width:previewWidth, height:size.height / scale, transform:`translateX(-50%) scale(${scale})`
      } : undefined}/>
    </div>
    <div className="studio-preview-savebar">
      <span role="status">{saveStatus === 'success' ? 'Zmiany zapisane.' : ''}</span>
      {saveStatus === 'error' && <span role="alert">Nie udało się zapisać portfolio. Spróbuj ponownie.</span>}
      {saveStatus === 'success' ? (
        <a href={publicStudioUrl} target="_blank" rel="noopener noreferrer">
          Zobacz moją pracownię <ExternalLink size={16} aria-hidden="true"/>
        </a>
      ) : (
        <button type="button" disabled={saving} onClick={onSave}>
          {saving ? 'Zapisywanie…' : 'Zapisz zmiany'}
        </button>
      )}
    </div>
  </dialog>, document.body);
}

// The frame has its own router and viewport. Drafts only travel between the editor and its frame.
export function StudioPreviewPage({ user }) {
  useNoIndex();
  const [draft,setDraft] = useState(null);
  const identity = useStudioIdentity(null,user?.email);
  useEffect(()=>{
    if (!user?.email || window.parent === window) return;
    const channel = new MessageChannel();
    channel.port1.onmessage = ({data}) => {
      if (data?.type === draftMessage && data.email === user.email) setDraft(data.draft);
    };
    window.parent.postMessage(readyMessage, location.origin, [channel.port2]);
    return () => channel.port1.close();
  },[user?.email]);

  const previousDesign = useRef(null);
  const theme = draft?.theme;
  const palette = draft?.palette;
  const cover = draft?.images?.[0];
  useEffect(() => {
    if (!theme || !palette) return;
    const previous = previousDesign.current;
    previousDesign.current = {theme, palette, cover};
    if (previous && previous.cover !== cover) {
      const photo = document.querySelector('.studio-photo');
      const portfolioCover = document.querySelector('#o-pracowni .folio-cover, #o-pracowni .folio-tile');
      const bounds = portfolioCover?.getBoundingClientRect();
      if (!bounds || bounds.top >= innerHeight || bounds.bottom <= 0) {
        photo?.scrollIntoView({block:'center', behavior:'instant'});
      }
      return;
    }
    if (!previous || (theme === previous.theme && palette === previous.palette)) return;
    const portfolio = document.getElementById('o-pracowni');
    const bounds = portfolio?.getBoundingClientRect();
    if (bounds && (bounds.top > innerHeight / 2 || bounds.bottom < innerHeight / 2)) {
      portfolio.scrollIntoView({block:'start', behavior:'instant'});
    }
  }, [theme, palette, cover]);
  if (window.parent === window) return <a href="/ArtistPortfolio">Wróć do edycji</a>;
  if (identity.isError || (identity.isSuccess && !identity.data)) {
    return <section role="alert">Nie udało się otworzyć pracowni. <button onClick={()=>identity.refetch()}>Spróbuj ponownie</button></section>;
  }
  if (!draft || !identity.data) return <p role="status">Ładowanie pracowni…</p>;
  return <SellerProfile studio={identity.data} previewPortfolio={draft}/>;
}
