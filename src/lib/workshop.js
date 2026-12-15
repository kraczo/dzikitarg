export const emptyWorkshop = { mode:'', time:'', care:'', packing:'', repeat:false };
export const leadTimes = { '1d':'1 dzień roboczy', '2d':'2 dni robocze', '3d':'3 dni robocze', '5d':'5 dni roboczych', '1w':'1 tydzień', '1-2w':'1–2 tygodnie', '2-3w':'2–3 tygodnie', '4-6w':'4–6 tygodni' };
export function shippingLabel(details) {
  if (!details?.mode || !leadTimes[details.time]) return '';
  return (details.mode === 'ready' ? 'Wysyłka' : 'Na zamówienie') + ' · ' + leadTimes[details.time];
}

export function workshopForImages(workshop,images) {
  if (!workshop?.photos) return workshop;
  return {...workshop,photos:workshop.photos.filter(p=>images.includes(p.src) && (p.alt || p.process))};
}
