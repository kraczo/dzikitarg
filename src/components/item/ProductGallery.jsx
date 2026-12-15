import { photoAlt } from '../../../server/productSeo';
import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';

export default function ProductGallery({ images, title, workshop }) {
  const [selected, select] = useState(0);
  const [loaded, show] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const dialog = useRef(null);
  const touch = useRef(null);
  const url = images[selected];

  useEffect(() => {
    let active = true;
    setBusy(false);
    setFailed(false);
    if (!url) return;
    const timer = setTimeout(() => { if (active) setBusy(true); }, 160);
    const photo = new Image();
    const finish = ok => {
      if (!active) return;
      clearTimeout(timer);
      setBusy(false);
      setFailed(!ok);
      show(ok ? url : null);
    };
    photo.onload = async () => {
      try { await photo.decode(); } catch { /* Some browsers only support onload. */ }
      finish(true);
    };
    photo.onerror = () => finish(false);
    photo.src = url;
    return () => { active = false; clearTimeout(timer); photo.onload = photo.onerror = null; };
  }, [url]);

  function step(by) {
    if (images.length > 1) select(i => (i + by + images.length) % images.length);
  }

  const nav = images.length > 1 && <div className="photo-nav">
    <button aria-label="Poprzednie zdjęcie" onClick={() => step(-1)}><ChevronLeft /></button>
    <button aria-label="Następne zdjęcie" onClick={() => step(1)}><ChevronRight /></button>
  </div>;
  const count = images.length > 0 && <span className="count" aria-live="polite">{selected + 1} / {images.length}</span>;
  const photo = loaded ? <img key={loaded} src={loaded} fetchpriority="high" alt={photoAlt({title,workshop},loaded,images.indexOf(loaded))} /> : (failed || !url) ? <span className="photo-empty">{failed ? 'Nie udało się wczytać zdjęcia' : 'Brak zdjęcia'}</span> : null;
  const loader = busy && <span className="photo-loader" role="status" aria-label="Ładowanie zdjęcia" />;

  return <div className="gallery-box">
    <div className="main-photo">
      <button className="expand" aria-label="Powiększ zdjęcie" disabled={!url} onClick={() => dialog.current.showModal()}>
        {photo}{url && <span className="expand-icon"><Expand size={18} /></span>}
      </button>
      {nav}{count}{loader}
    </div>
    {images.length > 1 && <div className="thumbs" aria-label="Miniatury zdjęć">{images.map((src, index) =>
      <button className="thumb" key={index} aria-label={'Zdjęcie ' + (index + 1)} aria-pressed={selected === index} onClick={() => select(index)}>
        <img src={src} loading="lazy" alt="" />
      </button>)}</div>}
    <dialog id="zoom" aria-label="Powiększona galeria produktu" ref={dialog}
      onKeyDown={e => { if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); } }}
      onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
      onTouchEnd={e => { const t = touch.current; touch.current = null; if (!t) return; const dx = e.changedTouches[0].clientX - t.clientX;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - t.clientY)) step(dx < 0 ? 1 : -1); }}
      onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <div className="zoom-stage">
        <div className="zoom-frame">{photo}{nav}</div>
      </div>
      <button className="close" aria-label="Zamknij powiększenie" onClick={() => dialog.current.close()}><X /></button>
      {count}{loader}
    </dialog>
  </div>;
}
