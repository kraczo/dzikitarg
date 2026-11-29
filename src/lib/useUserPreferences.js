// Tracks user behavior (searches, category clicks, viewed items) and computes preferences

const STORAGE_KEY = 'zreki_prefs';
const MAX_ENTRIES = 50;

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

// Increment score for a key in a sub-object
function increment(obj, key, amount = 1) {
  if (!key) return obj;
  return { ...obj, [key]: (obj[key] || 0) + amount };
}

export function trackSearch(query) {
  if (!query || query.length < 2) return;
  const data = load();
  const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const keywords = data.keywords || {};
  words.forEach(w => { keywords[w] = (keywords[w] || 0) + 1; });
  // Trim to MAX_ENTRIES most popular
  const trimmed = Object.entries(keywords)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_ENTRIES)
    .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});
  save({ ...data, keywords: trimmed });
}

export function trackCategory(category) {
  if (!category) return;
  const data = load();
  save({ ...data, categories: increment(data.categories || {}, category) });
}

export function trackItem(item) {
  if (!item) return;
  const data = load();
  save({
    ...data,
    categories: increment(data.categories || {}, item.category),
    styles: increment(data.styles || {}, item.style),
    eras: increment(data.eras || {}, item.era),
  });
}

// Returns a score 0-100 for how much an item matches user preferences
export function scoreItem(item, prefs) {
  if (!prefs) return 0;
  let score = 0;

  // Category match
  const catScore = (prefs.categories || {})[item.category] || 0;
  score += catScore * 5;

  // Style match
  const styleScore = (prefs.styles || {})[item.style] || 0;
  score += styleScore * 4;

  // Era match
  const eraScore = (prefs.eras || {})[item.era] || 0;
  score += eraScore * 3;

  // Keyword match in title/description
  const keywords = prefs.keywords || {};
  const text = `${item.title} ${item.description || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
  Object.entries(keywords).forEach(([kw, count]) => {
    if (text.includes(kw)) score += count * 2;
  });

  return score;
}

export function getPreferences() {
  return load();
}

export function hasPreferences() {
  const data = load();
  const hasCats = Object.keys(data.categories || {}).length > 0;
  const hasKws = Object.keys(data.keywords || {}).length > 0;
  return hasCats || hasKws;
}