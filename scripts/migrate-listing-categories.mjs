import fs from 'node:fs/promises';
import { Client } from 'pg';
import { listingCategories } from '../build/server/listingCategories.js';

const [mode, planFile] = process.argv.slice(2);
if (!['check', 'apply', 'rollback'].includes(mode) || !planFile) {
  throw new Error('Usage: node -r dotenv/config scripts/migrate-listing-categories.mjs check|apply|rollback PLAN.json');
}
const plan = JSON.parse(await fs.readFile(planFile, 'utf8'));
const valid = new Set(listingCategories.flatMap(group => group.subcategories.map(sub => sub.id)));
if (!Array.isArray(plan) || new Set(plan.map(row => row.id)).size !== plan.length ||
    plan.some(row => !valid.has(row.after.subcategory) || row.after.category !== 'handmade')) {
  throw new Error('Invalid migration plan');
}
const db = new Client({connectionString: process.env.DATABASE_URL});
await db.connect();
try {
  await db.query('BEGIN');
  const rollback = mode === 'rollback';
  let changed = 0;
  for (const row of plan) {
    const from = rollback ? row.after : row.before;
    const to = rollback ? row.before : row.after;
    const {rows: [current]} = await db.query('SELECT title, category, subcategory FROM items WHERE id=$1 FOR UPDATE', [row.id]);
    if (!current) throw new Error('Missing item ' + row.id);
    if (current.category === to.category && current.subcategory === to.subcategory) continue;
    if (current.title !== row.title || current.category !== from.category || current.subcategory !== from.subcategory) {
      throw new Error('Item changed since review: ' + row.id);
    }
    await db.query('UPDATE items SET category=$2, subcategory=$3 WHERE id=$1', [row.id, to.category, to.subcategory]);
    changed++;
  }
  await db.query(mode === 'check' ? 'ROLLBACK' : 'COMMIT');
  console.log(JSON.stringify({mode, changed, planned: plan.length}));
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  await db.end();
}
