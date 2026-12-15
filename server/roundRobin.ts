function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

// Pick a different starting point on each visit. A coprime step means every
// position gets a turn before we repeat, even for an uneven number of studios.
function cycle<T>(values: T[], visit: number): T[] {
  const size = values.length;
  if (!visit || size < 2) return values;
  // Start roughly a third of the way along, so visit three does not just
  // repeat the first screen with one tile moved.
  let step = Math.max(1, Math.round(size * 0.38));
  while (gcd(size, step) !== 1) step++;
  const start = (visit * step) % size;
  return values.slice(start).concat(values.slice(0, start));
}

// Interleave studios. Without a visit number the server keeps its stable order.
export function roundRobin<T>(items: T[], seller: (item: T) => string, visit = 0): T[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = seller(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  let queues = cycle([...groups.values()], visit).map(group => cycle(group, visit));
  const out: T[] = [];
  for (let i = 0; queues.length; i++) {
    for (const group of queues) out.push(group[i]);
    queues = queues.filter(group => i + 1 < group.length);
  }
  return out;
}
