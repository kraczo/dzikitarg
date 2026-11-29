import { prototypeSite } from '@/lib/productPath';
import EditorialPage from '../components/storefront/EditorialPage';
import React from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { createPageUrl } from '../utils';

const sections = [
  {
    title: 'Masz coś własnego do pokazania? Pokaż to na dzikitarg.pl.',
    body: [
      'dzikitarg.pl to marketplace stworzony wyłącznie dla rękodzieła, sztuki i autorskiej twórczości.',
      'Jeżeli tworzysz ceramikę, malujesz, fotografujesz, robisz meble, lampy, biżuterię, grafiki, rzeźby lub inne rzeczy własnymi rękami – możesz stworzyć tutaj swoje miejsce i sprzedawać swoje prace.',
    ],
  },
  {
    title: 'Dlaczego dzikitarg.pl?',
    body: [
      'Nie chcemy być kolejną platformą, na której rękodzieło jest tylko jedną z wielu kategorii.',
      'Na dzikitarg.pl rękodzieło jest w centrum uwagi.',
      'Nie konkurujesz tutaj z masową produkcją, przypadkowymi produktami i wielkimi sklepami. Twoja praca znajduje się wśród innych dzieł i produktów tworzonych przez niezależnych twórców.',
    ],
  },
  {
    title: 'Ty tworzysz. My dajemy Ci miejsce.',
    body: ['dzikitarg.pl pozwala Ci zaprezentować swoje produkty w jednym miejscu. Możesz:'],
    list: [
      'stworzyć profil twórcy',
      'dodawać własne produkty',
      'prezentować zdjęcia swoich prac',
      'opisywać swoje produkty i swoją twórczość',
      'budować swoją markę',
      'docierać do osób zainteresowanych rękodziełem i sztuką',
    ],
  },
  {
    title: 'Dla kogo jest dzikitarg.pl?',
    body: ['Zapraszamy między innymi:'],
    groups: [
      { name: 'Artystów', desc: 'malarzy, grafików, fotografów, ilustratorów i rzeźbiarzy.' },
      { name: 'Rzemieślników', desc: 'ceramików, stolarzy, metaloplastyków i innych twórców.' },
      { name: 'Projektantów', desc: 'tworzących meble, lampy, dekoracje, biżuterię i przedmioty użytkowe.' },
      { name: 'Niezależnych twórców', desc: 'którzy tworzą własne produkty i chcą dotrzeć z nimi do większej liczby odbiorców.' },
    ],
  },
  {
    title: 'Twój profil to Twoje miejsce',
    body: [
      'Chcemy, żeby klient nie widział tylko produktu.',
      'Chcemy, żeby mógł zobaczyć kto go stworzył.',
      'Dlatego profil twórcy jest ważną częścią dzikitarg.pl. Możesz opowiedzieć o sobie, swojej pracowni, inspiracjach i sposobie tworzenia.',
      'Bo często właśnie historia stojąca za przedmiotem sprawia, że chcemy go mieć.',
    ],
  },
  {
    title: 'Nie musisz być wielką pracownią',
    body: [
      'Nie musisz mieć firmy zatrudniającej dziesięć osób ani własnego sklepu internetowego.',
      'Możesz tworzyć w swojej pracowni, garażu, domu czy małym studio.',
      'Liczy się przede wszystkim to, co tworzysz.',
    ],
  },
  {
    title: 'Zasada jest prosta',
    body: [
      'Tworzysz samodzielnie → możesz sprzedawać na dzikitarg.pl.',
      'Produkty powinny być własną twórczością, rękodziełem, sztuką lub autorskim projektem zgodnym z zasadami dzikitarg.pl.',
      'Nie chcemy zamieniać platformy w kolejny ogólny marketplace.',
      'Chcemy stworzyć miejsce, do którego ludzie będą przychodzić właśnie wtedy, gdy szukają czegoś wyjątkowego i stworzonego przez człowieka.',
    ],
  },
];

export default function ForCreators() {
  if (prototypeSite) return <EditorialPage sections={sections} creators/>;
  return (
    <div className="min-h-screen bg-[#1a1a1a] text-[#f5f0e8] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[#f5f0e8]">Dla twórców</h1>
          <div className="mt-4 w-16 h-0.5 bg-[#c4a77d] mx-auto" />
        </header>

        <article className="space-y-12">
          {sections.map((section, idx) => (
            <section key={idx}>
              <h2 className="text-2xl font-bold text-[#c4a77d] mb-4">{section.title}</h2>
              <div className="space-y-3 text-[#b5afa8] leading-relaxed text-[15px]">
                {section.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {section.list && (
                  <ul className="space-y-2 mt-3">
                    {section.list.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#c4a77d] mt-1.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {section.groups && (
                  <div className="space-y-3 mt-3">
                    {section.groups.map((g, i) => (
                      <div key={i}>
                        <span className="text-[#f5f0e8] font-semibold">{g.name}</span>
                        <span className="text-[#b5afa8]"> – {g.desc}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ))}

          <section className="text-center pt-6 border-t border-[#3d3a35]">
            <h3 className="text-2xl font-bold text-[#c4a77d] mb-3">Dołącz do dzikitarg.pl</h3>
            <p className="text-[#b5afa8] mb-1">Pokaż swoją pracę.</p>
            <p className="text-[#b5afa8] mb-1">Opowiedz swoją historię.</p>
            <p className="text-[#b5afa8] mb-6">Znajdź ludzi, którzy docenią to, co tworzysz.</p>
            <Link
              to={createPageUrl('CreateItem')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#c23a3a] text-white font-semibold hover:bg-[#a82f2f] transition-colors"
            >
              <PlusCircle className="w-5 h-5" />
              Dodaj swoją pracę
            </Link>
            <p className="mt-8 text-lg font-semibold text-[#f5f0e8]">
              dzikitarg.pl – miejsce dla polskich twórców.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}