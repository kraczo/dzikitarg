import React from 'react';
import { Star, Shield, Leaf } from 'lucide-react';

const props = [
  { icon: Star, title: 'Ręcznie wykonane', desc: 'Każdy produkt tworzony jest z pasją i dbałością o detale.' },
  { icon: Shield, title: 'Wspierasz twórców', desc: 'Kupując bezpośrednio wspierasz niezależnych artystów i rzemieślników.' },
  { icon: Leaf, title: 'Unikalne produkty', desc: 'Niepowtarzalne przedmioty, których nie znajdziesz nigdzie indziej.' },
];

export default function ValueProps() {
  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-6 py-10 border-y border-[#3d3a35]">
      {props.map((p) => {
        const Icon = p.icon;
        return (
          <div key={p.title} className="flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full border border-[#c4a77d]/40 flex items-center justify-center">
              <Icon className="w-5 h-5 text-[#c4a77d]" />
            </div>
            <h3 className="text-[#f5f0e8] font-bold text-sm">{p.title}</h3>
            <p className="text-[#6b6560] text-xs max-w-xs leading-relaxed">{p.desc}</p>
          </div>
        );
      })}
    </section>
  );
}