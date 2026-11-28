import crypto from 'node:crypto';
import path from 'node:path';

export const SERVER_PRODUCT_CONFIG = {
  title: '6000 English Learning Entries',
  author: 'Gyan Singh',
  priceInr: 199,
  pricePaise: 19900,
  currency: 'INR',
  downloadFilename: '6000-English-Learning-Entries-Gyan-Singh.pdf',
} as const;

export interface DownloadTokenPayload {
  orderId: string;
  tokenId: string;
  exp: number;
}

export interface ReceiptTokenPayload {
  orderId: string;
  exp: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?\d{10,15}$/;

export function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return email.length > 3 && email.length <= 180 && EMAIL_RE.test(email);
}

export function normalizeOptionalPhone(phone: unknown): string {
  if (typeof phone !== 'string') return '';
  const cleaned = phone.replace(/[\s\-()]/g, '').trim();
  return cleaned;
}

export function isValidOptionalPhone(phone: string): boolean {
  if (!phone) return true;
  return PHONE_RE.test(phone);
}

export function generateOrderId(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ENG6K-${y}${m}${d}-${rand}`;
}

export function generateTicketId(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SUP-${y}${m}${d}-${rand}`;
}

function timingSafeHexEqual(expectedHex: string, providedHex: string): boolean {
  if (!expectedHex || !providedHex) return false;
  if (expectedHex.length !== providedHex.length) return false;
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(providedHex, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret: string;
}): boolean {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, secret } = params;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !secret) {
    return false;
  }
  const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return timingSafeHexEqual(expected, razorpaySignature.trim());
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string | Buffer;
  signature: string;
  webhookSecret: string;
}): boolean {
  const { rawBody, signature, webhookSecret } = params;
  if (!signature || !webhookSecret) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  return timingSafeHexEqual(expected, signature.trim());
}

export function createSignedDownloadToken(params: {
  orderId: string;
  tokenId: string;
  expiresAtMs: number;
  secret: string;
}): string {
  const payload: DownloadTokenPayload = {
    orderId: params.orderId,
    tokenId: params.tokenId,
    exp: params.expiresAtMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', params.secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedDownloadToken(params: {
  token: string;
  secret: string;
  nowMs?: number;
}): { valid: true; payload: DownloadTokenPayload } | { valid: false; reason: string } {
  const { token, secret, nowMs = Date.now() } = params;
  if (!token || !secret || typeof token !== 'string') {
    return { valid: false, reason: 'Missing token or signing key' };
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Malformed token' };
  }
  const [encoded, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!timingSafeHexEqual(expectedSig, providedSig)) {
    return { valid: false, reason: 'Invalid token signature' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<DownloadTokenPayload>;
    if (
      typeof parsed.orderId !== 'string' ||
      typeof parsed.tokenId !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return { valid: false, reason: 'Invalid token payload' };
    }
    if (nowMs > parsed.exp) {
      return { valid: false, reason: 'Download link has expired' };
    }
    return {
      valid: true,
      payload: {
        orderId: parsed.orderId,
        tokenId: parsed.tokenId,
        exp: parsed.exp,
      },
    };
  } catch {
    return { valid: false, reason: 'Corrupted token payload' };
  }
}

export function createSignedReceiptToken(params: {
  orderId: string;
  expiresAtMs: number;
  secret: string;
}): string {
  const payload: ReceiptTokenPayload = {
    orderId: params.orderId,
    exp: params.expiresAtMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', params.secret).update(`receipt:${encoded}`).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedReceiptToken(params: {
  token: string;
  secret: string;
  nowMs?: number;
}): { valid: true; payload: ReceiptTokenPayload } | { valid: false } {
  const { token, secret, nowMs = Date.now() } = params;
  if (!token || !secret) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encoded, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(`receipt:${encoded}`).digest('base64url');
  if (!timingSafeHexEqual(expectedSig, providedSig)) return { valid: false };
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<ReceiptTokenPayload>;
    if (typeof parsed.orderId !== 'string' || typeof parsed.exp !== 'number' || nowMs > parsed.exp) {
      return { valid: false };
    }
    return { valid: true, payload: { orderId: parsed.orderId, exp: parsed.exp } };
  } catch {
    return { valid: false };
  }
}

export function resolveConfinedPrivateFile(baseDir: string, relativeFilePath: string): string {
  const normalizedBase = path.resolve(baseDir);
  const candidate = path.resolve(normalizedBase, relativeFilePath);
  if (candidate === normalizedBase || !candidate.startsWith(normalizedBase + path.sep)) {
    throw new Error('Blocked file path outside private storage directory');
  }
  return candidate;
}

const UPI_ID_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9]{2,64}$/;
const UPI_UTR_RE = /^[A-Za-z0-9]{10,24}$/;

export function normalizeUpiId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim();
}

export function isValidUpiId(upiId: string): boolean {
  return UPI_ID_RE.test(upiId);
}

export function normalizeUpiUtr(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, '').trim().toUpperCase();
}

export function isValidUpiUtr(utr: string): boolean {
  return UPI_UTR_RE.test(utr);
}

const SAFE_QR_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidSafeQrDataUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 450_000) return false;
  return SAFE_QR_DATA_URL_RE.test(trimmed);
}

export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  orderId: string;
  amountInr?: number;
  note?: string;
}): string {
  const amount = (params.amountInr ?? SERVER_PRODUCT_CONFIG.priceInr).toFixed(2);
  const query = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: sanitizeText(params.payeeName, 60) || SERVER_PRODUCT_CONFIG.author,
    am: amount,
    cu: SERVER_PRODUCT_CONFIG.currency,
    tr: sanitizeText(params.orderId, 40),
    tn: sanitizeText(params.note || `${SERVER_PRODUCT_CONFIG.title} (${params.orderId})`, 80),
  });
  return `upi://pay?${query.toString()}`;
}

export function hashAdminPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyAdminPasswordScrypt(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString('hex');
  return timingSafeHexEqual(expectedHex, derivedHex);
}

const ADMIN_USER_ID_RE = /^[a-zA-Z0-9._@-]{3,64}$/;

export function normalizeAdminUserId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function isValidAdminUserId(userId: string): boolean {
  return ADMIN_USER_ID_RE.test(userId);
}

export function verifyAdminUserIdConstantTime(input: string, configuredUserId: string): boolean {
  const aNorm = normalizeAdminUserId(input);
  const bNorm = normalizeAdminUserId(configuredUserId);
  if (!aNorm || !bNorm) return false;
  const a = crypto.createHash('sha256').update(aNorm).digest('hex');
  const b = crypto.createHash('sha256').update(bNorm).digest('hex');
  return timingSafeHexEqual(a, b);
}

export function verifyAdminPasscodeConstantTime(input: string, configuredPasscode: string): boolean {
  if (!input || !configuredPasscode) return false;
  const a = crypto.createHash('sha256').update(input).digest('hex');
  const b = crypto.createHash('sha256').update(configuredPasscode).digest('hex');
  return timingSafeHexEqual(a, b);
}

export interface AdminTokenPayload {
  role: 'admin';
  userId?: string;
  exp: number;
}

export function createSignedAdminToken(params: {
  expiresAtMs: number;
  secret: string;
  userId?: string;
}): string {
  const payload: AdminTokenPayload = {
    role: 'admin',
    ...(params.userId ? { userId: normalizeAdminUserId(params.userId) } : {}),
    exp: params.expiresAtMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', params.secret).update(`admin:${encoded}`).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedAdminToken(params: {
  token: string;
  secret: string;
  nowMs?: number;
}): { valid: true; payload: AdminTokenPayload } | { valid: false } {
  const { token, secret, nowMs = Date.now() } = params;
  if (!token || !secret) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encoded, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(`admin:${encoded}`).digest('base64url');
  if (!timingSafeHexEqual(expectedSig, providedSig)) return { valid: false };
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<AdminTokenPayload>;
    if (parsed.role !== 'admin' || typeof parsed.exp !== 'number' || nowMs > parsed.exp) {
      return { valid: false };
    }
    return {
      valid: true,
      payload: {
        role: 'admin',
        userId: typeof parsed.userId === 'string' ? parsed.userId : undefined,
        exp: parsed.exp,
      },
    };
  } catch {
    return { valid: false };
  }
}

export function detectSafeRasterImageType(
  buf: Buffer
): { ext: 'png' | 'jpg' | 'webp'; mimeType: 'image/png' | 'image/jpeg' | 'image/webp' } | null {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;

  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mimeType: 'image/png' };
  }

  // JPEG signature: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }

  // WebP signature: "RIFF" .... "WEBP"
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mimeType: 'image/webp' };
  }

  return null;
}

export function hasPdfMagicHeader(buf: Buffer): boolean {
  if (!Buffer.isBuffer(buf) || buf.length < 8) return false;
  const headerSlice = buf.subarray(0, 1024).toString('latin1');
  return headerSlice.includes('%PDF-');
}


