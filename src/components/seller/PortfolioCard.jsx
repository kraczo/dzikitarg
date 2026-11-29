import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { studioName } from '@/lib/studioPath';
import './portfolio.css';

export const themes = { studio: 'Pracownia', gallery: 'Galeria', journal: 'Magazyn' };
export const palettes = { clay: 'Terakota', olive: 'Oliwka', indigo: 'Indygo' };

function external(value) {
  if (!value) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
    return url.hostname.includes('.') && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export default function PortfolioCard({ portfolio, sellerInfo, children }) {
  const dialog = useRef(null);
  const [photo, setPhoto] = useState(0);
  const images = portfolio.images || [];
  const website = external(portfolio.website), instagram = external(portfolio.instagram);
  const theme = Object.hasOwn(themes, portfolio.theme) ? portfolio.theme : 'studio';
  const palette = Object.hasOwn(palettes, portfolio.palette) ? portfolio.palette : 'clay';
  const name = studioName(sellerInfo, portfolio);
  function step(by) { setPhoto(i => (i + by + images.length) % images.length); }
  function imageButton(url, index, cover = false) {
    return <button type="button" key={index} className={cover ? 'folio-cover' : 'folio-tile'}
      aria-label={'Powiększ zdjęcie ' + (index + 1)} onClick={() => { setPhoto(index); dialog.current.showModal(); }}>
      <img src={url} loading="lazy" alt=""/>
    </button>;
  }
  const showCover = theme !== 'gallery' && images.length > 0;
  return <article className="folio" data-theme={theme} data-palette={palette} data-cover={showCover}>
    <div className="folio-lead">
      <div className="folio-intro">
        <p className="folio-label">Portfolio twórcy</p>
        <h2>{name}</h2>
        {!!portfolio.styles?.length && <p className="folio-styles">{portfolio.styles.join(' · ')}</p>}
        {portfolio.bio && <p className="folio-bio">{portfolio.bio}</p>}
        {(instagram || website) && <div className="folio-links">
          {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
          {website && <a href={website} target="_blank" rel="noopener noreferrer">Strona twórcy ↗</a>}
        </div>}
        {children}
      </div>
      {showCover && imageButton(images[0], 0, true)}
    </div>
    {images.length > Number(showCover) && <div className="folio-grid">
      {images.map((url,i) => (!showCover || i > 0) && imageButton(url,i))}
    </div>}
    {!!images.length && <dialog ref={dialog} className="folio-lightbox" aria-label="Zdjęcie z portfolio"
      onClick={e=>{if(e.target===dialog.current) dialog.current.close();}}
      onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}}}>
      <div className="folio-zoom"><img src={images[photo]} alt={name + ' · ' + (photo+1) + ' / ' + images.length}/>
        <button className="folio-close" aria-label="Zamknij" onClick={()=>dialog.current.close()}><X/></button>
        {images.length>1 && <><button className="folio-prev" aria-label="Poprzednie zdjęcie" onClick={()=>step(-1)}><ChevronLeft/></button>
          <button className="folio-next" aria-label="Następne zdjęcie" onClick={()=>step(1)}><ChevronRight/></button></>}
      </div>
    </dialog>}
  </article>;
}
