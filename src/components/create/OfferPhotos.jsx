import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from 'lucide-react';

const plural = new Intl.PluralRules('pl');

export default function OfferPhotos({images, setImages, upload, busy, setBusy, requiredError, onNewCover}) {
  const running = useRef(false);
  const dragged = useRef(null);
  const [selected,setSelected] = useState(0);
  const [error,setError] = useState('');
  const [progress,setProgress] = useState('');
  const [over,setOver] = useState(false);

  async function addFiles(files) {
    if (!files.length || running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    const failed = [];
    let needsCover = images.length === 0;
    try {
      for (const [i,file] of files.entries()) {
        setProgress(`Dodawanie zdjęcia ${i + 1} z ${files.length}…`);
        try {
          const url = await upload(file);
          setImages(previous => [...previous, url]);
          if (needsCover) {
            needsCover = false;
            onNewCover?.(url);
          }
        } catch {
          failed.push(file.name);
        }
      }
      if (failed.length) setError('Nie udało się dodać: ' + failed.join(', ') + '. Wybierz plik ponownie.');
    } finally {
      running.current = false;
      setBusy(false);
      setProgress('');
    }
  }

  function move(from,to) {
    if (from === to || from < 0 || to < 0 || to >= images.length) return;
    setImages(previous => {
      const next = [...previous];
      next.splice(to,0,...next.splice(from,1));
      return next;
    });
    setSelected(to);
  }

  function drop(e) {
    e.preventDefault();
    setOver(false);
    if (busy) return;
    if (e.dataTransfer.files.length) addFiles(Array.from(e.dataTransfer.files));
    else if (dragged.current !== null) {
      const target = e.target.closest('[data-photo-index]');
      if (target) move(dragged.current, Number(target.dataset.photoIndex));
    }
    dragged.current = null;
  }

  return <section id="offer-photos">
    <div className="offer-row"><h2>Zdjęcia</h2><span className="offer-note" role="status">{progress || images.length + ' ' + ({one:'zdjęcie',few:'zdjęcia'}[plural.select(images.length)] || 'zdjęć')}</span></div>
    <p className="offer-note">Pierwsze zdjęcie będzie okładką oferty.</p>
    <div className={'offer-photos' + (over ? ' is-over' : '')}
      onDragOver={e=>{e.preventDefault();setOver(true);}}
      onDragLeave={e=>{if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setOver(false);}} onDrop={drop}>
      {images.map((src,i)=><button key={i} type="button" className="offer-thumb" data-photo-index={i}
        aria-pressed={i===selected} aria-label={'Wybierz zdjęcie '+(i+1)} draggable={!busy}
        onDragStart={e=>{dragged.current=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i));}}
        onDragEnd={()=>{dragged.current=null;setOver(false);}} onClick={()=>setSelected(i)}>
        <img src={src} draggable={false} alt=""/>{i===0 && <span>Główne</span>}
      </button>)}
      <label className="offer-add">
        <input type="file" accept="image/*" multiple disabled={busy} aria-label="Dodaj zdjęcia"
          onChange={e=>{
            const files = Array.from(e.currentTarget.files);
            e.currentTarget.value = '';
            addFiles(files);
          }}/>
        <ImagePlus aria-hidden="true"/>{busy?'Dodawanie…':'Dodaj zdjęcia'}{!images.length && !busy && <span>lub przeciągnij je tutaj</span>}
      </label>
    </div>
    {images.length>0 && <div className="offer-tools">
      <button type="button" disabled={busy || selected===0} onClick={()=>move(selected,selected-1)}><ArrowLeft/>Przesuń w lewo</button>
      <button type="button" disabled={busy || selected===images.length-1} onClick={()=>move(selected,selected+1)}>Przesuń w prawo<ArrowRight/></button>
      <button type="button" disabled={busy} onClick={()=>{setImages(previous=>previous.filter((_,i)=>i!==selected));setSelected(Math.max(0,selected-1));}}><Trash2/>Usuń zdjęcie</button>
    </div>}
    {(error || (requiredError && !images.length)) && <p className="offer-error" role="alert">{error || 'Dodaj zdjęcie główne, aby przejść do podsumowania.'}</p>}
  </section>;
}
