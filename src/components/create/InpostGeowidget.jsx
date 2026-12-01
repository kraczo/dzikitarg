import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '@/i18n/LanguageContext';

const sdkUrl = 'https://geowidget.inpost.pl/inpost-geowidget';
let sdkLoading;

function loadSdk() {
  if (!sdkLoading) {
    const script = document.createElement('script');
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = sdkUrl + '.css';
    script.src = sdkUrl + '.js';
    script.async = true;
    sdkLoading = new Promise((resolve, reject) => {
      let loaded = 0;
      let failed = false;
      const timer = setTimeout(fail, 15000);
      function fail() {
        if (failed) return;
        failed = true;
        clearTimeout(timer);
        css.remove();
        script.remove();
        sdkLoading = undefined;
        reject(new Error('geowidget_unavailable'));
      }
      function ready() {
        if (++loaded === 2) {
          clearTimeout(timer);
          resolve();
        }
      }
      css.onload = ready;
      css.onerror = fail;
      script.onload = ready;
      script.onerror = fail;
      document.head.append(css);
      if (customElements.get('inpost-geowidget')) ready();
      else document.head.append(script);
    });
  }
  return sdkLoading;
}

export default function InpostGeowidget({ token, onSelect, onClose }) {
  const dialog = useRef(null);
  const container = useRef(null);
  const { language } = useLanguage();
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  useEffect(() => {
    let active = true;
    const host = container.current;
    const callback = 'dzikiTargInpost' + crypto.randomUUID().replaceAll('-', '');
    const timer = setTimeout(() => setStatus('error'), 20000);
    window[callback] = point => {
      if (typeof point?.name === 'string' && point.name.trim()) onSelect(point);
    };
    loadSdk().then(() => {
      if (!active) return;
      const widget = document.createElement('inpost-geowidget');
      widget.style.cssText = 'display:block;width:100%;height:100%';
      widget.setAttribute('token', token);
      widget.setAttribute('language', ['pl', 'uk'].includes(language) ? language : 'en');
      widget.setAttribute('config', 'parcelCollect');
      widget.setAttribute('onpoint', callback);
      widget.addEventListener('inpost.geowidget.init', () => {
        if (active) { clearTimeout(timer); setStatus('ready'); }
      }, { once: true });
      host.replaceChildren(widget);
    }).catch(() => { if (active) setStatus('error'); });
    return () => {
      active = false;
      clearTimeout(timer);
      delete window[callback];
      host.replaceChildren();
    };
  }, [token, language, onSelect]);

  return createPortal(<dialog ref={dialog} aria-label="Wybierz punkt InPost"
    onCancel={event => { event.preventDefault(); onClose(); }}
    className="m-auto w-[96vw] max-w-5xl rounded-xl p-0 backdrop:bg-black/60">
    <div className="flex items-center justify-between gap-3 p-3">
      <strong>Wybierz punkt InPost</strong>
      <button type="button" onClick={onClose} className="px-3 py-2 underline">Zamknij</button>
    </div>
    {status === 'loading' && <p role="status" className="px-3">Ładowanie mapy InPost…</p>}
    {status === 'error' && <p role="alert" className="p-3">Mapa nie odpowiada. Zamknij mapę i wpisz kod punktu ręcznie lub otwórz ją ponownie.</p>}
    <div ref={container} style={{height: 'min(78dvh, 760px)'}} />
  </dialog>, document.body);
}
