import { SERVER_PRODUCT_CONFIG, isValidEmail, sanitizeText } from './security';

export interface StorefrontSettings {
  checkoutEnabled: boolean;
  sampleDownloadEnabled: boolean;
  razorpayEnabled: boolean;
  upiQrEnabled: boolean;
  whatsappFloatEnabled: boolean;
  salesPausedMessage: string;
  bookTitle: string;
  authorName: string;
  heroHeadline: string;
  heroSubheadline: string;
  supportEmail: string;
  supportWhatsAppNumber: string;
  downloadExpiryHours: number;
  downloadMaxAttempts: number;
  updatedAt: string;
}

export interface DefaultStorefrontEnv {
  supportEmail: string;
  supportWhatsAppNumber: string;
  downloadExpiryHours: number;
  downloadMaxAttempts: number;
}

export function getDefaultStorefrontSettings(env: DefaultStorefrontEnv): StorefrontSettings {
  return {
    checkoutEnabled: true,
    sampleDownloadEnabled: true,
    razorpayEnabled: true,
    upiQrEnabled: false,
    whatsappFloatEnabled: false,
    salesPausedMessage:
      'Checkout is temporarily paused for maintenance. Please contact support for assistance.',
    bookTitle: '6,000 English Learning Entries',
    authorName: SERVER_PRODUCT_CONFIG.author,
    heroHeadline: 'Master English Vocabulary with 6,000 Words Phrases Sentences',
    heroSubheadline:
      'Learn English faster with easy Hinglish meanings practical examples daily use sentences and phrasal verbs all in one ebook',
    supportEmail: env.supportEmail,
    supportWhatsAppNumber: env.supportWhatsAppNumber,
    downloadExpiryHours: clampInt(env.downloadExpiryHours, 1, 168, 24),
    downloadMaxAttempts: clampInt(env.downloadMaxAttempts, 1, 25, 5),
    updatedAt: new Date(0).toISOString(),
  };
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const rounded = Math.round(num);
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

export function resolveEffectiveStorefrontSettings(
  saved: Partial<StorefrontSettings> | null | undefined,
  env: DefaultStorefrontEnv
): StorefrontSettings {
  const defaults = getDefaultStorefrontSettings(env);
  if (!saved || typeof saved !== 'object') {
    return defaults;
  }

  return {
    checkoutEnabled:
      typeof saved.checkoutEnabled === 'boolean' ? saved.checkoutEnabled : defaults.checkoutEnabled,
    sampleDownloadEnabled:
      typeof saved.sampleDownloadEnabled === 'boolean'
        ? saved.sampleDownloadEnabled
        : defaults.sampleDownloadEnabled,
    razorpayEnabled:
      typeof saved.razorpayEnabled === 'boolean' ? saved.razorpayEnabled : defaults.razorpayEnabled,
    upiQrEnabled: typeof saved.upiQrEnabled === 'boolean' ? saved.upiQrEnabled : defaults.upiQrEnabled,
    whatsappFloatEnabled:
      typeof saved.whatsappFloatEnabled === 'boolean'
        ? saved.whatsappFloatEnabled
        : defaults.whatsappFloatEnabled,
    salesPausedMessage:
      sanitizeText(saved.salesPausedMessage, 240) || defaults.salesPausedMessage,
    bookTitle: sanitizeText(saved.bookTitle, 120) || defaults.bookTitle,
    authorName: sanitizeText(saved.authorName, 80) || defaults.authorName,
    heroHeadline: sanitizeText(saved.heroHeadline, 180) || defaults.heroHeadline,
    heroSubheadline: sanitizeText(saved.heroSubheadline, 320) || defaults.heroSubheadline,
    supportEmail:
      typeof saved.supportEmail === 'string' && isValidEmail(saved.supportEmail.trim().toLowerCase())
        ? saved.supportEmail.trim().toLowerCase()
        : defaults.supportEmail,
    supportWhatsAppNumber: normalizeWhatsAppDigits(saved.supportWhatsAppNumber) || defaults.supportWhatsAppNumber,
    downloadExpiryHours: clampInt(saved.downloadExpiryHours, 1, 168, defaults.downloadExpiryHours),
    downloadMaxAttempts: clampInt(saved.downloadMaxAttempts, 1, 25, defaults.downloadMaxAttempts),
    updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : defaults.updatedAt,
  };
}

export function normalizeWhatsAppDigits(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '').slice(0, 15);
  return digits.length >= 10 ? digits : '';
}

export function validateStorefrontSettingsPayload(
  body: Record<string, unknown>,
  env: DefaultStorefrontEnv
): { ok: true; settings: StorefrontSettings } | { ok: false; error: string } {
  const supportEmailRaw = sanitizeText(body.supportEmail, 180).toLowerCase();
  const supportEmail = supportEmailRaw || env.supportEmail;
  if (!isValidEmail(supportEmail)) {
    return { ok: false, error: 'Please enter a valid support email address.' };
  }

  const rawWa = typeof body.supportWhatsAppNumber === 'string' ? body.supportWhatsAppNumber.trim() : '';
  const cleanedWa = rawWa ? normalizeWhatsAppDigits(rawWa) : env.supportWhatsAppNumber;
  if (rawWa && !cleanedWa) {
    return { ok: false, error: 'WhatsApp number must contain 10 to 15 digits (include country code, e.g. 918052593075).' };
  }

  const bookTitle = sanitizeText(body.bookTitle, 120);
  if (bookTitle.length < 3) {
    return { ok: false, error: 'Book title must be at least 3 characters long.' };
  }

  const authorName = sanitizeText(body.authorName, 80);
  if (authorName.length < 2) {
    return { ok: false, error: 'Author name must be at least 2 characters long.' };
  }

  const heroHeadline = sanitizeText(body.heroHeadline, 180);
  if (heroHeadline.length < 8) {
    return { ok: false, error: 'Hero headline must be at least 8 characters long.' };
  }

  const heroSubheadline = sanitizeText(body.heroSubheadline, 320);
  if (heroSubheadline.length < 10) {
    return { ok: false, error: 'Hero subheading must be at least 10 characters long.' };
  }

  const expiryNum = Number(body.downloadExpiryHours);
  if (!Number.isFinite(expiryNum) || expiryNum < 1 || expiryNum > 168) {
    return { ok: false, error: 'Download link expiry must be between 1 and 168 hours.' };
  }

  const attemptsNum = Number(body.downloadMaxAttempts);
  if (!Number.isFinite(attemptsNum) || attemptsNum < 1 || attemptsNum > 25) {
    return { ok: false, error: 'Max downloads per link must be between 1 and 25.' };
  }

  const defaults = getDefaultStorefrontSettings(env);
  return {
    ok: true,
    settings: {
      checkoutEnabled: body.checkoutEnabled !== false,
      sampleDownloadEnabled: body.sampleDownloadEnabled !== false,
      razorpayEnabled: body.razorpayEnabled !== false,
      upiQrEnabled: body.upiQrEnabled !== false,
      whatsappFloatEnabled: body.whatsappFloatEnabled !== false,
      salesPausedMessage:
        sanitizeText(body.salesPausedMessage, 240) || defaults.salesPausedMessage,
      bookTitle,
      authorName,
      heroHeadline,
      heroSubheadline,
      supportEmail,
      supportWhatsAppNumber: cleanedWa,
      downloadExpiryHours: Math.round(expiryNum),
      downloadMaxAttempts: Math.round(attemptsNum),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
  const safe = /^[=+\-@\t]/.test(str) ? `'${str}` : str;
  if (safe.includes(',') || safe.includes('"')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

const RESERVED_ADMIN_SLUGS = new Set([
  'admin',
  'admin.html',
  'api',
  'assets',
  'css',
  'js',
  'order',
  'private_storage',
  'data',
  'robots.txt',
  'sitemap.xml',
  'privacy-policy',
  'terms-and-conditions',
  'refund-policy',
  'delivery-policy',
  'contact',
  'favicon.ico',
  'index.html',
]);

export function normalizeAdminRouteSlug(
  raw: unknown
): { ok: true; slug: string } | { ok: false; error: string } {
  const stripped = typeof raw === 'string' ? raw.trim().replace(/^\/+|\/+$/g, '').toLowerCase() : '';
  if (!stripped || stripped === 'admin') {
    return { ok: true, slug: '' };
  }
  if (!/^[a-z0-9][a-z0-9-]{4,46}[a-z0-9]$/.test(stripped)) {
    return {
      ok: false,
      error:
        'Secret admin path must be 6 to 48 characters using lowercase letters, numbers, and hyphens only (no slashes).',
    };
  }
  if (RESERVED_ADMIN_SLUGS.has(stripped)) {
    return {
      ok: false,
      error: 'This path is reserved by the storefront. Choose a unique private path.',
    };
  }
  return { ok: true, slug: stripped };
}

export function generateRandomAdminSlug(randomHex: string): string {
  const cleanHex = randomHex.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || '7a9c2e';
  return `owner-${cleanHex}`;
}

