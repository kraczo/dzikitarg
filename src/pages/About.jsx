import { prototypeSite } from '@/lib/productPath';
import EditorialPage from '../components/storefront/EditorialPage';
import React from 'react';

const sections = [
  {
    title: 'dzikitarg.pl – marketplace polskiego rękodzieła i sztuki',
    body: [
      'Stworzyliśmy dzikitarg.pl z prostej potrzeby – stworzenia miejsca, w którym można znaleźć, kupić i odkrywać wyjątkowe rzeczy tworzone przez ludzi, a nie masową produkcję.',
      'To marketplace poświęcony wyłącznie polskiemu rękodziełu, sztuce i twórczości niezależnych artystów.',
      'Znajdziesz tutaj między innymi ceramikę, obrazy, grafiki, fotografie, druk, rzeźbę, ręcznie wykonywane przedmioty, meble, lampy, biżuterię i inne autorskie prace.',
    ],
  },
  {
    title: 'Dla ludzi, którzy coś tworzą',
    body: [
      'dzikitarg.pl jest miejscem zarówno dla profesjonalnych artystów i rzemieślników, jak i dla niezależnych twórców, którzy tworzą z pasji.',
      'Chcemy, aby dobry produkt nie ginął wśród tysięcy przypadkowych ofert.',
      'Tutaj twórca jest równie ważny jak jego dzieło.',
      'Każdy produkt ma swojego autora, swoją historię i swój charakter.',
    ],
  },
  {
    title: 'Nie jesteśmy kolejnym sklepem z masową produkcją',
    body: [
      'dzikitarg.pl nie jest platformą dla wszystkiego.',
      'Nie chcemy konkurować ilością produktów. Chcemy budować miejsce, w którym liczy się pomysł, wykonanie, oryginalność i człowiek stojący za produktem.',
      'Dlatego skupiamy się na rękodziele, sztuce i przedmiotach tworzonych przez polskich twórców.',
    ],
  },
  {
    title: 'Kupujesz od twórcy',
    body: [
      'dzikitarg.pl łączy twórców z osobami, które szukają rzeczy wyjątkowych.',
      'Kupując tutaj, wspierasz konkretną osobę i jej pracę.',
      'Może to być ceramik, malarz, fotograf, stolarz, rzemieślnik, projektant biżuterii czy artysta tworzący w swoim małym studio.',
      'To nie jest anonimowy produkt z taśmy. Za każdym przedmiotem stoi człowiek.',
    ],
  },
  {
    title: 'Tworzymy to razem',
    body: [
      'dzikitarg.pl jest miejscem dla ludzi, którzy tworzą, oraz dla tych, którzy chcą otaczać się rzeczami z charakterem.',
      'Jeżeli jesteś twórcą – możesz tutaj pokazać swoją pracę.',
      'Jeżeli szukasz czegoś wyjątkowego – możesz tutaj znaleźć przedmiot, którego nie zobaczysz w każdym sklepie.',
    ],
  },
];

export default function About() {
  if (prototypeSite) return <EditorialPage sections={sections}/>;
  return (
    <div className="min-h-screen bg-[#1a1a1a] text-[#f5f0e8] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[#f5f0e8]">O nas</h1>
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
              </div>
            </section>
          ))}

          <section className="pt-4 border-t border-[#3d3a35]">
            <p className="text-center text-lg font-semibold text-[#f5f0e8]">
              dzikitarg.pl – polskie rękodzieło i sztuka w jednym miejscu.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}