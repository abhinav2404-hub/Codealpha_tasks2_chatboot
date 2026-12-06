import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);

const configuredSessionSecret = process.env.SESSION_SECRET?.trim();
if (
  process.env.NODE_ENV === 'production' &&
  (!configuredSessionSecret ||
    configuredSessionSecret.length < 32 ||
    configuredSessionSecret.startsWith('replace_with_'))
) {
  throw new Error(
    'Set SESSION_SECRET to a persistent random value of at least 32 characters in production.',
  );
}

const SESSION_SECRET =
  configuredSessionSecret || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export interface LocalTokenPayload {
  uid: string;
  userId: number;
  email: string | null;
  phone: string | null;
  name: string | null;
  provider: 'email' | 'phone';
  exp: number;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derived = (await scryptAsync(password, salt, 64)) as Buffer;
    if (expectedBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(expectedBuf, derived);
  } catch {
    return false;
  }
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(
  payload: Omit<LocalTokenPayload, 'exp'>,
): string {
  const fullPayload: LocalTokenPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString(
    'base64url',
  );
  const sig = signPayload(encoded);
  return `local.${encoded}.${sig}`;
}

export function verifySessionToken(token: string): LocalTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'local') return null;

  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = signPayload(encoded);
    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as LocalTokenPayload;
    if (
      !parsed ||
      typeof parsed.uid !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function normalizeEmail(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return trimmed;
}

export function normalizePhone(raw: string): string | null {
  const stripped = raw.trim().replace(/[\s\-().]/g, '');
  if (!/^\+?[0-9]{10,15}$/.test(stripped)) return null;
  return stripped;
}
