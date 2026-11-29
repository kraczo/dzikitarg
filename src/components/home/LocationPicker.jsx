import React, { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';

const PROVINCES = [
  'Dolnośląskie', 'Kujawsko-Pomorskie', 'Lubelskie', 'Lubuskie',
  'Łódzkie', 'Małopolskie', 'Mazowieckie', 'Opolskie',
  'Podkarpackie', 'Podlaskie', 'Pomorskie', 'Śląskie',
  'Świętokrzyskie', 'Warmińsko-Mazurskie', 'Wielkopolskie', 'Zachodniopomorskie'
];

const CITIES_BY_PROVINCE = {
  'Dolnośląskie': ['Bolesławiec','Dzierżoniów','Głogów','Góra','Jawor','Jelenia Góra','Kłodzko','Legnica','Lubin','Milicz','Oleśnica','Oława','Polkowice','Strzelin','Świdnica','Trzebnica','Wałbrzych','Wrocław','Zgorzelec','Złotoryja'],
  'Kujawsko-Pomorskie': ['Aleksandrów Kujawski','Brodnica','Bydgoszcz','Chełmno','Golub-Dobrzyń','Grudziądz','Inowrocław','Lipno','Mogilno','Nakło nad Notecią','Rypin','Sępólno Krajeńskie','Świecie','Toruń','Tuchola','Wąbrzeźno','Włocławek','Żnin'],
  'Lubelskie': ['Biała Podlaska','Biłgoraj','Chełm','Hrubieszów','Janów Lubelski','Kraśnik','Lubartów','Lublin','Łuków','Opole Lubelskie','Parczew','Puławy','Radzyń Podlaski','Ryki','Świdnik','Tomaszów Lubelski','Włodawa','Zamość'],
  'Lubuskie': ['Gorzów Wielkopolski','Gubin','Krosno Odrzańskie','Międzyrzecz','Nowa Sól','Słubice','Sulęcin','Świebodzin','Wschowa','Żagań','Żary','Zielona Góra'],
  'Łódzkie': ['Bełchatów','Kutno','Łęczyca','Łódź','Łowicz','Opoczno','Pabianice','Piotrków Trybunalski','Poddębice','Radomsko','Rawa Mazowiecka','Sieradz','Skierniewice','Tomaszów Mazowiecki','Wieluń','Wieruszów','Zduńska Wola','Zgierz'],
  'Małopolskie': ['Bochnia','Brzesko','Chrzanów','Dąbrowa Tarnowska','Gorlice','Kraków','Krynica-Zdrój','Limanowa','Miechów','Myślenice','Nowy Sącz','Nowy Targ','Olkusz','Oświęcim','Proszowice','Sucha Beskidzka','Tarnów','Wadowice','Wieliczka','Zakopane'],
  'Mazowieckie': ['Białobrzegi','Ciechanów','Garwolin','Góra Kalwaria','Grodzisk Mazowiecki','Kozienice','Legionowo','Lipsko','Mińsk Mazowiecki','Mława','Nowy Dwór Mazowiecki','Ostrołęka','Ostrów Mazowiecka','Piaseczno','Płock','Pruszków','Przasnysz','Pułtusk','Radom','Ryki','Siedlce','Sochaczew','Sokołów Podlaski','Szydłowiec','Warszawa','Węgrów','Wołomin','Żuromin','Żyrardów','Zwoleń'],
  'Opolskie': ['Brzeg','Głubczyce','Kędzierzyn-Koźle','Kluczbork','Krapkowice','Namysłów','Nysa','Olesno','Opole','Prudnik','Strzelce Opolskie'],
  'Podkarpackie': ['Brzozów','Dębica','Jasło','Jarosław','Krosno','Łańcut','Lesko','Leżajsk','Lubaczów','Mielec','Nisko','Przemyśl','Przeworsk','Ropczyce','Rzeszów','Sanok','Stalowa Wola','Strzyżów','Tarnobrzeg','Ustrzyki Dolne'],
  'Podlaskie': ['Augustów','Białystok','Bielsk Podlaski','Grajewo','Hajnówka','Kolno','Łomża','Monki','Sejny','Siemiatycze','Sokółka','Suwałki','Wysokie Mazowieckie','Zambrów'],
  'Pomorskie': ['Bytów','Chojnice','Człuchów','Gdańsk','Gdynia','Kościerzyna','Kwidzyn','Lębork','Malbork','Nowy Dwór Gdański','Pruszcz Gdański','Puck','Słupsk','Sopot','Starogard Gdański','Tczew','Wejherowo'],
  'Śląskie': ['Będzin','Bielsko-Biała','Bytom','Chorzów','Cieszyn','Częstochowa','Dąbrowa Górnicza','Gliwice','Jaworzno','Jastrzębie-Zdrój','Katowice','Mikołów','Mysłowice','Piekary Śląskie','Pszczyna','Racibórz','Ruda Śląska','Rybnik','Siemianowice Śląskie','Sosnowiec','Tarnowskie Góry','Tychy','Wodzisław Śląski','Zabrze','Zawiercie','Żory'],
  'Świętokrzyskie': ['Busko-Zdrój','Jędrzejów','Kazimierza Wielka','Kielce','Końskie','Ostrowiec Świętokrzyski','Pińczów','Sandomierz','Skarżysko-Kamienna','Starachowice','Staszów','Włoszczowa'],
  'Warmińsko-Mazurskie': ['Bartoszyce','Działdowo','Elbląg','Ełk','Giżycko','Gołdap','Iława','Kętrzyn','Lidzbark Warmiński','Mrągowo','Nidzica','Nowe Miasto Lubawskie','Olsztyn','Ostróda','Pisz','Szczytno','Węgorzewo'],
  'Wielkopolskie': ['Czarnków','Gniezno','Gostyń','Jarocin','Kalisz','Kępno','Koło','Konin','Kościan','Leszno','Nowy Tomyśl','Ostrów Wielkopolski','Ostrzeszów','Piła','Pleszew','Poznań','Rawicz','Słupca','Szamotuły','Środa Wielkopolska','Turek','Wągrowiec','Wolsztyn','Złotów'],
  'Zachodniopomorskie': ['Białogard','Choszczno','Drawsko Pomorskie','Goleniów','Gorzów Wielkopolski','Gryfice','Gryfino','Kamień Pomorski','Kołobrzeg','Koszalin','Łobez','Myślibórz','Police','Pyrzyce','Stargard','Szczecin','Świdwin','Świnoujście','Wałcz'],
};

const RADIUS_OPTIONS = [10, 25, 50, 100];

export default function LocationPicker({ province, city, radius, onChange }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('province');
  const [tempProvince, setTempProvince] = useState(province || '');

  const label = city || province || 'Cała Polska';

  const handleProvinceSelect = (p) => {
    setTempProvince(p);
    const cities = CITIES_BY_PROVINCE[p];
    if (cities?.length) {
      setStep('city');
    } else {
      onChange({ province: p, city: '', radius: radius || 25 });
      setOpen(false);
      setStep('province');
    }
  };

  const handleCitySelect = (c) => {
    onChange({ province: tempProvince, city: c, radius: radius || 25 });
    if (c) {
      setStep('radius');
    } else {
      setOpen(false);
      setStep('province');
    }
  };

  const handleRadiusSelect = (r) => {
    onChange({ province: tempProvince, city, radius: r });
    setOpen(false);
    setStep('province');
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange({ province: '', city: '', radius: 25 });
  };

  return (
    <>
      <button
        onClick={() => { setOpen(true); setStep('province'); setTempProvince(province || ''); }}
        className="relative flex items-center gap-1.5 px-3 h-9 bg-[#2d2a26] rounded-xl flex-shrink-0"
        title={label}
      >
        <MapPin className={`w-4 h-4 ${province || city ? 'text-[#c4a77d]' : 'text-[#6b6560]'}`} />
        {(province || city) ? (
          <span className="text-xs text-[#c4a77d] max-w-[80px] truncate">{city || province}</span>
        ) : (
          <span className="text-xs text-[#6b6560]">Lokalizacja</span>
        )}
        {(province || city) && (
          <span
            onClick={handleClear}
            className="w-4 h-4 bg-[#c23a3a] rounded-full flex items-center justify-center ml-0.5"
          >
            <X className="w-2.5 h-2.5 text-white" />
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[#1a1a1a] border-[#3d3a35] max-w-sm p-0 max-h-[80vh] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#3d3a35] flex items-center justify-between">
            <h3 className="text-[#f5f0e8] font-semibold">
              {step === 'province' ? 'Wybierz województwo' : step === 'city' ? tempProvince : 'Promień wyszukiwania'}
            </h3>
            {step !== 'province' && (
              <button onClick={() => setStep(step === 'radius' ? 'city' : 'province')} className="text-xs text-[#c4a77d]">
                ← Wróć
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1">
            {step === 'province' && (
              <>
                <button
                  onClick={() => { onChange({ province: '', city: '', radius: 25 }); setOpen(false); }}
                  className="w-full text-left px-4 py-3 text-[#c4a77d] border-b border-[#3d3a35] hover:bg-[#2d2a26] transition-colors text-sm font-medium"
                >
                  📍 Cała Polska
                </button>
                {PROVINCES.map(p => (
                  <button
                    key={p}
                    onClick={() => handleProvinceSelect(p)}
                    className={`w-full text-left px-4 py-3 text-sm border-b border-[#3d3a35]/50 hover:bg-[#2d2a26] transition-colors ${
                      p === province ? 'text-[#c4a77d] font-medium' : 'text-[#f5f0e8]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </>
            )}

            {step === 'city' && (
              <>
                <button
                  onClick={() => handleCitySelect('')}
                  className="w-full text-left px-4 py-3 text-[#c4a77d] border-b border-[#3d3a35] hover:bg-[#2d2a26] transition-colors text-sm font-medium"
                >
                  Całe województwo {tempProvince}
                </button>
                {(CITIES_BY_PROVINCE[tempProvince] || []).map(c => (
                  <button
                    key={c}
                    onClick={() => handleCitySelect(c)}
                    className={`w-full text-left px-4 py-3 text-sm border-b border-[#3d3a35]/50 hover:bg-[#2d2a26] transition-colors ${
                      c === city ? 'text-[#c4a77d] font-medium' : 'text-[#f5f0e8]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </>
            )}

            {step === 'radius' && (
              <div className="p-4 space-y-3">
                <p className="text-[#8b8580] text-sm mb-4">Pokaż ogłoszenia w odległości do:</p>
                {RADIUS_OPTIONS.map(r => (
                  <button
                    key={r}
                    onClick={() => handleRadiusSelect(r)}
                    className={`w-full py-3 rounded-xl text-sm font-semibold transition-all ${
                      (radius || 25) === r
                        ? 'bg-[#c4a77d] text-[#1a1a1a]'
                        : 'bg-[#2d2a26] text-[#f5f0e8] hover:bg-[#3d3a35]'
                    }`}
                  >
                    {r} km
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}