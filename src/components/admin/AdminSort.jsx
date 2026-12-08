export const adminSortOptions = [
  ['-created_date', 'Data utworzenia: najnowsze'],
  ['created_date', 'Data utworzenia: najstarsze'],
  ['name', 'Alfabetycznie: A–Z'],
  ['-name', 'Alfabetycznie: Z–A'],
];
export default function AdminSort({value,onChange,count=false,position=false}) {
  return <label className="block text-sm mb-4">Sortowanie
    <select value={value} onChange={e=>onChange(e.target.value)} className="block w-full sm:max-w-sm mt-1 rounded-lg border border-[#62594d] bg-[#2d2a26] p-3 text-[#f5f0e8]">
      {position && <option value="sort_order">Kolejność wyświetlania banerów</option>}
      {adminSortOptions.map(([v,label])=><option key={v} value={v}>{label}</option>)}
      {count && <><option value="-listing_count">Aktywne ogłoszenia: najwięcej</option><option value="listing_count">Aktywne ogłoszenia: najmniej</option></>}
    </select>
  </label>;
}
