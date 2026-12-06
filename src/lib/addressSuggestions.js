// GUS, TERYT (SIMC and TERC), 2026-12-05. Load just one initial when the user types.
const localities = import.meta.glob('../data/miejscowosci/*.tsv', { eager: true, query: '?url', import: 'default' });
const normalized = text => text.trim().toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');

export const provinces = [
  'dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie', 'małopolskie',
  'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie',
  'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie',
];

let lastShard;
export async function suggestCities(value, signal) {
  const [prefix, ...area] = normalized(value).split(',').map(part => part.trim());
  const url = localities[`../data/miejscowosci/${prefix[0]}.tsv`];
  if (!url || prefix.length < 2) return [];
  let rows = lastShard?.url === url ? lastShard.rows : null;
  if (!rows) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('localities_unavailable');
    rows = (await response.text()).trimEnd().split('\n').map(line => {
      const [city, id, province, county, district, urban] = line.split('\t');
      return {city, id, province, county, district, urban, search: normalized(city)};
    });
    lastShard = { url, rows };
  }
  const matches = rows.filter(row => row.search.startsWith(prefix) &&
    area.every(part => normalized([row.province, row.county, row.district].join(' ')).includes(part)));
  const rank = row => (row.search === prefix ? 0 : 2) + (row.urban === '1' ? 0 : 1);
  return matches.sort((a,b) => rank(a) - rank(b) || a.city.length - b.city.length)
    .slice(0, 10).map(row => ({...row, title:row.city, detail:`${row.province} · pow. ${row.county} · gm. ${row.district}`}));
}

export async function suggestAddresses(value, city, localityId, selectedProvince, signal) {
  const street = value.trim().replace(/^ul\.\s*/i, '');
  // Unit numbers remain in the editable field and are never sent for lookup.
  if (!city.trim() || !street || /\/|\b(?:m|lok)\.\s*\d/i.test(street)) return [];
  const address = /^\d+[a-z]?$/i.test(street) ? city + ' ' + street : city + ', ' + street;
  const params = new URLSearchParams({request:'GetAddress', address});
  const response = await fetch('https://services.gugik.gov.pl/uug/?' + params, {
    signal, credentials:'omit', referrerPolicy:'no-referrer',
  });
  if (!response.ok) throw new Error('addresses_unavailable');
  const data = await response.json();
  const options = new Map();
  for (const row of Object.values(data.results || {})) {
    if (!row.city || normalized(row.city) !== normalized(city) || (localityId && row.simc !== localityId)) continue;
    const addressLine = [row.street?.replace(/^ulica /i, 'ul. '), row.number].filter(Boolean).join(' ');
    if (!addressLine) continue;
    const province = provinces[Number(String(row.teryt).slice(0, 2)) / 2 - 1];
    if (!province || (selectedProvince && province !== selectedProvince)) continue;
    const postal = /^\d{2}-\d{3}$/.test(row.code) ? row.code : '';
    const id = [row.simc, addressLine, postal].join('|');
    options.set(id, {id, city:row.city, province, address:addressLine, postal,
      title:addressLine, detail:[postal, row.city, province].filter(Boolean).join(' · ')});
  }
  return [...options.values()].slice(0, 8);
}
