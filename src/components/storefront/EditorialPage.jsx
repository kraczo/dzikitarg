import { aboutFacts } from '../../../server/knowledge';
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function EditorialPage({sections, creators = false}) {
  const [intro,...chapters] = sections;
  const action = creators ? '/CreateItem' : '/pracownie/';
  const label = creators ? 'Dodaj swoją pracę' : 'Poznaj twórców';
  return <main className="editorial-page">
    <section className="story-cover">
      <div className="story-lead">
        <small>{creators ? 'Dla twórców' : 'O nas'}</small>
        <h1>{creators ? <>Pokaż swoją<br/><em>pracę.</em></> : <>Prosto z<br/><em>pracowni.</em></>}</h1>
        <p>{creators ? intro.body[0] : intro.body[1]}</p>
        <Link className="story-action" to={action}>{label}<ArrowUpRight size={18}/></Link>
      </div>
      <img src={'/brand/pracownie/'+(creators ? 'patera.webp' : 'swiatlo.webp')}
        alt={creators ? 'Ręcznie formowana ceramiczna patera w dłoniach twórcy' : 'Lampa z pracowni rękodzieła'} fetchPriority="high"/>
    </section>
    <article className="story-chapters">
      {[intro,...chapters].map(section=><section className="story-chapter" key={section.title}>
        <h2>{section.title}</h2><div>{section.body.filter(p=>p!==intro.body[creators ? 0 : 1]).map(p=><p key={p}>{p}</p>)}
          {section.list && <ul>{section.list.map(item=><li key={item}>{item}</li>)}</ul>}
          {section.groups && <dl>{section.groups.map(g=><div key={g.name}><dt>{g.name}</dt><dd>{g.desc}</dd></div>)}</dl>}
        </div>
      </section>)}
      {!creators && <>{aboutFacts.map(([heading,text])=><section key={heading} className="story-chapter"><h2>{heading}</h2><div><p>{text}</p></div></section>)}<Link className="story-action" to="/poradniki/">Poradniki dla kupujących →</Link></>}
      {creators && <section className="story-close"><div><h2>Dołącz do dzikitarg.pl</h2><p>Opowiedz swoją historię. Znajdź ludzi, którzy docenią to, co tworzysz.</p></div><Link className="story-action" to={action}>{label}<ArrowUpRight size={18}/></Link></section>}
    </article>
  </main>;
}
