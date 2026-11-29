import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

const supported = new Set(['pl', 'en', 'uk', 'es']);
const storageKey = 'dzikitarg.language';
const LanguageContext = createContext({ language: 'pl', setLanguage: () => {} });
const sourceText = new WeakMap();
const sourceAttributes = new WeakMap();

function storedLanguage() {
  try { const value = localStorage.getItem(storageKey); return supported.has(value) ? value : null; }
  catch { return null; }
}

function languageFromCode(code) {
  const value = String(code || '').toLowerCase();
  if (value.startsWith('uk')) return 'uk';
  if (value.startsWith('es')) return 'es';
  if (value.startsWith('en')) return 'en';
  if (value.startsWith('pl')) return 'pl';
  return null;
}

function languageFromCountry(code) {
  const country = String(code || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return null;
  if (country === 'PL') return 'pl';
  if (country === 'UA') return 'uk';
  if (['ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'VE', 'EC', 'GT', 'CU', 'DO', 'BO', 'PY', 'UY', 'CR', 'PA', 'HN', 'NI', 'SV', 'PR', 'GQ'].includes(country)) return 'es';
  return 'en';
}

function browserLanguage() {
  for (const value of navigator.languages || [navigator.language]) {
    const direct = languageFromCode(value);
    if (direct) return direct;
    const country = value?.split('-')[1];
    if (country) return languageFromCountry(country);
  }
  return 'pl';
}

function timeZoneLanguage() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === 'Europe/Warsaw') return 'pl';
    if (['Europe/Kyiv', 'Europe/Kiev', 'Europe/Uzhgorod', 'Europe/Zaporozhye', 'Europe/Simferopol'].includes(zone)) return 'uk';
    if (['Europe/Madrid', 'Atlantic/Canary', 'Africa/Ceuta'].includes(zone)) return 'es';
  } catch { /* The browser may not expose a time zone. */ }
  return null;
}

const dynamicLabels = {
  en: [
    [/^Wyświetlono (\d+) z (\d+) ofert$/, (_, shown, total) => `Showing ${shown} of ${total} listings`],
    [/^(Wysyłka|Na zamówienie) · (.+)$/, (_, mode, time) => `${mode === 'Wysyłka' ? 'Shipping' : 'Made to order'} · ${translateLeadTime(time, 'en')}`],
    [/^Pracownia: (.+)$/, (_, name) => `Studio: ${name}`],
    [/^Zdjęcie (\d+)$/, (_, number) => `Photo ${number}`],
    [/^(Dodaj do ulubionych|Dodaj do listy|Na 1 liście|Na (\d+) listach) · (.+)$/, (_, action, count, title) => `${action === 'Dodaj do ulubionych' ? 'Add to favorites' : action === 'Dodaj do listy' ? 'Add to list' : count ? `On ${count} lists` : 'On 1 list'} · ${title}`],
    [/^(.+) – przewiń w (lewo|prawo)$/, (_, name, side) => `${name} – scroll ${side === 'lewo' ? 'left' : 'right'}`],
    [/^Dostępne: (\d+) szt\.$/, (_, count) => `${count} available`],
  ],
  uk: [
    [/^Wyświetlono (\d+) z (\d+) ofert$/, (_, shown, total) => `Показано ${shown} із ${total} пропозицій`],
    [/^(Wysyłka|Na zamówienie) · (.+)$/, (_, mode, time) => `${mode === 'Wysyłka' ? 'Відправлення' : 'На замовлення'} · ${translateLeadTime(time, 'uk')}`],
    [/^Pracownia: (.+)$/, (_, name) => `Майстерня: ${name}`],
    [/^Zdjęcie (\d+)$/, (_, number) => `Фото ${number}`],
    [/^(Dodaj do ulubionych|Dodaj do listy|Na 1 liście|Na (\d+) listach) · (.+)$/, (_, action, count, title) => `${action === 'Dodaj do ulubionych' ? 'Додати до обраного' : action === 'Dodaj do listy' ? 'Додати до списку' : count ? `У ${count} списках` : 'В 1 списку'} · ${title}`],
    [/^(.+) – przewiń w (lewo|prawo)$/, (_, name, side) => `${name} – прокрутити ${side === 'lewo' ? 'ліворуч' : 'праворуч'}`],
    [/^Dostępne: (\d+) szt\.$/, (_, count) => `Доступно: ${count} шт.`],
  ],
  es: [
    [/^Wyświetlono (\d+) z (\d+) ofert$/, (_, shown, total) => `Mostrando ${shown} de ${total} artículos`],
    [/^(Wysyłka|Na zamówienie) · (.+)$/, (_, mode, time) => `${mode === 'Wysyłka' ? 'Envío' : 'Por encargo'} · ${translateLeadTime(time, 'es')}`],
    [/^Pracownia: (.+)$/, (_, name) => `Taller: ${name}`],
    [/^Zdjęcie (\d+)$/, (_, number) => `Foto ${number}`],
    [/^(Dodaj do ulubionych|Dodaj do listy|Na 1 liście|Na (\d+) listach) · (.+)$/, (_, action, count, title) => `${action === 'Dodaj do ulubionych' ? 'Añadir a favoritos' : action === 'Dodaj do listy' ? 'Añadir a la lista' : count ? `En ${count} listas` : 'En 1 lista'} · ${title}`],
    [/^(.+) – przewiń w (lewo|prawo)$/, (_, name, side) => `${name} – desplazar a la ${side === 'lewo' ? 'izquierda' : 'derecha'}`],
    [/^Dostępne: (\d+) szt\.$/, (_, count) => `${count} disponibles`],
  ],
};

const leadTimes = {
  en: { '1 dzień roboczy':'1 business day', '2 dni robocze':'2 business days', '3 dni robocze':'3 business days', '5 dni roboczych':'5 business days', '1 tydzień':'1 week', '1–2 tygodnie':'1–2 weeks', '2–3 tygodnie':'2–3 weeks', '4–6 tygodni':'4–6 weeks' },
  uk: { '1 dzień roboczy':'1 робочий день', '2 dni robocze':'2 робочі дні', '3 dni robocze':'3 робочі дні', '5 dni roboczych':'5 робочих днів', '1 tydzień':'1 тиждень', '1–2 tygodnie':'1–2 тижні', '2–3 tygodnie':'2–3 тижні', '4–6 tygodni':'4–6 тижнів' },
  es: { '1 dzień roboczy':'1 día laborable', '2 dni robocze':'2 días laborables', '3 dni robocze':'3 días laborables', '5 dni roboczych':'5 días laborables', '1 tydzień':'1 semana', '1–2 tygodnie':'1–2 semanas', '2–3 tygodnie':'2–3 semanas', '4–6 tygodni':'4–6 semanas' },
};
function translateLeadTime(value, language) { return leadTimes[language][value] || value; }

function translateText(value, dictionary, language) {
  const match = value.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match || !match[2]) return value;
  let result = dictionary[match[2]] || match[2];
  if (result === match[2]) {
    for (const [pattern, replacement] of dynamicLabels[language] || []) {
      if (pattern.test(match[2])) {
        result = match[2].replace(pattern, replacement);
        const carousel = match[2].match(/^(.+) – przewiń w (?:lewo|prawo)$/);
        if (carousel && dictionary[carousel[1]]) result = result.replace(carousel[1], dictionary[carousel[1]]);
        break;
      }
    }
  }
  return match[1] + result + match[3];
}

function applyTranslations(language, dictionary) {
  const root = document.body;
  if (!root) return;
  const titleNode = document.querySelector('title')?.firstChild;
  if (titleNode) {
    const cached = sourceText.get(titleNode);
    const original = cached && titleNode.nodeValue === cached.last ? cached.original : titleNode.nodeValue;
    const match = original.match(/^(.*) \| dzikitarg\.pl$/);
    const next = language === 'pl' || !match ? original : `${dictionary[match[1]] || match[1]} | dzikitarg.pl`;
    sourceText.set(titleNode, { original, last: next });
    if (titleNode.nodeValue !== next) titleNode.nodeValue = next;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || parent.closest('script,style,textarea,code,pre,svg,[contenteditable="true"]')) continue;
    const cached = sourceText.get(node);
    const original = cached && node.nodeValue === cached.last ? cached.original : node.nodeValue;
    const next = language === 'pl' ? original : translateText(original, dictionary, language);
    sourceText.set(node, { original, last: next });
    if (node.nodeValue !== next) node.nodeValue = next;
  }
  for (const element of root.querySelectorAll('[placeholder],[aria-label],[title],[alt]')) {
    const cached = sourceAttributes.get(element) || {};
    for (const attribute of ['placeholder', 'aria-label', 'title', 'alt']) {
      if (!element.hasAttribute(attribute)) continue;
      const current = element.getAttribute(attribute);
      const previous = cached[attribute];
      const original = previous && current === previous.last ? previous.original : current;
      const next = language === 'pl' ? original : translateText(original, dictionary, language);
      cached[attribute] = { original, last: next };
      if (current !== next) element.setAttribute(attribute, next);
    }
    sourceAttributes.set(element, cached);
  }
}

export function LanguageProvider({ children }) {
  const [language, setCurrentLanguage] = useState(() => storedLanguage() || timeZoneLanguage() || browserLanguage());
  const [dictionary, setDictionary] = useState({});
  const manual = useRef(Boolean(storedLanguage()));

  const setLanguage = value => {
    if (!supported.has(value)) return;
    manual.current = true;
    try { localStorage.setItem(storageKey, value); } catch { /* Storage may be unavailable. */ }
    setCurrentLanguage(value);
  };

  useEffect(() => {
    if (manual.current) return;
    let active = true;
    fetch('/api/locale', { credentials: 'same-origin' }).then(response => response.ok ? response.json() : null)
      .then(data => { if (active && !manual.current) { const detected = languageFromCountry(data?.country); if (detected) setCurrentLanguage(detected); } })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (language === 'pl') { setDictionary({}); return; }
    const files = { en: () => import('./en.json'), uk: () => import('./uk.json'), es: () => import('./es.json') };
    files[language]().then(module => { if (active) setDictionary(module.default); }).catch(() => { if (active) setDictionary({}); });
    return () => { active = false; };
  }, [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    let frame = 0;
    const update = () => { frame = 0; applyTranslations(language, dictionary); };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title', 'alt'] });
    const titleObserver = new MutationObserver(schedule);
    const titleElement = document.querySelector('title');
    if (titleElement) titleObserver.observe(titleElement, { childList: true, characterData: true, subtree: true });
    return () => { observer.disconnect(); titleObserver.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, [language, dictionary]);

  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() { return useContext(LanguageContext); }
