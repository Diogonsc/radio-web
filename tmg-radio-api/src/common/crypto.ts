import * as crypto from 'crypto';

const PREFIX = 'enc:v1:';

function key(): Buffer {
  const raw = process.env.STREAM_PASSWORD_ENCRYPTION_KEY;
  if (raw) {
    const buf = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
    if (buf.length === 32) return buf;
    throw new Error('STREAM_PASSWORD_ENCRYPTION_KEY deve ser 32 bytes em hex (64 chars) ou base64. Gere com: openssl rand -hex 32');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('STREAM_PASSWORD_ENCRYPTION_KEY é obrigatória em produção.');
  }
  // Apenas desenvolvimento: deriva do JWT_SECRET para não travar o fluxo local.
  return crypto.createHash('sha256').update(process.env.JWT_SECRET || 'dev-only').digest();
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + [iv, tag, data].map((b) => b.toString('base64')).join(':');
}

export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!stored.startsWith(PREFIX)) return stored; // legado em texto puro (migrar ao regerar)
  const [iv, tag, data] = stored.slice(PREFIX.length).split(':').map((s) => Buffer.from(s, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function generateSecurePassword(length = 20): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$!';
  return Array.from({ length }, () => chars[crypto.randomInt(chars.length)]).join('');
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
