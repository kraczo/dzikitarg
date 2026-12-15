import React from 'react';
import {Link} from 'react-router-dom';
import {articles,hub} from '../../server/knowledge';
import {useSeoMeta} from '@/lib/useSeoMeta';
import './knowledge.css';

export default function Knowledge({page}) {
  const overview=page===hub;
  useSeoMeta({title:page.name,description:page.description,canonicalPath:page.path,type:overview?'website':'article'});
  return <main className="dt-guide">
    {!overview && <Link to={hub.path}>← Wszystkie poradniki</Link>}
    <h1>{page.name}</h1><p className="dt-lead">{page.description}</p>
    {overview ? articles.map((a,i)=><Link className="dt-cover" key={a.path} to={a.path}>
      <span>0{i+1}</span><div><h2>{a.name}</h2><p>{a.description}</p></div><span aria-hidden="true">↗</span>
    </Link>) : page.sections.map(([title,text])=><section key={title}><h2>{title}</h2><p>{text}</p></section>)}
    <nav aria-label="Zobacz też">{page.related.map(a=><Link key={a.path} to={a.path}>{a.name} →</Link>)}</nav>
  </main>;
}
