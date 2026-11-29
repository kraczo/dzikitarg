// Approximate coordinates for Polish cities
export const CITY_COORDS = {
  // Dolnośląskie
  'Wrocław': { lat: 51.107, lng: 17.038 }, 'Wałbrzych': { lat: 50.784, lng: 16.284 }, 'Legnica': { lat: 51.207, lng: 16.156 },
  'Jelenia Góra': { lat: 50.904, lng: 15.729 }, 'Lubin': { lat: 51.401, lng: 16.203 }, 'Głogów': { lat: 51.666, lng: 16.084 },
  'Świdnica': { lat: 50.847, lng: 16.487 }, 'Bolesławiec': { lat: 51.263, lng: 15.566 }, 'Dzierżoniów': { lat: 50.729, lng: 16.652 },
  'Kłodzko': { lat: 50.436, lng: 16.657 }, 'Oleśnica': { lat: 51.209, lng: 17.381 }, 'Polkowice': { lat: 51.506, lng: 16.074 },
  'Zgorzelec': { lat: 51.154, lng: 15.006 }, 'Oława': { lat: 50.946, lng: 17.287 }, 'Strzelin': { lat: 50.783, lng: 17.054 },
  'Trzebnica': { lat: 51.311, lng: 17.063 }, 'Jawor': { lat: 51.058, lng: 16.199 }, 'Złotoryja': { lat: 51.126, lng: 15.918 },
  'Góra': { lat: 51.669, lng: 16.539 }, 'Milicz': { lat: 51.532, lng: 17.287 },
  // Kujawsko-Pomorskie
  'Bydgoszcz': { lat: 53.123, lng: 18.008 }, 'Toruń': { lat: 53.014, lng: 18.611 }, 'Włocławek': { lat: 52.648, lng: 19.067 },
  'Grudziądz': { lat: 53.484, lng: 18.753 }, 'Inowrocław': { lat: 52.799, lng: 18.259 }, 'Brodnica': { lat: 53.259, lng: 19.393 },
  'Świecie': { lat: 53.414, lng: 18.435 }, 'Chełmno': { lat: 53.348, lng: 18.427 }, 'Nakło nad Notecią': { lat: 53.141, lng: 17.597 },
  'Mogilno': { lat: 52.659, lng: 17.961 }, 'Rypin': { lat: 53.063, lng: 19.545 }, 'Lipno': { lat: 52.845, lng: 19.162 },
  'Aleksandrów Kujawski': { lat: 52.876, lng: 18.694 }, 'Golub-Dobrzyń': { lat: 53.117, lng: 19.047 },
  'Sępólno Krajeńskie': { lat: 53.457, lng: 17.532 }, 'Żnin': { lat: 52.849, lng: 17.723 }, 'Tuchola': { lat: 53.591, lng: 17.861 }, 'Wąbrzeźno': { lat: 53.281, lng: 18.957 },
  // Lubelskie
  'Lublin': { lat: 51.247, lng: 22.568 }, 'Zamość': { lat: 50.724, lng: 23.252 }, 'Chełm': { lat: 51.143, lng: 23.472 },
  'Biała Podlaska': { lat: 52.034, lng: 23.116 }, 'Puławy': { lat: 51.416, lng: 21.969 }, 'Świdnik': { lat: 51.223, lng: 22.694 },
  'Kraśnik': { lat: 50.924, lng: 22.228 }, 'Hrubieszów': { lat: 50.808, lng: 23.891 }, 'Tomaszów Lubelski': { lat: 50.447, lng: 23.421 },
  'Biłgoraj': { lat: 50.543, lng: 22.72 }, 'Radzyń Podlaski': { lat: 51.784, lng: 22.619 }, 'Łuków': { lat: 51.929, lng: 22.381 },
  'Opole Lubelskie': { lat: 51.146, lng: 21.963 }, 'Janów Lubelski': { lat: 50.711, lng: 22.414 }, 'Włodawa': { lat: 51.548, lng: 23.567 },
  'Ryki': { lat: 51.625, lng: 21.938 }, 'Parczew': { lat: 51.637, lng: 22.897 }, 'Lubartów': { lat: 51.46, lng: 22.601 },
  // Lubuskie
  'Zielona Góra': { lat: 51.935, lng: 15.506 }, 'Gorzów Wielkopolski': { lat: 52.733, lng: 15.238 }, 'Nowa Sól': { lat: 51.804, lng: 15.719 },
  'Żagań': { lat: 51.618, lng: 15.317 }, 'Żary': { lat: 51.642, lng: 15.131 }, 'Słubice': { lat: 52.352, lng: 14.566 },
  'Międzyrzecz': { lat: 52.443, lng: 15.573 }, 'Sulęcin': { lat: 52.444, lng: 15.104 }, 'Świebodzin': { lat: 52.247, lng: 15.533 },
  'Wschowa': { lat: 51.802, lng: 16.309 }, 'Krosno Odrzańskie': { lat: 52.055, lng: 15.1 }, 'Gubin': { lat: 51.947, lng: 14.714 },
  // Łódzkie
  'Łódź': { lat: 51.759, lng: 19.457 }, 'Piotrków Trybunalski': { lat: 51.405, lng: 19.702 }, 'Tomaszów Mazowiecki': { lat: 51.527, lng: 20.012 },
  'Radomsko': { lat: 51.068, lng: 19.448 }, 'Bełchatów': { lat: 51.361, lng: 19.361 }, 'Skierniewice': { lat: 51.958, lng: 20.161 },
  'Sieradz': { lat: 51.596, lng: 18.73 }, 'Zduńska Wola': { lat: 51.601, lng: 18.938 }, 'Zgierz': { lat: 51.856, lng: 19.41 },
  'Pabianice': { lat: 51.665, lng: 19.353 }, 'Kutno': { lat: 52.231, lng: 19.359 }, 'Łęczyca': { lat: 52.059, lng: 19.197 },
  'Wieluń': { lat: 51.22, lng: 18.567 }, 'Rawa Mazowiecka': { lat: 51.766, lng: 20.254 }, 'Łowicz': { lat: 52.106, lng: 19.941 },
  'Opoczno': { lat: 51.376, lng: 20.283 }, 'Wieruszów': { lat: 51.298, lng: 18.157 }, 'Poddębice': { lat: 51.889, lng: 18.96 },
  // Małopolskie
  'Kraków': { lat: 50.062, lng: 19.937 }, 'Tarnów': { lat: 50.013, lng: 20.986 }, 'Nowy Sącz': { lat: 49.624, lng: 20.692 },
  'Oświęcim': { lat: 50.035, lng: 19.212 }, 'Chrzanów': { lat: 50.136, lng: 19.405 }, 'Olkusz': { lat: 50.277, lng: 19.567 },
  'Nowy Targ': { lat: 49.477, lng: 20.033 }, 'Zakopane': { lat: 49.299, lng: 19.949 }, 'Bochnia': { lat: 49.972, lng: 20.431 },
  'Gorlice': { lat: 49.655, lng: 21.16 }, 'Wadowice': { lat: 49.883, lng: 19.497 }, 'Limanowa': { lat: 49.706, lng: 20.425 },
  'Myślenice': { lat: 49.834, lng: 19.942 }, 'Proszowice': { lat: 50.192, lng: 20.296 }, 'Miechów': { lat: 50.357, lng: 20.028 },
  'Dąbrowa Tarnowska': { lat: 50.168, lng: 20.995 }, 'Brzesko': { lat: 49.973, lng: 20.606 }, 'Krynica-Zdrój': { lat: 49.421, lng: 20.958 },
  'Sucha Beskidzka': { lat: 49.744, lng: 19.597 }, 'Wieliczka': { lat: 49.989, lng: 20.064 },
  // Mazowieckie
  'Warszawa': { lat: 52.237, lng: 21.017 }, 'Radom': { lat: 51.403, lng: 21.146 }, 'Płock': { lat: 52.547, lng: 19.707 },
  'Siedlce': { lat: 52.167, lng: 22.288 }, 'Pruszków': { lat: 52.171, lng: 20.798 }, 'Legionowo': { lat: 52.404, lng: 20.921 },
  'Ostrołęka': { lat: 53.082, lng: 21.574 }, 'Ostrów Mazowiecka': { lat: 52.797, lng: 21.897 }, 'Grodzisk Mazowiecki': { lat: 52.107, lng: 20.632 },
  'Nowy Dwór Mazowiecki': { lat: 52.431, lng: 20.695 }, 'Żyrardów': { lat: 52.047, lng: 20.443 }, 'Mińsk Mazowiecki': { lat: 52.179, lng: 21.578 },
  'Wołomin': { lat: 52.343, lng: 21.238 }, 'Piaseczno': { lat: 52.071, lng: 21.025 }, 'Garwolin': { lat: 51.906, lng: 21.614 },
  'Ciechanów': { lat: 52.882, lng: 20.621 }, 'Mława': { lat: 53.114, lng: 20.382 }, 'Przasnysz': { lat: 53.014, lng: 20.88 },
  'Pułtusk': { lat: 52.701, lng: 21.083 }, 'Żuromin': { lat: 53.068, lng: 19.906 }, 'Sochaczew': { lat: 52.228, lng: 20.233 },
  'Kozienice': { lat: 51.583, lng: 21.558 }, 'Zwoleń': { lat: 51.361, lng: 21.578 }, 'Lipsko': { lat: 51.161, lng: 21.659 },
  'Szydłowiec': { lat: 51.228, lng: 20.859 }, 'Białobrzegi': { lat: 51.657, lng: 20.944 }, 'Góra Kalwaria': { lat: 51.978, lng: 21.214 },
  'Sokołów Podlaski': { lat: 52.406, lng: 22.244 }, 'Węgrów': { lat: 52.402, lng: 22.013 },
  // Opolskie
  'Opole': { lat: 50.671, lng: 17.922 }, 'Kędzierzyn-Koźle': { lat: 50.348, lng: 18.217 }, 'Nysa': { lat: 50.474, lng: 17.331 },
  'Brzeg': { lat: 50.863, lng: 17.462 }, 'Kluczbork': { lat: 50.976, lng: 18.215 }, 'Namysłów': { lat: 51.079, lng: 17.724 },
  'Głubczyce': { lat: 50.204, lng: 17.828 }, 'Prudnik': { lat: 50.322, lng: 17.579 }, 'Strzelce Opolskie': { lat: 50.514, lng: 18.303 },
  'Krapkowice': { lat: 50.479, lng: 17.966 }, 'Olesno': { lat: 50.876, lng: 18.424 },
  // Podkarpackie
  'Rzeszów': { lat: 50.041, lng: 22.004 }, 'Przemyśl': { lat: 49.784, lng: 22.767 }, 'Stalowa Wola': { lat: 50.583, lng: 22.053 },
  'Mielec': { lat: 50.287, lng: 21.421 }, 'Tarnobrzeg': { lat: 50.574, lng: 21.681 }, 'Krosno': { lat: 49.689, lng: 21.771 },
  'Sanok': { lat: 49.558, lng: 22.206 }, 'Jarosław': { lat: 50.015, lng: 22.675 }, 'Dębica': { lat: 50.051, lng: 21.412 },
  'Nisko': { lat: 50.519, lng: 22.139 }, 'Leżajsk': { lat: 50.261, lng: 22.422 }, 'Ropczyce': { lat: 50.056, lng: 21.621 },
  'Łańcut': { lat: 50.069, lng: 22.228 }, 'Jasło': { lat: 49.746, lng: 21.473 }, 'Strzyżów': { lat: 49.879, lng: 21.8 },
  'Brzozów': { lat: 49.697, lng: 22.017 }, 'Ustrzyki Dolne': { lat: 49.432, lng: 22.594 }, 'Lesko': { lat: 49.469, lng: 22.332 },
  'Lubaczów': { lat: 50.154, lng: 23.127 }, 'Przeworsk': { lat: 50.059, lng: 22.494 },
  // Podlaskie
  'Białystok': { lat: 53.133, lng: 23.166 }, 'Łomża': { lat: 53.178, lng: 22.059 }, 'Suwałki': { lat: 54.096, lng: 22.93 },
  'Bielsk Podlaski': { lat: 52.769, lng: 23.197 }, 'Hajnówka': { lat: 52.745, lng: 23.591 }, 'Augustów': { lat: 53.844, lng: 22.982 },
  'Grajewo': { lat: 53.649, lng: 22.449 }, 'Kolno': { lat: 53.406, lng: 21.928 }, 'Zambrów': { lat: 52.988, lng: 22.242 },
  'Sokółka': { lat: 53.404, lng: 23.499 }, 'Wysokie Mazowieckie': { lat: 52.921, lng: 22.513 }, 'Siemiatycze': { lat: 52.426, lng: 22.863 },
  'Sejny': { lat: 54.118, lng: 23.346 }, 'Monki': { lat: 53.398, lng: 22.828 },
  // Pomorskie
  'Gdańsk': { lat: 54.352, lng: 18.646 }, 'Gdynia': { lat: 54.519, lng: 18.531 }, 'Sopot': { lat: 54.442, lng: 18.56 },
  'Słupsk': { lat: 54.465, lng: 17.029 }, 'Tczew': { lat: 54.1, lng: 18.794 }, 'Chojnice': { lat: 53.694, lng: 17.556 },
  'Wejherowo': { lat: 54.606, lng: 18.235 }, 'Kościerzyna': { lat: 54.122, lng: 17.985 }, 'Starogard Gdański': { lat: 53.964, lng: 18.53 },
  'Lębork': { lat: 54.54, lng: 17.746 }, 'Bytów': { lat: 54.172, lng: 17.492 }, 'Człuchów': { lat: 53.657, lng: 17.359 },
  'Pruszcz Gdański': { lat: 54.254, lng: 18.634 }, 'Malbork': { lat: 54.033, lng: 19.032 }, 'Kwidzyn': { lat: 53.737, lng: 18.93 },
  'Nowy Dwór Gdański': { lat: 54.213, lng: 19.12 }, 'Puck': { lat: 54.719, lng: 18.407 },
  // Śląskie
  'Katowice': { lat: 50.259, lng: 19.022 }, 'Częstochowa': { lat: 50.811, lng: 19.121 }, 'Sosnowiec': { lat: 50.286, lng: 19.104 },
  'Gliwice': { lat: 50.294, lng: 18.664 }, 'Zabrze': { lat: 50.325, lng: 18.786 }, 'Bytom': { lat: 50.348, lng: 18.911 },
  'Ruda Śląska': { lat: 50.261, lng: 18.856 }, 'Rybnik': { lat: 50.097, lng: 18.543 }, 'Tychy': { lat: 50.111, lng: 18.996 },
  'Dąbrowa Górnicza': { lat: 50.323, lng: 19.199 }, 'Chorzów': { lat: 50.297, lng: 18.954 }, 'Jaworzno': { lat: 50.205, lng: 19.273 },
  'Jastrzębie-Zdrój': { lat: 49.958, lng: 18.578 }, 'Mysłowice': { lat: 50.224, lng: 19.17 }, 'Siemianowice Śląskie': { lat: 50.327, lng: 19.016 },
  'Żory': { lat: 50.038, lng: 18.703 }, 'Tarnowskie Góry': { lat: 50.443, lng: 18.858 }, 'Będzin': { lat: 50.325, lng: 19.128 },
  'Cieszyn': { lat: 49.748, lng: 18.634 }, 'Pszczyna': { lat: 49.979, lng: 18.95 }, 'Racibórz': { lat: 50.093, lng: 18.219 },
  'Wodzisław Śląski': { lat: 50.001, lng: 18.46 }, 'Mikołów': { lat: 50.168, lng: 18.899 }, 'Bielsko-Biała': { lat: 49.822, lng: 19.044 },
  'Piekary Śląskie': { lat: 50.388, lng: 18.944 }, 'Zawiercie': { lat: 50.491, lng: 19.418 },
  // Świętokrzyskie
  'Kielce': { lat: 50.866, lng: 20.629 }, 'Ostrowiec Świętokrzyski': { lat: 50.932, lng: 21.383 }, 'Starachowice': { lat: 51.038, lng: 21.071 },
  'Skarżysko-Kamienna': { lat: 51.119, lng: 20.871 }, 'Końskie': { lat: 51.194, lng: 20.406 }, 'Sandomierz': { lat: 50.683, lng: 21.749 },
  'Staszów': { lat: 50.562, lng: 21.17 }, 'Jędrzejów': { lat: 50.638, lng: 20.307 }, 'Busko-Zdrój': { lat: 50.474, lng: 20.727 },
  'Pińczów': { lat: 50.524, lng: 20.531 }, 'Kazimierza Wielka': { lat: 50.261, lng: 20.489 }, 'Włoszczowa': { lat: 50.855, lng: 19.967 },
  // Warmińsko-Mazurskie
  'Olsztyn': { lat: 53.775, lng: 20.476 }, 'Elbląg': { lat: 54.156, lng: 19.404 }, 'Ełk': { lat: 53.829, lng: 22.367 },
  'Ostróda': { lat: 53.695, lng: 19.969 }, 'Iława': { lat: 53.598, lng: 19.567 }, 'Kętrzyn': { lat: 54.078, lng: 21.373 },
  'Giżycko': { lat: 54.037, lng: 21.762 }, 'Mrągowo': { lat: 53.865, lng: 21.303 }, 'Bartoszyce': { lat: 54.255, lng: 20.811 },
  'Pisz': { lat: 53.632, lng: 21.81 }, 'Szczytno': { lat: 53.563, lng: 20.983 }, 'Działdowo': { lat: 53.233, lng: 20.18 },
  'Nowe Miasto Lubawskie': { lat: 53.426, lng: 19.592 }, 'Lidzbark Warmiński': { lat: 54.129, lng: 20.581 },
  'Nidzica': { lat: 53.362, lng: 20.428 }, 'Węgorzewo': { lat: 54.213, lng: 21.737 }, 'Gołdap': { lat: 54.31, lng: 22.303 },
  // Wielkopolskie
  'Poznań': { lat: 52.406, lng: 16.925 }, 'Kalisz': { lat: 51.761, lng: 18.092 }, 'Konin': { lat: 52.222, lng: 18.251 },
  'Gniezno': { lat: 52.535, lng: 17.584 }, 'Leszno': { lat: 51.845, lng: 16.575 }, 'Piła': { lat: 53.151, lng: 16.738 },
  'Ostrów Wielkopolski': { lat: 51.653, lng: 17.808 }, 'Nowy Tomyśl': { lat: 52.318, lng: 16.13 }, 'Szamotuły': { lat: 52.611, lng: 16.584 },
  'Kościan': { lat: 52.091, lng: 16.644 }, 'Środa Wielkopolska': { lat: 52.229, lng: 17.28 }, 'Jarocin': { lat: 51.975, lng: 17.504 },
  'Turek': { lat: 51.511, lng: 18.503 }, 'Koło': { lat: 52.199, lng: 18.638 }, 'Słupca': { lat: 52.287, lng: 17.875 },
  'Pleszew': { lat: 51.897, lng: 17.789 }, 'Wągrowiec': { lat: 52.806, lng: 17.203 }, 'Złotów': { lat: 53.364, lng: 17.036 },
  'Czarnków': { lat: 52.897, lng: 16.567 }, 'Wolsztyn': { lat: 52.117, lng: 16.115 }, 'Ostrzeszów': { lat: 51.428, lng: 17.933 },
  'Kępno': { lat: 51.278, lng: 17.983 }, 'Rawicz': { lat: 51.607, lng: 16.861 }, 'Gostyń': { lat: 51.879, lng: 17.01 },
  // Zachodniopomorskie
  'Szczecin': { lat: 53.429, lng: 14.553 }, 'Koszalin': { lat: 54.193, lng: 16.171 }, 'Kołobrzeg': { lat: 54.177, lng: 15.576 },
  'Stargard': { lat: 53.337, lng: 15.048 }, 'Świnoujście': { lat: 53.91, lng: 14.248 }, 'Goleniów': { lat: 53.563, lng: 14.824 },
  'Police': { lat: 53.551, lng: 14.568 }, 'Gryfino': { lat: 53.253, lng: 14.489 }, 'Gryfice': { lat: 53.921, lng: 15.197 },
  'Kamień Pomorski': { lat: 53.972, lng: 14.772 }, 'Myślibórz': { lat: 52.927, lng: 14.87 }, 'Choszczno': { lat: 53.167, lng: 15.426 },
  'Łobez': { lat: 53.641, lng: 15.616 }, 'Świdwin': { lat: 53.776, lng: 15.775 }, 'Wałcz': { lat: 53.268, lng: 16.467 },
  'Drawsko Pomorskie': { lat: 53.534, lng: 15.803 }, 'Pyrzyce': { lat: 53.14, lng: 14.879 }, 'Białogard': { lat: 54.002, lng: 15.988 },
};

export function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}