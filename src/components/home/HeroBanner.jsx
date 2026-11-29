import React from 'react';

const BANNER_IMAGE = '/brand/hero.jpg';

export default function HeroBanner() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#3d3a35] shadow-xl shadow-black/30">
      <img
        src={BANNER_IMAGE}
        alt="dzikitarg.pl — Znajdź coś swojego. Wyjątkowe rzeczy od niezależnych twórców."
        className="w-full h-auto block"
      />
    </section>
  );
}
