import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../server/db.js';

const root = process.env.STORAGE_ROOT;
if (!root) throw new Error('STORAGE_ROOT is required');
const mediaUrl = (id: string) => `/api/media/${id}`;
const report = { downloaded: 0, reused: 0, skipped: 0, failed: [] as string[] };

function extension(contentType: string | null, source: string) {
  const match = contentType?.match(/image\/(jpeg|png|webp|gif)|application\/(pdf)/i); if (match) return match[1] === 'jpeg' ? 'jpg' : match[1];
  const fromUrl = path.extname(new URL(source).pathname).slice(1).replace(/[^a-z0-9]/gi, ''); return fromUrl || 'bin';
}
async function migrate(url: string, isPrivate: boolean) {
  if (!/^https:\/\/(?:media\.base44\.com|base44\.app\/api\/)/.test(url)) return url;
  const existing = await prisma.storedFile.findUnique({ where: { legacyUrl: url } });
  if (existing) { report.reused++; return mediaUrl(existing.id); }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > 20 * 1024 * 1024) throw new Error('invalid file size');
    const checksum = crypto.createHash('sha256').update(buffer).digest('hex'); const key = `${checksum}.${extension(response.headers.get('content-type'), url)}`;
    await fs.mkdir(root, { recursive: true }); await fs.writeFile(path.join(root, key), buffer, { flag: 'wx' }).catch(error => { if (error.code !== 'EEXIST') throw error; });
    const file = await prisma.storedFile.create({ data: { legacyUrl: url, storageKey: key, originalName: path.basename(new URL(url).pathname) || key, mimeType: response.headers.get('content-type') || 'application/octet-stream', byteSize: buffer.length, checksum, isPrivate } });
    report.downloaded++; return mediaUrl(file.id);
  } catch (error: any) {
    if (error.code === 'P2002') { const concurrent = await prisma.storedFile.findUnique({ where: { legacyUrl: url } }); if (concurrent) { report.reused++; return mediaUrl(concurrent.id); } }
    report.failed.push(`${url}: ${error.message}`); return url;
  }
}
async function main() {
  for (const item of await prisma.item.findMany()) { const images = await Promise.all(item.images.map(url => migrate(url, false))); if (images.some((url, i) => url !== item.images[i])) await prisma.item.update({ where: { id: item.id }, data: { images } }); }
  for (const portfolio of await prisma.portfolio.findMany()) { const images = await Promise.all(portfolio.images.map(url => migrate(url, false))); if (images.some((url, i) => url !== portfolio.images[i])) await prisma.portfolio.update({ where: { id: portfolio.id }, data: { images } }); }
  for (const message of await prisma.message.findMany()) { const imageUrl = message.imageUrl ? await migrate(message.imageUrl, true) : null; const fileUrl = message.fileUrl ? await migrate(message.fileUrl, true) : null; if (imageUrl !== message.imageUrl || fileUrl !== message.fileUrl) await prisma.message.update({ where: { id: message.id }, data: { imageUrl, fileUrl } }); }
  console.log(JSON.stringify(report, null, 2)); await fs.mkdir('reports', { recursive: true }); await fs.writeFile('reports/media-report.json', JSON.stringify(report, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
