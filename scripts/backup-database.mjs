import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const directory = path.resolve(process.env.BACKUP_DIR || 'backups');
fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const target = path.join(directory, `zreki-${stamp}.dump`);
const url = new URL(process.env.DATABASE_URL); url.search = '';
const result = spawnSync('pg_dump', ['--format=custom', '--no-owner', '--no-acl', '--file', target, url.toString()], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status ?? 1);
fs.chmodSync(target, 0o600);
console.log(target);
