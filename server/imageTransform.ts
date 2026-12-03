import { spawn } from 'node:child_process';

const imageFormats: Record<string, string> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heic',
  'image/avif': 'avif',
};

export function acceptsUpload(mimeType: string) {
  return Object.hasOwn(imageFormats, mimeType) || mimeType === 'image/gif' || mimeType === 'application/pdf';
}

export async function transformUpload(data: Buffer, mimeType: string) {
  const format = imageFormats[mimeType];
  if (!format) return { data, mimeType, extension: null };

  const output = await new Promise<Buffer>((resolve, reject) => {
    const magick = process.platform === 'freebsd' ? '/usr/local/bin/magick' : 'magick';
    const child = spawn(magick, [
      '-limit', 'thread', '2', '-limit', 'memory', '128MiB',
      '-limit', 'map', '256MiB', '-limit', 'area', '100MP',
      `${format}:-[0]`, '-auto-orient', '-resize', '1600x1600>',
      '-strip', '-quality', '78', '-define', 'webp:method=4', 'webp:-',
    ], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, MAGICK_THREAD_LIMIT: '2' } });
    const chunks: Buffer[] = [];
    let size = 0;
    let errorText = '';
    let finished = false;
    const fail = (error: Error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      child.kill();
      reject(error);
    };
    const timer = setTimeout(() => fail(new Error('image_processing_timeout')), 20_000);
    child.stdout.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > 10_485_760) return fail(new Error('processed_image_too_large'));
      chunks.push(chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => { errorText += chunk.toString().slice(0, 512); });
    child.on('error', fail);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (finished) return;
      finished = true;
      if (code !== 0 || !size) return reject(new Error(`image_processing_failed: ${errorText.slice(0, 256)}`));
      resolve(Buffer.concat(chunks));
    });
    child.stdin.on('error', () => {});
    child.stdin.end(data);
  });

  return { data: output, mimeType: 'image/webp', extension: '.webp' };
}
