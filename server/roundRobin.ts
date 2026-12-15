// Interleave studios without changing the order within each studio.
export function roundRobin<T>(items: T[], seller: (item: T) => string): T[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = seller(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  const out: T[] = [];
  for (let i = 0; groups.size; i++) {
    for (const [key, group] of groups) {
      out.push(group[i]);
      if (i + 1 === group.length) groups.delete(key);
    }
  }
  return out;
}
