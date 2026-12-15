export function normalizeWords(text) {
  return (text || '').toLocaleLowerCase('pl').normalize('NFC').replace(/[^\p{L}\d]+/gu,' ').trim();
}
export function shingles(text) {
  const words = normalizeWords(text).split(' ');
  return new Set(words.slice(2).map((w,i)=>words[i]+' '+words[i+1]+' '+w));
}
export function overlap(a,b) {
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const word of a) if (b.has(word)) common++;
  return 2*common/(a.size+b.size);
}
export function similarCopy(a,b) {
  return a.size>=5 && b.size>=5 && overlap(a,b)>=0.72;
}
