import React from 'react';
import { NavLink, Link } from 'react-router-dom';

const help = {
  Help: ['Pomoc', 'i kontakt'],
  ShippingPayments: ['Wysyłka', 'i płatności'],
  ReturnsComplaints: ['Zwroty', 'i reklamacje'],
};
const documents = {
  Terms: ['Regulamin', 'serwisu'],
  SellerTerms: ['Regulamin', 'sprzedającego'],
  PrivacyPolicy: ['Polityka', 'prywatności'],
  CookiePolicy: ['Polityka plików', 'cookies'],
};
export const readingTitles = Object.fromEntries(Object.entries({...help,...documents}).map(([id, words])=>[id,words.join(' ')]));

export function ReadingHeader({name}) {
  const group = help[name] ? help : documents;
  const [title, accent] = group[name];
  return <header className={'reading-header' + (help[name] ? ' illustrated' : '')}>
    <div className="reading-heading"><h1>{title} <em>{accent}</em></h1></div>
    {help[name] && <img src={'/brand/pracownie/' + (name === 'Help' ? 'swiatlo.webp' : 'patera.webp')} alt="" />}
    <nav aria-label={help[name] ? 'Centrum pomocy' : 'Dokumenty serwisu'}>
      {Object.keys(group).map(id=><NavLink key={id} to={'/'+id}>{readingTitles[id]}</NavLink>)}
    </nav>
  </header>;
}

function inlineText(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part,i)=>{
    if (!part.startsWith('**')) return part;
    const words = part.slice(2,-2);
    const target = {'Regulamin dzikitarg.pl':'Terms','Wysyłka i płatności':'ShippingPayments','Zwroty i reklamacje':'ReturnsComplaints'}[words];
    return target ? <Link key={i} to={'/'+target}>{words}</Link> : <strong key={i}>{words}</strong>;
  });
}

function Paragraphs({text}) {
  return text.split(/\n\s*\n/).map((block,i)=>{
    const lines=block.split('\n');
    if (lines.every(line=>line.startsWith('* '))) return <ul key={i}>{lines.map(line=><li key={line}>{inlineText(line.slice(2))}</li>)}</ul>;
    return <p key={i}>{inlineText(block)}</p>;
  });
}

export function SupportGuide({sections}) {
  return <main className="support-guide">
    <nav className="guide-index" aria-label="Treść artykułu"><h2>Na tej stronie</h2>
      {sections.map((section,i)=><a key={section.title} href={'#temat-'+(i+1)}>{section.title}</a>)}
    </nav>
    <article>{sections.map((section,i)=><section key={section.title} id={'temat-'+(i+1)}>
      <h2>{section.title}</h2><Paragraphs text={section.body}/>
    </section>)}</article>
  </main>;
}

export function SupportQuestions({questions}) {
  return <main className="support-guide">
    <aside className="guide-index"><h2>Kontakt</h2><p>Masz pytanie dotyczące zakupu, sprzedaży lub dostępności przedmiotów?</p><p>Szukasz wyjątkowych rzeczy z drugiej ręki, staroci, dekoracji, mebli lub unikalnych znalezisk? Zapraszamy.</p><a href="mailto:bierzto@gmail.com">bierzto@gmail.com</a></aside>
    <article><h2>Najczęstsze pytania</h2>{questions.map(({q,a})=><details className="guide-question" key={q}>
      <summary>{q}</summary><Paragraphs text={a}/>
    </details>)}<p>Jeżeli nie znalazłeś tutaj odpowiedzi, <a href="mailto:bierzto@gmail.com">skontaktuj się z nami</a>. Chętnie pomożemy.</p></article>
  </main>;
}
