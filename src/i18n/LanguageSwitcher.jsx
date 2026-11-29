import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from './LanguageContext';

const choices = [
  { code: 'pl', flag: '🇵🇱', name: 'Polski' },
  { code: 'en', flag: '🇬🇧', name: 'English' },
  { code: 'uk', flag: '🇺🇦', name: 'Українська' },
  { code: 'es', flag: '🇪🇸', name: 'Español' },
];

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    const close = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, []);
  const current = choices.find(choice => choice.code === language) || choices[0];
  return <div className="language-switcher" ref={root}>
    <button type="button" className="language-current" aria-label={`Język / Language: ${current.name}`} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(value => !value)} title={current.name}>{current.flag}</button>
    {open && <div className="language-menu" role="menu" aria-label="Wybierz język / Choose language">
      {choices.map(choice => <button key={choice.code} type="button" role="menuitemradio" aria-checked={language === choice.code} aria-label={choice.name} title={choice.name}
        onClick={() => { setLanguage(choice.code); setOpen(false); }}>{choice.flag}</button>)}
    </div>}
  </div>;
}
