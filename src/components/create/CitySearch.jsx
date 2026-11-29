import React, { useState, useRef, useEffect } from 'react';
import { MapPin, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

const ALL_CITIES = ["Bolesławiec","Dzierżoniów","Głogów","Góra","Jawor","Jelenia Góra","Kłodzko","Legnica","Lubin","Milicz","Oleśnica","Oława","Polkowice","Strzelin","Świdnica","Trzebnica","Wałbrzych","Wrocław","Zgorzelec","Złotoryja","Aleksandrów Kujawski","Brodnica","Bydgoszcz","Chełmno","Golub-Dobrzyń","Grudziądz","Inowrocław","Lipno","Mogilno","Nakło nad Notecią","Rypin","Sępólno Krajeńskie","Świecie","Toruń","Tuchola","Wąbrzeźno","Włocławek","Żnin","Biała Podlaska","Biłgoraj","Chełm","Hrubieszów","Janów Lubelski","Kraśnik","Lubartów","Lublin","Łuków","Opole Lubelskie","Parczew","Puławy","Radzyń Podlaski","Ryki","Świdnik","Tomaszów Lubelski","Włodawa","Zamość","Gorzów Wielkopolski","Gubin","Krosno Odrzańskie","Międzyrzecz","Nowa Sól","Słubice","Sulęcin","Świebodzin","Wschowa","Żagań","Żary","Zielona Góra","Bełchatów","Kutno","Łęczyca","Łódź","Łowicz","Opoczno","Pabianice","Piotrków Trybunalski","Poddębice","Radomsko","Rawa Mazowiecka","Sieradz","Skierniewice","Tomaszów Mazowiecki","Wieluń","Wieruszów","Zduńska Wola","Zgierz","Bochnia","Brzesko","Chrzanów","Dąbrowa Tarnowska","Gorlice","Kraków","Krynica-Zdrój","Limanowa","Miechów","Myślenice","Nowy Sącz","Nowy Targ","Olkusz","Oświęcim","Proszowice","Sucha Beskidzka","Tarnów","Wadowice","Wieliczka","Zakopane","Białobrzegi","Ciechanów","Garwolin","Góra Kalwaria","Grodzisk Mazowiecki","Kozienice","Legionowo","Lipsko","Mińsk Mazowiecki","Mława","Nowy Dwór Mazowiecki","Ostrołęka","Ostrów Mazowiecka","Piaseczno","Płock","Pruszków","Przasnysz","Pułtusk","Radom","Siedlce","Sochaczew","Sokołów Podlaski","Szydłowiec","Warszawa","Węgrów","Wołomin","Żuromin","Żyrardów","Zwoleń","Brzeg","Głubczyce","Kędzierzyn-Koźle","Kluczbork","Krapkowice","Namysłów","Nysa","Olesno","Opole","Prudnik","Strzelce Opolskie","Brzozów","Dębica","Jasło","Jarosław","Krosno","Łańcut","Lesko","Leżajsk","Lubaczów","Mielec","Nisko","Przemyśl","Przeworsk","Ropczyce","Rzeszów","Sanok","Stalowa Wola","Strzyżów","Tarnobrzeg","Ustrzyki Dolne","Augustów","Białystok","Bielsk Podlaski","Grajewo","Hajnówka","Kolno","Łomża","Monki","Sejny","Siemiatycze","Sokółka","Suwałki","Wysokie Mazowieckie","Zambrów","Bytów","Chojnice","Człuchów","Gdańsk","Gdynia","Kościerzyna","Kwidzyn","Lębork","Malbork","Nowy Dwór Gdański","Pruszcz Gdański","Puck","Słupsk","Sopot","Starogard Gdański","Tczew","Wejherowo","Będzin","Bielsko-Biała","Bytom","Chorzów","Cieszyn","Częstochowa","Dąbrowa Górnicza","Gliwice","Jaworzno","Jastrzębie-Zdrój","Katowice","Mikołów","Mysłowice","Piekary Śląskie","Pszczyna","Racibórz","Ruda Śląska","Rybnik","Siemianowice Śląskie","Sosnowiec","Tarnowskie Góry","Tychy","Wodzisław Śląski","Zabrze","Zawiercie","Żory","Busko-Zdrój","Jędrzejów","Kazimierza Wielka","Kielce","Końskie","Ostrowiec Świętokrzyski","Pińczów","Sandomierz","Skarżysko-Kamienna","Starachowice","Staszów","Włoszczowa","Bartoszyce","Działdowo","Elbląg","Ełk","Giżycko","Gołdap","Iława","Kętrzyn","Lidzbark Warmiński","Mrągowo","Nidzica","Nowe Miasto Lubawskie","Olsztyn","Ostróda","Pisz","Szczytno","Węgorzewo","Czarnków","Gniezno","Gostyń","Jarocin","Kalisz","Kępno","Koło","Konin","Kościan","Leszno","Nowy Tomyśl","Ostrów Wielkopolski","Ostrzeszów","Piła","Pleszew","Poznań","Rawicz","Słupca","Szamotuły","Środa Wielkopolska","Turek","Wągrowiec","Wolsztyn","Złotów","Białogard","Choszczno","Drawsko Pomorskie","Goleniów","Gryfice","Gryfino","Kamień Pomorski","Kołobrzeg","Koszalin","Łobez","Myślibórz","Police","Pyrzyce","Stargard","Szczecin","Świdwin","Świnoujście","Wałcz"];

export default function CitySearch({ value, onChange }) {
  const [query, setQuery] = useState(value || '');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const filtered = query.length >= 2
    ? ALL_CITIES.filter(c => c.toLowerCase().includes(query.toLowerCase())).slice(0, 10)
    : [];

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const select = (city) => {
    setQuery(city);
    onChange(city);
    setOpen(false);
  };

  const clear = () => {
    setQuery('');
    onChange('');
  };

  return (
    <div className="relative" ref={ref}>
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6560]" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); onChange(''); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Wpisz miasto lub miejscowość..."
          className="bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560] pl-10 pr-9"
        />
        {query && (
          <button type="button" onClick={clear} className="absolute right-3 top-1/2 -translate-y-1/2">
            <X className="w-4 h-4 text-[#6b6560]" />
          </button>
        )}
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-[#2d2a26] border border-[#3d3a35] rounded-xl overflow-hidden shadow-xl">
          {filtered.map(city => (
            <button
              key={city}
              type="button"
              onMouseDown={() => select(city)}
              className="w-full text-left px-4 py-2.5 text-[#f5f0e8] hover:bg-[#3d3a35] text-sm transition-colors"
            >
              {city}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}