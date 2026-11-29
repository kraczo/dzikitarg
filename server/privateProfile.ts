import crypto from 'node:crypto';
import { getConfig } from './config.js';

function key() {
  return Buffer.from(crypto.hkdfSync('sha256', getConfig().SESSION_SECRET, 'dzikitarg-private-profile', 'payment-details', 32));
}

export function encryptProfileValue(value: string | null | undefined) {
  if (!value?.trim()) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const encrypted = Buffer.concat([cipher.update(value.trim(), 'utf8'), cipher.final()]);
  return `v1:${iv.toString('base64url')}:${cipher.getAuthTag().toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptProfileValue(value: string | null | undefined) {
  if (!value) return null;
  const [version, iv, tag, encrypted] = value.split(':');
  if (version !== 'v1' || !iv || !tag || !encrypted) throw new Error('Invalid private profile value');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64url')), decipher.final()]).toString('utf8');
}
