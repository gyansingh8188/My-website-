import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { PDFDocument } from 'pdf-lib';
import {
  SERVER_PRODUCT_CONFIG,
  buildUpiPaymentUri,
  createSignedAdminToken,
  createSignedDownloadToken,
  createSignedReceiptToken,
  detectSafeRasterImageType,
  generateOrderId,
  generateTicketId,
  hasPdfMagicHeader,
  hashAdminPasswordScrypt,
  isValidAdminUserId,
  isValidEmail,
  isValidOptionalPhone,
  isValidSafeQrDataUrl,
  isValidUpiId,
  isValidUpiUtr,
  normalizeAdminUserId,
  normalizeOptionalPhone,
  normalizeUpiId,
  normalizeUpiUtr,
  resolveConfinedPrivateFile,
  sanitizeText,
  verifyAdminPasscodeConstantTime,
  verifyAdminPasswordScrypt,
  verifyAdminUserIdConstantTime,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifySignedAdminToken,
  verifySignedDownloadToken,
  verifySignedReceiptToken,
} from './server/lib/security';
import { OrderStore, type OrderRecord } from './server/lib/store';
import {
  createRazorpayOrder,
  createRazorpayUpiQrCode,
  fetchRazorpayPayment,
  fetchRazorpayQrPayments,
  generateQrDataUrl,
  getMerchantUpiConfig,
  getRazorpayCredentials,
} from './server/lib/razorpay';
import {
  sendEbookDeliveryEmail,
  sendSupportNotificationEmail,
  sendUpiPendingAdminAlertEmail,
} from './server/lib/mailer';
import { SAMPLE_PDF_FILENAME, generateSamplePdfBuffer } from './server/lib/samplePdf';
import {
  generateRandomAdminSlug,
  normalizeAdminRouteSlug,
  resolveEffectiveStorefrontSettings,
  validateStorefrontSettingsPayload,
  type StorefrontSettings,
} from './server/lib/adminControls';
import {
  ALLOWED_MEDIA_SLOTS,
  isValidMediaSlot,
  resolveEffectiveSiteContent,
  validateSiteContentPayload,
  type MediaSlot,
  type SiteContentConfig,
} from './server/lib/siteContent';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Use configured signing secret, or a process-local cryptographically random secret in dev
const DOWNLOAD_TOKEN_SECRET =
  (process.env.DOWNLOAD_TOKEN_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const DOWNLOAD_LINK_EXPIRY_HOURS = Math.max(1, Number(process.env.DOWNLOAD_LINK_EXPIRY_HOURS || '24'));
const DOWNLOAD_MAX_ATTEMPTS = Math.max(1, Number(process.env.DOWNLOAD_MAX_ATTEMPTS || '5'));
const SUPPORT_EMAIL = (process.env.SUPPORT_EMAIL || 'gyanm775@gmail.com').trim();
const SUPPORT_WHATSAPP_NUMBER = (process.env.SUPPORT_WHATSAPP_NUMBER || '918052593075').trim();
const PRIVATE_STORAGE_DIR = path.resolve(process.cwd(), 'private_storage');
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DEFAULT_AUTHOR_UPI_QR_PATH =
  '/assets/aistudio/Screenshot_2026-11-25-19-58-29-38_40deb401b9ffe8e1df2f1cc5ba480b12_1a5cf1b8.jpg';

function getMediaSlotBasename(slot: MediaSlot): string {
  return slot === 'hero-cover' ? 'book-cover' : `media-${slot}`;
}

function resolveCustomMediaSlot(slot: MediaSlot): {
  filePath: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  mtimeMs: number;
} | null {
  const base = getMediaSlotBasename(slot);
  const candidates: Array<{ name: string; mimeType: 'image/png' | 'image/jpeg' | 'image/webp' }> = [
    { name: `${base}.png`, mimeType: 'image/png' },
    { name: `${base}.jpg`, mimeType: 'image/jpeg' },
    { name: `${base}.webp`, mimeType: 'image/webp' },
  ];
  for (const item of candidates) {
    try {
      const candidatePath = resolveConfinedPrivateFile(DATA_DIR, item.name);
      if (fs.existsSync(candidatePath)) {
        const stat = fs.statSync(candidatePath);
        if (stat.isFile() && stat.size > 0) {
          return { filePath: candidatePath, mimeType: item.mimeType, mtimeMs: Math.floor(stat.mtimeMs) };
        }
      }
    } catch {
      // ignore invalid paths
    }
  }
  return null;
}

function resolveCustomBookCover() {
  return resolveCustomMediaSlot('hero-cover');
}

function getPublicMediaInfo(): {
  mediaUrls: {
    heroCover: string | null;
    authorAvatar: string | null;
    gallery: [string | null, string | null, string | null, string | null];
  };
  mediaSlots: Record<MediaSlot, { hasCustom: boolean; url: string | null }>;
} {
  const slots = {} as Record<MediaSlot, { hasCustom: boolean; url: string | null }>;
  for (const slot of ALLOWED_MEDIA_SLOTS) {
    const found = resolveCustomMediaSlot(slot);
    slots[slot] = {
      hasCustom: Boolean(found),
      url: found ? `/api/site-media/${slot}?v=${found.mtimeMs}` : null,
    };
  }
  return {
    mediaUrls: {
      heroCover: slots['hero-cover'].url,
      authorAvatar: slots['author-avatar'].url,
      gallery: [
        slots['gallery-0'].url,
        slots['gallery-1'].url,
        slots['gallery-2'].url,
        slots['gallery-3'].url,
      ],
    },
    mediaSlots: slots,
  };
}

const store = new OrderStore();

function getPublicBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function createRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      ((req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.socket.remoteAddress || 'unknown').trim();
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a minute and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    recent.push(now);
    hits.set(ip, recent);
    next();
  };
}

function getDefaultEnvStoreConfig() {
  return {
    supportEmail: SUPPORT_EMAIL,
    supportWhatsAppNumber: SUPPORT_WHATSAPP_NUMBER,
    downloadExpiryHours: DOWNLOAD_LINK_EXPIRY_HOURS,
    downloadMaxAttempts: DOWNLOAD_MAX_ATTEMPTS,
  };
}

async function getEffectiveStoreSettings(): Promise<StorefrontSettings> {
  const saved = await store.getStorefrontSettings();
  return resolveEffectiveStorefrontSettings(saved, getDefaultEnvStoreConfig());
}

async function getEffectiveSiteContent(): Promise<SiteContentConfig> {
  const [savedContent, savedStore] = await Promise.all([
    store.getSiteContent(),
    store.getStorefrontSettings(),
  ]);
  const content = resolveEffectiveSiteContent(savedContent);
  if (savedStore) {
    const storeTs = new Date(savedStore.updatedAt || 0).getTime();
    const contentTs = new Date(content.updatedAt || 0).getTime();
    if (!savedContent || storeTs > contentTs) {
      if (savedStore.bookTitle) {
        content.header.brandTitle = savedStore.bookTitle;
        content.pricing.cardTitle = savedStore.bookTitle;
      }
      if (savedStore.authorName) {
        content.author.name = savedStore.authorName;
        content.header.brandSubtitle = `By ${savedStore.authorName}`;
      }
      if (savedStore.heroHeadline) {
        content.hero.headline = savedStore.heroHeadline;
      }
      if (savedStore.heroSubheadline) {
        content.hero.subheadline = savedStore.heroSubheadline;
      }
    }
  }
  return content;
}

async function resolveEffectiveAdminRoute(): Promise<{
  slug: string;
  path: string;
  lockedByEnv: boolean;
}> {
  const envRaw = (process.env.ADMIN_PATH || '').trim();
  if (envRaw) {
    const parsed = normalizeAdminRouteSlug(envRaw);
    if (parsed.ok && parsed.slug) {
      return { slug: parsed.slug, path: `/${parsed.slug}`, lockedByEnv: true };
    }
  }
  const saved = await store.getAdminRouteSlug();
  if (saved) {
    const parsed = normalizeAdminRouteSlug(saved);
    if (parsed.ok && parsed.slug) {
      return { slug: parsed.slug, path: `/${parsed.slug}`, lockedByEnv: false };
    }
  }
  return { slug: '', path: '/admin', lockedByEnv: false };
}

function isSharedPublicHost(req: Request): boolean {
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || '').toLowerCase();
  return host.includes('ais-pre-');
}

async function issueDownloadAccess(params: {
  orderId: string;
  baseUrl: string;
  expiryHours?: number;
  maxDownloads?: number;
}): Promise<{ token: string; tokenId: string; downloadUrl: string; expiresAt: string; maxDownloads: number }> {
  const effectiveHours = Math.max(1, params.expiryHours ?? DOWNLOAD_LINK_EXPIRY_HOURS);
  const effectiveMax = Math.max(1, params.maxDownloads ?? DOWNLOAD_MAX_ATTEMPTS);
  const tokenId = crypto.randomBytes(12).toString('hex');
  const expiresAtMs = Date.now() + effectiveHours * 60 * 60 * 1000;
  const expiresAt = new Date(expiresAtMs).toISOString();

  await store.saveDownloadToken({
    tokenId,
    orderId: params.orderId,
    expiresAt,
    maxDownloads: effectiveMax,
    downloadCount: 0,
    createdAt: new Date().toISOString(),
  });

  const token = createSignedDownloadToken({
    orderId: params.orderId,
    tokenId,
    expiresAtMs,
    secret: DOWNLOAD_TOKEN_SECRET,
  });

  return {
    token,
    tokenId,
    downloadUrl: `${params.baseUrl}/api/downloads/${encodeURIComponent(token)}`,
    expiresAt,
    maxDownloads: effectiveMax,
  };
}

function resolveConfiguredPdfFile(): string | null {
  const configured = (process.env.PRIVATE_PDF_PATH || 'private_storage/6000-english-learning-entries.pdf').trim();
  const relFromPrivate = configured.startsWith('private_storage/')
    ? configured.slice('private_storage/'.length)
    : path.basename(configured);
  try {
    const fullPath = resolveConfinedPrivateFile(PRIVATE_STORAGE_DIR, relFromPrivate);
    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      return fullPath;
    }
    return null;
  } catch {
    return null;
  }
}

async function finalizePaidOrder(params: {
  order: OrderRecord;
  paymentId: string;
  verifiedBy: 'razorpay' | 'webhook' | 'admin';
  baseUrl: string;
}) {
  const paidAt = params.order.paidAt || new Date().toISOString();
  const updated =
    (await store.updateOrder(params.order.orderId, {
      status: 'paid',
      razorpayPaymentId: params.paymentId || params.order.razorpayPaymentId || params.order.upiUtr || 'VERIFIED',
      paidAt,
      verifiedBy: params.verifiedBy,
    })) || params.order;

  const storeSettings = await getEffectiveStoreSettings();
  const access = await issueDownloadAccess({
    orderId: updated.orderId,
    baseUrl: params.baseUrl,
    expiryHours: storeSettings.downloadExpiryHours,
    maxDownloads: storeSettings.downloadMaxAttempts,
  });

  const receiptToken = createSignedReceiptToken({
    orderId: updated.orderId,
    expiresAtMs: Date.now() + storeSettings.downloadExpiryHours * 60 * 60 * 1000,
    secret: DOWNLOAD_TOKEN_SECRET,
  });

  let emailSent = updated.emailSent;
  let emailReason = updated.emailLastError;

  if (!updated.emailSent) {
    const emailResult = await sendEbookDeliveryEmail({
      toEmail: updated.customerEmail,
      customerName: updated.customerName,
      orderId: updated.orderId,
      paymentId: updated.razorpayPaymentId || updated.upiUtr || 'Verified',
      downloadUrl: access.downloadUrl,
      expiresAtIso: access.expiresAt,
      supportEmail: storeSettings.supportEmail,
    });
    emailSent = emailResult.sent;
    emailReason = emailResult.reason;
    await store.updateOrder(updated.orderId, {
      emailSent: emailResult.sent,
      emailLastError: emailResult.reason,
    });
  }

  return {
    verified: true as const,
    orderId: updated.orderId,
    razorpayOrderId: updated.razorpayOrderId || updated.razorpayQrId || 'UPI_QR_DIRECT',
    razorpayPaymentId: updated.razorpayPaymentId || updated.upiUtr || 'VERIFIED',
    paymentMethod: updated.paymentMethod,
    upiUtr: updated.upiUtr,
    customerName: updated.customerName,
    customerEmail: updated.customerEmail,
    amountInr: SERVER_PRODUCT_CONFIG.priceInr,
    paidAt,
    downloadPath: `/api/downloads/${encodeURIComponent(access.token)}`,
    downloadUrl: access.downloadUrl,
    downloadExpiresAt: access.expiresAt,
    maxDownloads: access.maxDownloads,
    receiptToken,
    emailSent,
    emailMessage: emailSent
      ? `A copy of your download link has been emailed to ${updated.customerEmail}.`
      : emailReason ||
        'Your payment is verified and your download button below is active immediately. Email delivery requires SMTP configuration on the server.',
  };
}

function getBearerToken(req: Request): string {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice('Bearer '.length).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  const check = verifySignedAdminToken({
    token,
    secret: DOWNLOAD_TOKEN_SECRET,
  });
  if (!check.valid) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(['/private_storage', '/data'], (_req, res) => {
    res.status(403).json({ error: 'Access denied.' });
  });

  // Mount Razorpay webhook BEFORE express.json() so raw body bytes are preserved
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    async (req: Request, res: Response) => {
      const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
      const signature = (req.headers['x-razorpay-signature'] as string) || '';

      if (!webhookSecret) {
        res.status(503).json({ error: 'Webhook secret not configured.' });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body || ''), 'utf8');
      const isAuthentic = verifyRazorpayWebhookSignature({
        rawBody,
        signature,
        webhookSecret,
      });

      if (!isAuthentic) {
        res.status(401).json({ error: 'Invalid webhook signature.' });
        return;
      }

      try {
        const eventPayload = JSON.parse(rawBody.toString('utf8')) as {
          event?: string;
          payload?: {
            qr_code?: {
              entity?: {
                id?: string;
              };
            };
            payment?: {
              entity?: {
                id?: string;
                order_id?: string;
                amount?: number;
                currency?: string;
                status?: string;
                error_description?: string;
              };
            };
          };
        };

        const eventName = eventPayload.event || '';
        const paymentEntity = eventPayload.payload?.payment?.entity;
        const qrEntity = eventPayload.payload?.qr_code?.entity;

        if (
          (eventName === 'payment.captured' || eventName === 'order.paid' || eventName === 'qr_code.credited') &&
          paymentEntity?.id &&
          paymentEntity.amount === SERVER_PRODUCT_CONFIG.pricePaise &&
          paymentEntity.currency === SERVER_PRODUCT_CONFIG.currency
        ) {
          const order =
            (qrEntity?.id ? await store.getOrderByRazorpayQrId(qrEntity.id) : null) ||
            (paymentEntity.order_id ? await store.getOrderByRazorpayOrderId(paymentEntity.order_id) : null);

          if (order && (order.status !== 'paid' || !order.emailSent)) {
            await finalizePaidOrder({
              order,
              paymentId: paymentEntity.id,
              verifiedBy: 'webhook',
              baseUrl: getPublicBaseUrl(req),
            });
          }
        } else if (eventName === 'payment.failed' && paymentEntity?.order_id) {
          const order = await store.getOrderByRazorpayOrderId(paymentEntity.order_id);
          if (order && order.status !== 'paid') {
            await store.updateOrder(order.orderId, {
              status: 'failed',
              failureReason: sanitizeText(paymentEntity.error_description || 'Payment failed', 240),
            });
          }
        }

        res.status(200).json({ received: true });
      } catch {
        res.status(400).json({ error: 'Malformed webhook payload.' });
      }
    }
  );

  app.use(express.json({ limit: '600kb' }));

  const paymentLimiter = createRateLimiter(60_000, 30);
  const supportLimiter = createRateLimiter(60_000, 12);
  const downloadLimiter = createRateLimiter(60_000, 30);
  const sampleLimiter = createRateLimiter(60_000, 15);
  const adminLimiter = createRateLimiter(60_000, 30);

  async function resolveEffectiveMerchantUpi(): Promise<{
    upiId?: string;
    payeeName: string;
    customQrDataUrl?: string;
    source: 'env' | 'admin' | 'default_qr';
  } | null> {
    const envUpi = getMerchantUpiConfig();
    if (envUpi) {
      return {
        upiId: envUpi.upiId,
        payeeName: envUpi.payeeName,
        source: 'env',
      };
    }
    const saved = await store.getMerchantUpiSettings();
    if (saved && (saved.upiId || saved.customQrDataUrl)) {
      return {
        upiId: saved.upiId,
        payeeName: saved.payeeName || SERVER_PRODUCT_CONFIG.author,
        customQrDataUrl: saved.customQrDataUrl,
        source: 'admin',
      };
    }
    const defaultQrDiskPath = path.resolve(process.cwd(), 'public', DEFAULT_AUTHOR_UPI_QR_PATH.replace(/^\/+/, ''));
    if (fs.existsSync(defaultQrDiskPath)) {
      return {
        payeeName: SERVER_PRODUCT_CONFIG.author,
        customQrDataUrl: DEFAULT_AUTHOR_UPI_QR_PATH,
        source: 'default_qr',
      };
    }
    return null;
  }

  // Serve author-uploaded book cover & CMS media slots safely from confined data directory
  app.get('/api/book-cover', async (_req: Request, res: Response) => {
    const cover = resolveCustomBookCover();
    if (!cover) {
      res.status(404).json({ error: 'No custom book cover uploaded.' });
      return;
    }
    res.setHeader('Content-Type', cover.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.sendFile(cover.filePath);
  });

  app.get('/api/site-media/:slot', async (req: Request, res: Response) => {
    const slot = req.params.slot;
    if (!isValidMediaSlot(slot)) {
      res.status(404).json({ error: 'Unknown media slot.' });
      return;
    }
    const media = resolveCustomMediaSlot(slot);
    if (!media) {
      res.status(404).json({ error: 'No custom image uploaded for this slot.' });
      return;
    }
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.sendFile(media.filePath);
  });

  // Public runtime configuration (never returns secrets)
  app.get('/api/config/public', async (_req, res) => {
    const creds = getRazorpayCredentials();
    const [storeSettings, siteContent, savedSiteContent, savedStore] = await Promise.all([
      getEffectiveStoreSettings(),
      getEffectiveSiteContent(),
      store.getSiteContent(),
      store.getStorefrontSettings(),
    ]);
    const merchantUpi = storeSettings.upiQrEnabled ? await resolveEffectiveMerchantUpi() : null;
    const customCover = resolveCustomBookCover();
    const { mediaUrls } = getPublicMediaInfo();
    let defaultQrImageUrl: string | undefined = storeSettings.upiQrEnabled
      ? merchantUpi?.customQrDataUrl
      : undefined;
    if (storeSettings.upiQrEnabled && !defaultQrImageUrl && merchantUpi?.upiId) {
      defaultQrImageUrl = await generateQrDataUrl(
        buildUpiPaymentUri({
          upiId: merchantUpi.upiId,
          payeeName: merchantUpi.payeeName,
          orderId: 'EBOOK-199',
          amountInr: SERVER_PRODUCT_CONFIG.priceInr,
        })
      ).catch(() => undefined);
    }

    const useCmsIdentity =
      Boolean(savedSiteContent) &&
      (!savedStore ||
        new Date(siteContent.updatedAt || 0).getTime() >= new Date(savedStore.updatedAt || 0).getTime());

    res.json({
      productTitle: useCmsIdentity ? siteContent.header.brandTitle : storeSettings.bookTitle,
      author: useCmsIdentity ? siteContent.author.name : storeSettings.authorName,
      heroHeadline: useCmsIdentity ? siteContent.hero.headline : storeSettings.heroHeadline,
      heroSubheadline: useCmsIdentity ? siteContent.hero.subheadline : storeSettings.heroSubheadline,
      priceInr: SERVER_PRODUCT_CONFIG.priceInr,
      currency: SERVER_PRODUCT_CONFIG.currency,
      checkoutEnabled: storeSettings.checkoutEnabled,
      sampleDownloadEnabled: storeSettings.sampleDownloadEnabled,
      razorpayEnabled: storeSettings.razorpayEnabled,
      upiQrEnabled: storeSettings.upiQrEnabled,
      whatsappFloatEnabled: storeSettings.whatsappFloatEnabled,
      salesPausedMessage: storeSettings.salesPausedMessage,
      downloadExpiryHours: storeSettings.downloadExpiryHours,
      downloadMaxAttempts: storeSettings.downloadMaxAttempts,
      isRazorpayConfigured: Boolean(creds) && storeSettings.razorpayEnabled,
      isMerchantUpiConfigured: Boolean(merchantUpi) && storeSettings.upiQrEnabled,
      upiQrAvailable: Boolean(creds || merchantUpi) && storeSettings.upiQrEnabled,
      upiProviderMode: !storeSettings.upiQrEnabled
        ? 'disabled'
        : creds
          ? 'razorpay'
          : merchantUpi
            ? 'direct_upi'
            : 'unconfigured',
      defaultQrImageUrl: storeSettings.upiQrEnabled ? defaultQrImageUrl : undefined,
      defaultUpiId: storeSettings.upiQrEnabled ? merchantUpi?.upiId : undefined,
      defaultPayeeName: storeSettings.upiQrEnabled
        ? merchantUpi?.payeeName || (useCmsIdentity ? siteContent.author.name : storeSettings.authorName)
        : useCmsIdentity
          ? siteContent.author.name
          : storeSettings.authorName,
      customBookCoverUrl: customCover ? `/api/book-cover?v=${customCover.mtimeMs}` : undefined,
      mediaUrls,
      siteContent,
      razorpayMode: creds?.keyId.startsWith('rzp_live_') ? 'live' : creds ? 'test' : 'unconfigured',
      supportEmail: storeSettings.supportEmail,
      supportWhatsAppNumber: storeSettings.supportWhatsAppNumber,
      gaMeasurementId: (process.env.VITE_GA_MEASUREMENT_ID || '').trim(),
    });
  });

  // Free Truncated Sample PDF Download (requires valid email address)
  app.post('/api/sample-download', sampleLimiter, async (req: Request, res: Response) => {
    const storeSettings = await getEffectiveStoreSettings();
    if (!storeSettings.sampleDownloadEnabled) {
      res.status(503).json({
        error: 'Free sample PDF download is currently paused by the store admin.',
      });
      return;
    }

    const email = sanitizeText(req.body?.email, 180).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({
        error: 'Please enter a valid email address to download the free sample PDF.',
        field: 'email',
      });
      return;
    }

    try {
      await store.recordSampleLead({
        id: `SMP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        email,
        source: 'preview_modal',
        createdAt: new Date().toISOString(),
      });

      const privatePdfPath = resolveConfiguredPdfFile();
      const fullPdfBytes = privatePdfPath ? await fsp.readFile(privatePdfPath).catch(() => null) : null;
      const sampleBytes = await generateSamplePdfBuffer(fullPdfBytes);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${SAMPLE_PDF_FILENAME}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(Buffer.from(sampleBytes));
    } catch {
      res.status(500).json({
        error: 'Unable to prepare the sample PDF right now. Please try again shortly.',
      });
    }
  });

  // Create UPI QR Payment Order (supports automated Razorpay UPI QR or Direct Merchant UPI QR)
  app.post('/api/payments/create-upi-qr', paymentLimiter, async (req: Request, res: Response) => {
    const storeSettings = await getEffectiveStoreSettings();
    if (!storeSettings.checkoutEnabled) {
      res.status(503).json({ error: storeSettings.salesPausedMessage, code: 'CHECKOUT_PAUSED' });
      return;
    }
    if (!storeSettings.upiQrEnabled) {
      res.status(503).json({ error: 'UPI QR payments are currently disabled by the admin.', code: 'UPI_DISABLED' });
      return;
    }

    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 180).toLowerCase();
    const phone = normalizeOptionalPhone(req.body?.phone);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).', field: 'name' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address for PDF delivery.', field: 'email' });
      return;
    }
    if (!isValidOptionalPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid 10 to 15 digit mobile number or leave it blank.', field: 'phone' });
      return;
    }

    const creds = getRazorpayCredentials();
    const merchantUpi = await resolveEffectiveMerchantUpi();

    if (!creds && !merchantUpi) {
      res.status(503).json({
        code: 'UPI_QR_NOT_CONFIGURED',
        error:
          'UPI QR checkout is not configured yet. Please contact support or configure server payment credentials.',
      });
      return;
    }

    const orderId = generateOrderId();
    const pollToken = createSignedReceiptToken({
      orderId,
      expiresAtMs: Date.now() + 2 * 60 * 60 * 1000,
      secret: DOWNLOAD_TOKEN_SECRET,
    });

    // Prefer automated Razorpay UPI QR when Razorpay credentials exist
    if (creds) {
      try {
        const rzpQr = await createRazorpayUpiQrCode({
          orderId,
          customerName: name,
          customerEmail: email,
          customerPhone: phone || undefined,
        });

        await store.createOrder({
          orderId,
          paymentMethod: 'razorpay_upi_qr',
          razorpayQrId: rzpQr.id,
          customerName: name,
          customerEmail: email,
          customerPhone: phone || undefined,
          amountPaise: SERVER_PRODUCT_CONFIG.pricePaise,
          currency: SERVER_PRODUCT_CONFIG.currency,
          status: 'created',
          emailSent: false,
          createdAt: new Date().toISOString(),
        });

        const upiIntentUrl =
          rzpQr.image_content && rzpQr.image_content.startsWith('upi://') ? rzpQr.image_content : undefined;
        const qrImageUrl = upiIntentUrl ? await generateQrDataUrl(upiIntentUrl) : rzpQr.image_url;

        res.status(201).json({
          provider: 'razorpay_qr',
          orderId,
          pollToken,
          qrId: rzpQr.id,
          qrImageUrl,
          upiIntentUrl,
          amountInr: SERVER_PRODUCT_CONFIG.priceInr,
          currency: SERVER_PRODUCT_CONFIG.currency,
          expiresAt: rzpQr.close_by ? new Date(rzpQr.close_by * 1000).toISOString() : undefined,
        });
        return;
      } catch (err) {
        if (!merchantUpi) {
          res.status(502).json({
            code: 'RAZORPAY_QR_FAILED',
            error:
              err instanceof Error
                ? `Unable to create Razorpay UPI QR: ${err.message}`
                : 'Unable to initialize Razorpay UPI QR right now.',
          });
          return;
        }
        // Fallback to direct merchant UPI QR if Razorpay QR API is unavailable on this account
      }
    }

    // Direct Merchant UPI QR flow (requires server-verified UTR before PDF delivery)
    if (merchantUpi) {
      try {
        const upiIntentUrl = merchantUpi.upiId
          ? buildUpiPaymentUri({
              upiId: merchantUpi.upiId,
              payeeName: merchantUpi.payeeName,
              orderId,
              amountInr: SERVER_PRODUCT_CONFIG.priceInr,
            })
          : undefined;

        const qrImageUrl = merchantUpi.customQrDataUrl
          ? merchantUpi.customQrDataUrl
          : upiIntentUrl
            ? await generateQrDataUrl(upiIntentUrl)
            : '';

        if (!qrImageUrl) {
          res.status(500).json({ error: 'Unable to generate UPI QR code right now.' });
          return;
        }

        await store.createOrder({
          orderId,
          paymentMethod: 'direct_upi_qr',
          upiVpa: merchantUpi.upiId || 'CUSTOM_QR',
          customerName: name,
          customerEmail: email,
          customerPhone: phone || undefined,
          amountPaise: SERVER_PRODUCT_CONFIG.pricePaise,
          currency: SERVER_PRODUCT_CONFIG.currency,
          status: 'created',
          emailSent: false,
          createdAt: new Date().toISOString(),
        });

        res.status(201).json({
          provider: 'direct_upi_qr',
          orderId,
          pollToken,
          payeeName: merchantUpi.payeeName,
          upiId: merchantUpi.upiId,
          qrImageUrl,
          upiIntentUrl,
          amountInr: SERVER_PRODUCT_CONFIG.priceInr,
          currency: SERVER_PRODUCT_CONFIG.currency,
        });
        return;
      } catch {
        res.status(500).json({ error: 'Unable to generate UPI QR code right now.' });
        return;
      }
    }
  });

  // Poll UPI QR Payment Status (only returns verified receipt once Razorpay or admin confirms payment)
  app.get('/api/payments/qr-status/:orderId', paymentLimiter, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.orderId, 64);
    const pollToken = sanitizeText(req.query.token, 300);

    const tokenCheck = verifySignedReceiptToken({
      token: pollToken,
      secret: DOWNLOAD_TOKEN_SECRET,
    });

    if (!tokenCheck.valid || tokenCheck.payload.orderId !== orderId) {
      res.status(401).json({ error: 'Invalid QR status token.' });
      return;
    }

    const order = await store.getOrderById(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (order.status === 'paid') {
      const receipt = await finalizePaidOrder({
        order,
        paymentId: order.razorpayPaymentId || order.upiUtr || 'VERIFIED',
        verifiedBy: order.verifiedBy || 'razorpay',
        baseUrl: getPublicBaseUrl(req),
      });
      res.json({ status: 'paid', receipt });
      return;
    }

    if (order.paymentMethod === 'razorpay_upi_qr' && order.razorpayQrId) {
      const payments = await fetchRazorpayQrPayments(order.razorpayQrId);
      const validPayment = payments.find(
        (p) =>
          (p.status === 'captured' || p.status === 'authorized') &&
          p.amount === SERVER_PRODUCT_CONFIG.pricePaise &&
          p.currency === SERVER_PRODUCT_CONFIG.currency
      );

      if (validPayment) {
        const receipt = await finalizePaidOrder({
          order,
          paymentId: validPayment.id,
          verifiedBy: 'razorpay',
          baseUrl: getPublicBaseUrl(req),
        });
        res.json({ status: 'paid', receipt });
        return;
      }
    }

    res.json({
      status: order.status,
      orderId: order.orderId,
      upiUtr: order.upiUtr,
    });
  });

  // Submit 12-digit UTR for Direct Merchant UPI QR Payment (records pending_verification; never auto-unlocks PDF)
  app.post('/api/payments/submit-upi-utr', paymentLimiter, async (req: Request, res: Response) => {
    const storeSettings = await getEffectiveStoreSettings();
    if (!storeSettings.checkoutEnabled) {
      res.status(503).json({ error: storeSettings.salesPausedMessage, code: 'CHECKOUT_PAUSED' });
      return;
    }
    if (!storeSettings.upiQrEnabled) {
      res.status(503).json({ error: 'UPI QR payments are currently disabled by the admin.', code: 'UPI_DISABLED' });
      return;
    }

    const orderId = sanitizeText(req.body?.orderId, 64);
    const pollToken = sanitizeText(req.body?.pollToken, 300);
    const utr = normalizeUpiUtr(req.body?.utr);

    const tokenCheck = verifySignedReceiptToken({
      token: pollToken,
      secret: DOWNLOAD_TOKEN_SECRET,
    });

    if (!tokenCheck.valid || tokenCheck.payload.orderId !== orderId) {
      res.status(401).json({ error: 'Session verification failed for this UPI order. Please reopen checkout.' });
      return;
    }

    if (!isValidUpiUtr(utr)) {
      res.status(400).json({
        error: 'Please enter a valid 10 to 24 character UPI Ref / UTR number (usually 12 digits).',
        field: 'utr',
      });
      return;
    }

    const claim = await store.claimUtrForOrder(orderId, utr);
    if (!claim.ok) {
      if (claim.reason === 'ORDER_NOT_FOUND') {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (claim.reason === 'ALREADY_PAID') {
        const paidOrder = await store.getOrderById(orderId);
        if (paidOrder) {
          const receipt = await finalizePaidOrder({
            order: paidOrder,
            paymentId: paidOrder.razorpayPaymentId || paidOrder.upiUtr || 'VERIFIED',
            verifiedBy: paidOrder.verifiedBy || 'admin',
            baseUrl: getPublicBaseUrl(req),
          });
          res.json({ status: 'paid', receipt });
          return;
        }
      }
      res.status(409).json({
        error: 'This UPI Ref / UTR number is already linked to another order. Please check your payment receipt.',
        field: 'utr',
      });
      return;
    }

    const baseUrl = getPublicBaseUrl(req);
    const adminRoute = await resolveEffectiveAdminRoute();
    await sendUpiPendingAdminAlertEmail({
      orderId: claim.order.orderId,
      utr,
      customerName: claim.order.customerName,
      customerEmail: claim.order.customerEmail,
      customerPhone: claim.order.customerPhone,
      supportEmail: storeSettings.supportEmail,
      adminUrl: `${baseUrl}${adminRoute.path}`,
    });

    res.status(200).json({
      status: 'pending_verification',
      orderId: claim.order.orderId,
      utr,
      customerName: claim.order.customerName,
      customerEmail: claim.order.customerEmail,
      amountInr: SERVER_PRODUCT_CONFIG.priceInr,
      pollToken,
      submittedAt: claim.order.upiSubmittedAt || new Date().toISOString(),
      message:
        'Your UPI transaction reference (UTR) has been received and is awaiting author verification. Once confirmed, your private PDF download link will activate here and be emailed to you.',
    });
  });

  // Direct One-Step UPI QR Submission (customer scans static QR shown immediately in checkout & enters name, email, and 12-digit UTR)
  app.post('/api/payments/submit-direct-upi', paymentLimiter, async (req: Request, res: Response) => {
    const storeSettings = await getEffectiveStoreSettings();
    if (!storeSettings.checkoutEnabled) {
      res.status(503).json({ error: storeSettings.salesPausedMessage, code: 'CHECKOUT_PAUSED' });
      return;
    }
    if (!storeSettings.upiQrEnabled) {
      res.status(503).json({ error: 'UPI QR payments are currently disabled by the admin.', code: 'UPI_DISABLED' });
      return;
    }

    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 180).toLowerCase();
    const phone = normalizeOptionalPhone(req.body?.phone);
    const utr = normalizeUpiUtr(req.body?.utr);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).', field: 'name' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address for PDF delivery.', field: 'email' });
      return;
    }
    if (!isValidOptionalPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid 10 to 15 digit mobile number or leave it blank.', field: 'phone' });
      return;
    }
    if (!isValidUpiUtr(utr)) {
      res.status(400).json({
        error: 'Please enter the valid 10 to 24 character UPI Ref / UTR number from your payment receipt (usually 12 digits).',
        field: 'utr',
      });
      return;
    }

    const merchantUpi = await resolveEffectiveMerchantUpi();
    if (!merchantUpi) {
      res.status(503).json({
        error: 'UPI QR checkout is not available right now. Please contact support.',
      });
      return;
    }

    const existingWithUtr = await store.getOrderByUpiUtr(utr);
    if (existingWithUtr) {
      res.status(409).json({
        error: 'This UPI Ref / UTR number is already linked to another order. Please check your payment receipt.',
        field: 'utr',
      });
      return;
    }

    const orderId = generateOrderId();
    const pollToken = createSignedReceiptToken({
      orderId,
      expiresAtMs: Date.now() + 2 * 60 * 60 * 1000,
      secret: DOWNLOAD_TOKEN_SECRET,
    });

    await store.createOrder({
      orderId,
      paymentMethod: 'direct_upi_qr',
      upiVpa: merchantUpi.upiId || 'DEFAULT_AUTHOR_QR',
      customerName: name,
      customerEmail: email,
      customerPhone: phone || undefined,
      amountPaise: SERVER_PRODUCT_CONFIG.pricePaise,
      currency: SERVER_PRODUCT_CONFIG.currency,
      status: 'created',
      emailSent: false,
      createdAt: new Date().toISOString(),
    });

    const claim = await store.claimUtrForOrder(orderId, utr);
    if (!claim.ok) {
      res.status(409).json({
        error: 'This UPI Ref / UTR number is already linked to another order. Please check your payment receipt.',
        field: 'utr',
      });
      return;
    }

    const baseUrl = getPublicBaseUrl(req);
    const adminRoute = await resolveEffectiveAdminRoute();
    await sendUpiPendingAdminAlertEmail({
      orderId: claim.order.orderId,
      utr,
      customerName: claim.order.customerName,
      customerEmail: claim.order.customerEmail,
      customerPhone: claim.order.customerPhone,
      supportEmail: storeSettings.supportEmail,
      adminUrl: `${baseUrl}${adminRoute.path}`,
    });

    res.status(201).json({
      status: 'pending_verification',
      orderId: claim.order.orderId,
      utr,
      customerName: claim.order.customerName,
      customerEmail: claim.order.customerEmail,
      amountInr: SERVER_PRODUCT_CONFIG.priceInr,
      pollToken,
      submittedAt: claim.order.upiSubmittedAt || new Date().toISOString(),
      message:
        'Your UPI transaction reference (UTR) has been received and is awaiting author verification. Once confirmed, your private PDF download link will activate here and be emailed to you.',
    });
  });

  // Standard Razorpay Order Creation (Cards, UPI, NetBanking, Wallets)
  app.post('/api/payments/create-order', paymentLimiter, async (req: Request, res: Response) => {
    const storeSettings = await getEffectiveStoreSettings();
    if (!storeSettings.checkoutEnabled) {
      res.status(503).json({ error: storeSettings.salesPausedMessage, code: 'CHECKOUT_PAUSED' });
      return;
    }
    if (!storeSettings.razorpayEnabled) {
      res.status(503).json({ error: 'Online Razorpay checkout is currently disabled by the admin.', code: 'RAZORPAY_DISABLED' });
      return;
    }

    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 180).toLowerCase();
    const phone = normalizeOptionalPhone(req.body?.phone);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).', field: 'name' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address for PDF delivery.', field: 'email' });
      return;
    }
    if (!isValidOptionalPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid 10 to 15 digit mobile number or leave it blank.', field: 'phone' });
      return;
    }

    const creds = getRazorpayCredentials();
    if (!creds) {
      res.status(503).json({
        code: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
        error:
          'Razorpay Test Mode keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server yet. Add your Razorpay credentials in environment settings to enable real checkout.',
      });
      return;
    }

    try {
      const orderId = generateOrderId();
      const rzpOrder = await createRazorpayOrder({
        orderId,
        customerName: name,
        customerEmail: email,
        customerPhone: phone || undefined,
      });

      await store.createOrder({
        orderId,
        paymentMethod: 'razorpay_checkout',
        razorpayOrderId: rzpOrder.id,
        customerName: name,
        customerEmail: email,
        customerPhone: phone || undefined,
        amountPaise: SERVER_PRODUCT_CONFIG.pricePaise,
        currency: SERVER_PRODUCT_CONFIG.currency,
        status: 'created',
        emailSent: false,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({
        orderId,
        razorpayOrderId: rzpOrder.id,
        amount: SERVER_PRODUCT_CONFIG.pricePaise,
        currency: SERVER_PRODUCT_CONFIG.currency,
        keyId: creds.keyId,
        mode: creds.keyId.startsWith('rzp_live_') ? 'live' : 'test',
        productName: SERVER_PRODUCT_CONFIG.title,
        customer: { name, email, phone },
      });
    } catch (err: unknown) {
      res.status(502).json({
        code: 'RAZORPAY_ORDER_FAILED',
        error:
          err instanceof Error
            ? `Unable to initialize payment gateway: ${err.message}`
            : 'Unable to initialize payment gateway right now. Please try again.',
      });
    }
  });

  // Verify Razorpay Payment Signature & Issue Time-Limited PDF Download Link
  app.post('/api/payments/verify', paymentLimiter, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.body?.orderId, 64);
    const razorpayOrderId = sanitizeText(req.body?.razorpay_order_id, 80);
    const razorpayPaymentId = sanitizeText(req.body?.razorpay_payment_id, 80);
    const razorpaySignature = sanitizeText(req.body?.razorpay_signature, 200);

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: 'Missing required payment verification fields.', code: 'MISSING_FIELDS' });
      return;
    }

    const creds = getRazorpayCredentials();
    if (!creds) {
      res.status(503).json({ error: 'Payment verification unavailable: gateway not configured.' });
      return;
    }

    const isSignatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      secret: creds.keySecret,
    });

    if (!isSignatureValid) {
      res.status(400).json({
        error: 'Payment signature verification failed. Do not worry — contact support with your payment reference if any amount was debited.',
        code: 'INVALID_SIGNATURE',
      });
      return;
    }

    const order =
      (orderId ? await store.getOrderById(orderId) : null) ||
      (await store.getOrderByRazorpayOrderId(razorpayOrderId));

    if (!order || order.razorpayOrderId !== razorpayOrderId) {
      res.status(404).json({ error: 'Order record not found for this payment.', code: 'ORDER_NOT_FOUND' });
      return;
    }

    const paymentDetails = await fetchRazorpayPayment(razorpayPaymentId);
    if (paymentDetails) {
      if (
        paymentDetails.order_id !== razorpayOrderId ||
        paymentDetails.amount !== SERVER_PRODUCT_CONFIG.pricePaise ||
        paymentDetails.currency !== SERVER_PRODUCT_CONFIG.currency ||
        (paymentDetails.status !== 'captured' && paymentDetails.status !== 'authorized')
      ) {
        res.status(400).json({
          error: 'Payment amount or status did not match the verified order.',
          code: 'PAYMENT_MISMATCH',
        });
        return;
      }
    }

    const receipt = await finalizePaidOrder({
      order,
      paymentId: razorpayPaymentId,
      verifiedBy: 'razorpay',
      baseUrl: getPublicBaseUrl(req),
    });

    res.status(200).json(receipt);
  });

  // Re-fetch verified receipt summary using signed receipt token
  app.get('/api/orders/:orderId', paymentLimiter, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.orderId, 64);
    const receiptToken = sanitizeText(req.query.receipt, 300);

    const verifiedReceipt = verifySignedReceiptToken({
      token: receiptToken,
      secret: DOWNLOAD_TOKEN_SECRET,
    });

    if (!verifiedReceipt.valid || verifiedReceipt.payload.orderId !== orderId) {
      res.status(401).json({ error: 'Invalid or expired order access token.' });
      return;
    }

    const order = await store.getOrderById(orderId);
    if (!order || order.status !== 'paid') {
      res.status(404).json({ error: 'Verified paid order not found.' });
      return;
    }

    const access = await issueDownloadAccess({
      orderId: order.orderId,
      baseUrl: getPublicBaseUrl(req),
    });

    res.json({
      verified: true,
      orderId: order.orderId,
      razorpayOrderId: order.razorpayOrderId || order.razorpayQrId || 'UPI_QR_DIRECT',
      razorpayPaymentId: order.razorpayPaymentId || order.upiUtr || 'VERIFIED',
      paymentMethod: order.paymentMethod,
      upiUtr: order.upiUtr,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      amountInr: SERVER_PRODUCT_CONFIG.priceInr,
      paidAt: order.paidAt,
      downloadPath: `/api/downloads/${encodeURIComponent(access.token)}`,
      downloadExpiresAt: access.expiresAt,
      maxDownloads: access.maxDownloads,
      emailSent: order.emailSent,
    });
  });

  // Resend download link for a verified paid order
  app.post('/api/orders/resend-link', supportLimiter, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.body?.orderId, 64);
    const email = sanitizeText(req.body?.email, 180).toLowerCase();

    if (!orderId || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide both your Order ID and the email address used at checkout.' });
      return;
    }

    const order = await store.getOrderById(orderId);
    if (order && order.status === 'paid' && order.customerEmail.toLowerCase() === email) {
      const storeSettings = await getEffectiveStoreSettings();
      const access = await issueDownloadAccess({
        orderId: order.orderId,
        baseUrl: getPublicBaseUrl(req),
        expiryHours: storeSettings.downloadExpiryHours,
        maxDownloads: storeSettings.downloadMaxAttempts,
      });
      await sendEbookDeliveryEmail({
        toEmail: order.customerEmail,
        customerName: order.customerName,
        orderId: order.orderId,
        paymentId: order.razorpayPaymentId || order.upiUtr || 'Verified',
        downloadUrl: access.downloadUrl,
        expiresAtIso: access.expiresAt,
        supportEmail: storeSettings.supportEmail,
      });
    }

    res.json({
      ok: true,
      message:
        'If a verified paid order matches those details, a fresh time-limited download link has been dispatched to your email. For immediate help, contact support with your payment reference.',
    });
  });

  // Secure Time-Limited PDF Download Endpoint
  app.get('/api/downloads/:token', downloadLimiter, async (req: Request, res: Response) => {
    const token = sanitizeText(req.params.token, 500);
    const verification = verifySignedDownloadToken({
      token,
      secret: DOWNLOAD_TOKEN_SECRET,
    });

    if (!verification.valid) {
      res.status(403).json({
        error: verification.reason,
        code: 'INVALID_OR_EXPIRED_TOKEN',
      });
      return;
    }

    const tokenRecord = await store.getDownloadToken(verification.payload.tokenId);
    if (!tokenRecord || tokenRecord.orderId !== verification.payload.orderId) {
      res.status(403).json({ error: 'Download link is not recognized.', code: 'TOKEN_NOT_FOUND' });
      return;
    }

    if (Date.now() > new Date(tokenRecord.expiresAt).getTime()) {
      res.status(410).json({ error: 'This download link has expired. Please request a fresh link from support.', code: 'TOKEN_EXPIRED' });
      return;
    }

    if (tokenRecord.downloadCount >= tokenRecord.maxDownloads) {
      res.status(403).json({
        error: 'This download link has reached its maximum download limit. Contact support with your Order ID for a fresh link.',
        code: 'DOWNLOAD_LIMIT_REACHED',
      });
      return;
    }

    const order = await store.getOrderById(tokenRecord.orderId);
    if (!order || order.status !== 'paid') {
      res.status(403).json({ error: 'Payment has not been verified for this order.', code: 'ORDER_NOT_PAID' });
      return;
    }

    const privatePdfPath = resolveConfiguredPdfFile();
    if (!privatePdfPath) {
      res.status(503).json({
        error:
          'Your order is verified, but the E-book PDF file is currently being synced to private storage. Please contact support with your Order ID for immediate delivery.',
        code: 'PDF_STORAGE_PENDING',
      });
      return;
    }

    await store.incrementDownloadCount(tokenRecord.tokenId);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${SERVER_PRODUCT_CONFIG.downloadFilename}"`
    );
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    const stream = fs.createReadStream(privatePdfPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ error: 'Unable to stream PDF file.' });
      }
    });
    stream.pipe(res);
  });

  // Author Admin Routes for Dashboard & Direct UPI UTR Verification (never uses localStorage or hardcoded passcodes)
  app.get('/api/admin/session', adminLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envUserId = normalizeAdminUserId(process.env.ADMIN_USER_ID);
    const creds = await store.getAdminCredentials();
    const needsSetup = !envPasscode && !creds.passwordHash;
    const setupLockedOnSharedHost = needsSetup && isSharedPublicHost(req);
    const requiresUserId = envPasscode ? Boolean(envUserId) : needsSetup || Boolean(creds.userId);
    const token = getBearerToken(req);
    const tokenCheck = verifySignedAdminToken({ token, secret: DOWNLOAD_TOKEN_SECRET });

    if (tokenCheck.valid) {
      const adminRoute = await resolveEffectiveAdminRoute();
      res.json({
        authenticated: true,
        needsSetup: false,
        setupLockedOnSharedHost: false,
        requiresUserId,
        configuredViaEnv: Boolean(envPasscode),
        userId: tokenCheck.payload.userId || envUserId || creds.userId || 'admin',
        adminPath: adminRoute.path,
        adminRouteSlug: adminRoute.slug,
        routeLockedViaEnv: adminRoute.lockedByEnv,
      });
      return;
    }

    res.json({
      authenticated: false,
      needsSetup: setupLockedOnSharedHost ? false : needsSetup,
      setupLockedOnSharedHost,
      requiresUserId,
      configuredViaEnv: Boolean(envPasscode),
    });
  });

  app.post('/api/admin/setup', adminLimiter, async (req: Request, res: Response) => {
    if (isSharedPublicHost(req)) {
      res.status(403).json({
        error: 'First-time admin setup is restricted to the private Development URL only.',
      });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const creds = await store.getAdminCredentials();
    if (envPasscode || creds.passwordHash) {
      res.status(403).json({ error: 'Admin credentials are already configured.' });
      return;
    }

    const userId = normalizeAdminUserId(req.body?.userId);
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const hasCustomSlugInput = typeof req.body?.adminSlug === 'string' && req.body.adminSlug.trim().length > 0;
    const envAdminPath = (process.env.ADMIN_PATH || '').trim();
    let parsedSlug = '';
    if (hasCustomSlugInput && !envAdminPath) {
      const slugCheck = normalizeAdminRouteSlug(req.body.adminSlug);
      if (!slugCheck.ok) {
        res.status(400).json({ error: slugCheck.error });
        return;
      }
      parsedSlug = slugCheck.slug;
    }

    if (!isValidAdminUserId(userId)) {
      res.status(400).json({
        error: 'Please enter a valid Admin User ID (3 to 64 characters: letters, numbers, ., _, -, or @).',
      });
      return;
    }
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Please choose an admin password between 8 and 128 characters.' });
      return;
    }

    const hash = hashAdminPasswordScrypt(passcode);
    const claimed = await store.claimAdminCredentialsOnce(userId, hash);
    if (!claimed) {
      res.status(403).json({ error: 'Admin credentials were already claimed.' });
      return;
    }

    if (parsedSlug) {
      await store.saveAdminRouteSlug(parsedSlug);
    }
    const effectiveRoute = await resolveEffectiveAdminRoute();

    const token = createSignedAdminToken({
      expiresAtMs: Date.now() + 8 * 60 * 60 * 1000,
      secret: DOWNLOAD_TOKEN_SECRET,
      userId,
    });
    res.status(201).json({
      token,
      userId,
      adminPath: effectiveRoute.path,
      adminRouteSlug: effectiveRoute.slug,
      routeLockedViaEnv: effectiveRoute.lockedByEnv,
    });
  });

  app.post('/api/admin/login', adminLimiter, async (req: Request, res: Response) => {
    const userId = normalizeAdminUserId(req.body?.userId);
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envUserId = normalizeAdminUserId(process.env.ADMIN_USER_ID);
    const creds = await store.getAdminCredentials();

    let authorized = false;
    let resolvedUserId = userId;

    if (envPasscode) {
      const passOk = verifyAdminPasscodeConstantTime(passcode, envPasscode);
      const userOk = envUserId ? verifyAdminUserIdConstantTime(userId, envUserId) : true;
      authorized = passOk && userOk;
      resolvedUserId = envUserId || userId || 'admin';
    } else if (creds.passwordHash) {
      const passOk = verifyAdminPasswordScrypt(passcode, creds.passwordHash);
      const userOk = creds.userId ? verifyAdminUserIdConstantTime(userId, creds.userId) : true;
      authorized = passOk && userOk;
      resolvedUserId = creds.userId || userId || 'admin';
    } else {
      res.status(400).json({ error: 'No admin account configured yet. Complete first-run setup first.' });
      return;
    }

    if (!authorized) {
      res.status(401).json({ error: 'Invalid User ID or password.' });
      return;
    }

    const token = createSignedAdminToken({
      expiresAtMs: Date.now() + 8 * 60 * 60 * 1000,
      secret: DOWNLOAD_TOKEN_SECRET,
      userId: resolvedUserId,
    });
    res.json({ token, userId: resolvedUserId });
  });

  app.get('/api/admin/orders', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    const [orders, sampleLeads, supportTickets] = await Promise.all([
      store.listOrders(),
      store.listSampleLeads(),
      store.listSupportTickets(),
    ]);
    res.json({ orders, sampleLeads, supportTickets });
  });

  app.get('/api/admin/upi-settings', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    const creds = getRazorpayCredentials();
    const envUpi = getMerchantUpiConfig();
    const saved = await store.getMerchantUpiSettings();
    const pdfPath = resolveConfiguredPdfFile();
    const pdfStat = pdfPath ? await fsp.stat(pdfPath).catch(() => null) : null;
    const customCover = resolveCustomBookCover();
    res.json({
      razorpayConfigured: Boolean(creds),
      envUpiConfigured: Boolean(envUpi),
      envUpiId: envUpi?.upiId,
      envPayeeName: envUpi?.payeeName,
      defaultQrImageUrl: DEFAULT_AUTHOR_UPI_QR_PATH,
      fullPdfUploaded: Boolean(pdfPath && pdfStat && pdfStat.size > 0),
      fullPdfSizeBytes: pdfStat?.size || 0,
      customBookCoverUrl: customCover ? `/api/book-cover?v=${customCover.mtimeMs}` : undefined,
      savedSettings: saved || null,
    });
  });

  app.post(
    '/api/admin/upload-pdf',
    adminLimiter,
    requireAdmin,
    express.raw({ type: ['application/pdf', 'application/octet-stream'], limit: '50mb' }),
    async (req: Request, res: Response) => {
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length < 100 || buf.length > 50 * 1024 * 1024) {
        res.status(400).json({ error: 'Please upload a valid PDF file (under 50 MB).' });
        return;
      }

      if (!hasPdfMagicHeader(buf)) {
        res.status(400).json({ error: 'The uploaded file is not a valid PDF document.' });
        return;
      }

      let pageCount = 0;
      try {
        const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
        pageCount = pdfDoc.getPageCount();
        if (pageCount < 1) {
          res.status(400).json({ error: 'The uploaded PDF appears to have zero pages.' });
          return;
        }
      } catch {
        res.status(400).json({ error: 'Unable to parse this PDF file. Please verify it is not corrupted.' });
        return;
      }

      const configuredPdf = (process.env.PRIVATE_PDF_PATH || 'private_storage/6000-english-learning-entries.pdf').trim();
      const relPdfName = configuredPdf.startsWith('private_storage/')
        ? configuredPdf.slice('private_storage/'.length)
        : path.basename(configuredPdf);
      const targetPath = resolveConfinedPrivateFile(PRIVATE_STORAGE_DIR, relPdfName);
      const tmpPath = `${targetPath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      await fsp.mkdir(PRIVATE_STORAGE_DIR, { recursive: true });
      await fsp.writeFile(tmpPath, buf);
      await fsp.rename(tmpPath, targetPath);

      res.json({
        ok: true,
        sizeBytes: buf.length,
        pageCount,
      });
    }
  );

  app.delete('/api/admin/upload-pdf', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    const configuredPdf = (process.env.PRIVATE_PDF_PATH || 'private_storage/6000-english-learning-entries.pdf').trim();
    const relPdfName = configuredPdf.startsWith('private_storage/')
      ? configuredPdf.slice('private_storage/'.length)
      : path.basename(configuredPdf);
    const targetPath = resolveConfinedPrivateFile(PRIVATE_STORAGE_DIR, relPdfName);
    await fsp.unlink(targetPath).catch(() => undefined);
    res.json({ ok: true });
  });

  app.post(
    '/api/admin/upload-cover',
    adminLimiter,
    requireAdmin,
    express.raw({ type: ['image/png', 'image/jpeg', 'image/webp', 'application/octet-stream'], limit: '5mb' }),
    async (req: Request, res: Response) => {
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length < 16 || buf.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Please upload a PNG, JPG, or WebP cover image (under 5 MB).' });
        return;
      }

      const detected = detectSafeRasterImageType(buf);
      if (!detected) {
        res.status(400).json({ error: 'Unsupported image format. Only PNG, JPG, and WebP images are allowed.' });
        return;
      }

      await fsp.mkdir(DATA_DIR, { recursive: true });
      for (const oldName of ['book-cover.png', 'book-cover.jpg', 'book-cover.webp']) {
        const oldPath = resolveConfinedPrivateFile(DATA_DIR, oldName);
        await fsp.unlink(oldPath).catch(() => undefined);
      }

      const targetPath = resolveConfinedPrivateFile(DATA_DIR, `book-cover.${detected.ext}`);
      const tmpPath = `${targetPath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      await fsp.writeFile(tmpPath, buf);
      await fsp.rename(tmpPath, targetPath);

      res.json({
        ok: true,
        customBookCoverUrl: `/api/book-cover?v=${Date.now()}`,
      });
    }
  );

  app.delete('/api/admin/upload-cover', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    for (const oldName of ['book-cover.png', 'book-cover.jpg', 'book-cover.webp']) {
      const oldPath = resolveConfinedPrivateFile(DATA_DIR, oldName);
      await fsp.unlink(oldPath).catch(() => undefined);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/upi-settings', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const upiId = normalizeUpiId(req.body?.upiId);
    const payeeName = sanitizeText(req.body?.payeeName, 60) || SERVER_PRODUCT_CONFIG.author;
    const clearCustomQr = req.body?.clearCustomQr === true;
    const rawQr = typeof req.body?.customQrDataUrl === 'string' ? req.body.customQrDataUrl.trim() : '';

    if (upiId && !isValidUpiId(upiId)) {
      res.status(400).json({ error: 'Please enter a valid UPI ID (for example, yourname@okaxis or 9876543210@ybl).' });
      return;
    }

    if (!clearCustomQr && rawQr && !isValidSafeQrDataUrl(rawQr)) {
      res.status(400).json({ error: 'Uploaded QR must be a PNG, JPG, or WebP image under 320 KB.' });
      return;
    }

    const existing = await store.getMerchantUpiSettings();
    const finalQr = clearCustomQr ? undefined : rawQr || existing?.customQrDataUrl;

    if (!upiId && !finalQr) {
      res.status(400).json({ error: 'Provide either a Merchant UPI ID or upload a UPI QR code image.' });
      return;
    }

    const saved = await store.saveMerchantUpiSettings({
      upiId: upiId || undefined,
      payeeName,
      customQrDataUrl: finalQr || undefined,
      updatedAt: new Date().toISOString(),
    });
    res.json({ ok: true, savedSettings: saved });
  });

  app.delete('/api/admin/upi-settings', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    await store.clearMerchantUpiSettings();
    res.json({ ok: true });
  });

  app.post('/api/admin/credentials', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(403).json({
        error: 'Admin credentials are managed by environment secrets (ADMIN_USER_ID / ADMIN_PASSCODE). Update them in environment settings.',
      });
      return;
    }

    const creds = await store.getAdminCredentials();
    if (!creds.passwordHash) {
      res.status(400).json({ error: 'No stored admin account found.' });
      return;
    }

    const currentPasscode = typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode.trim() : '';
    const newUserIdRaw = req.body?.newUserId;
    const newPasscode = typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';

    if (!verifyAdminPasswordScrypt(currentPasscode, creds.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const nextUserId = newUserIdRaw ? normalizeAdminUserId(newUserIdRaw) : creds.userId || '';
    if (!isValidAdminUserId(nextUserId)) {
      res.status(400).json({
        error: 'Please enter a valid Admin User ID (3 to 64 characters: letters, numbers, ., _, -, or @).',
      });
      return;
    }

    let nextHash = creds.passwordHash;
    if (newPasscode) {
      if (newPasscode.length < 8 || newPasscode.length > 128) {
        res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
        return;
      }
      nextHash = hashAdminPasswordScrypt(newPasscode);
    }

    await store.updateAdminCredentials(nextUserId, nextHash);
    const token = createSignedAdminToken({
      expiresAtMs: Date.now() + 8 * 60 * 60 * 1000,
      secret: DOWNLOAD_TOKEN_SECRET,
      userId: nextUserId,
    });
    res.json({ ok: true, userId: nextUserId, token });
  });

  app.post('/api/admin/route-slug', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const currentRoute = await resolveEffectiveAdminRoute();
    if (currentRoute.lockedByEnv) {
      res.status(403).json({
        error: 'Private admin URL is locked by the ADMIN_PATH environment variable.',
      });
      return;
    }

    const wantRandom = req.body?.generateRandom === true;
    const candidate = wantRandom
      ? generateRandomAdminSlug(crypto.randomBytes(4).toString('hex'))
      : req.body?.slug;
    const parsed = normalizeAdminRouteSlug(candidate);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    await store.saveAdminRouteSlug(parsed.slug);
    const activePath = parsed.slug ? `/${parsed.slug}` : '/admin';
    res.json({
      ok: true,
      slug: parsed.slug,
      adminPath: activePath,
    });
  });

  app.get('/api/admin/store-settings', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    const saved = await store.getStorefrontSettings();
    const settings = await getEffectiveStoreSettings();
    const creds = getRazorpayCredentials();
    res.json({
      settings,
      hasCustomOverrides: Boolean(saved),
      razorpayConfigured: Boolean(creds),
    });
  });

  app.post('/api/admin/store-settings', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const validation = validateStorefrontSettingsPayload(
      (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>,
      getDefaultEnvStoreConfig()
    );
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const saved = await store.saveStorefrontSettings(validation.settings);
    const existingContent = await store.getSiteContent();
    if (existingContent) {
      const synced = resolveEffectiveSiteContent(existingContent);
      synced.header.brandTitle = saved.bookTitle;
      synced.pricing.cardTitle = saved.bookTitle;
      synced.author.name = saved.authorName;
      synced.header.brandSubtitle = `By ${saved.authorName}`;
      synced.hero.headline = saved.heroHeadline;
      synced.hero.subheadline = saved.heroSubheadline;
      synced.updatedAt = saved.updatedAt;
      await store.saveSiteContent(synced);
    }
    res.json({ ok: true, settings: saved });
  });

  app.delete('/api/admin/store-settings', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    await store.clearStorefrontSettings();
    const settings = await getEffectiveStoreSettings();
    res.json({ ok: true, settings });
  });

  app.get('/api/admin/site-content', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    const [saved, content] = await Promise.all([store.getSiteContent(), getEffectiveSiteContent()]);
    const { mediaSlots } = getPublicMediaInfo();
    res.json({
      content,
      hasCustomContent: Boolean(saved),
      mediaSlots,
    });
  });

  app.post('/api/admin/site-content', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const validation = validateSiteContentPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const savedContent = await store.saveSiteContent(validation.content);
    const savedStore = await store.getStorefrontSettings();
    if (savedStore) {
      await store.saveStorefrontSettings({
        ...savedStore,
        bookTitle: savedContent.header.brandTitle,
        authorName: savedContent.author.name,
        heroHeadline: savedContent.hero.headline,
        heroSubheadline: savedContent.hero.subheadline,
        updatedAt: savedContent.updatedAt,
      });
    }
    const { mediaSlots } = getPublicMediaInfo();
    res.json({ ok: true, content: savedContent, mediaSlots });
  });

  app.delete('/api/admin/site-content', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    await store.clearSiteContent();
    const content = await getEffectiveSiteContent();
    const { mediaSlots } = getPublicMediaInfo();
    res.json({ ok: true, content, mediaSlots });
  });

  app.post(
    '/api/admin/media/:slot',
    adminLimiter,
    requireAdmin,
    express.raw({ type: ['image/png', 'image/jpeg', 'image/webp', 'application/octet-stream'], limit: '5mb' }),
    async (req: Request, res: Response) => {
      const slot = req.params.slot;
      if (!isValidMediaSlot(slot)) {
        res.status(400).json({ error: 'Invalid media slot.' });
        return;
      }

      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length < 16 || buf.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Please upload a PNG, JPG, or WebP image (under 5 MB).' });
        return;
      }

      const detected = detectSafeRasterImageType(buf);
      if (!detected) {
        res.status(400).json({ error: 'Unsupported image format. Only PNG, JPG, and WebP images are allowed.' });
        return;
      }

      const base = getMediaSlotBasename(slot);
      await fsp.mkdir(DATA_DIR, { recursive: true });
      for (const ext of ['png', 'jpg', 'webp']) {
        const oldPath = resolveConfinedPrivateFile(DATA_DIR, `${base}.${ext}`);
        await fsp.unlink(oldPath).catch(() => undefined);
      }

      const targetPath = resolveConfinedPrivateFile(DATA_DIR, `${base}.${detected.ext}`);
      const tmpPath = `${targetPath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      await fsp.writeFile(tmpPath, buf);
      await fsp.rename(tmpPath, targetPath);

      const content = await getEffectiveSiteContent();
      if (slot === 'hero-cover') {
        content.hero.showImage = true;
      } else if (slot === 'author-avatar') {
        content.author.showAvatarImage = true;
      } else if (slot.startsWith('gallery-')) {
        const idx = Number(slot.slice('gallery-'.length));
        if (content.preview.items[idx]) {
          content.preview.items[idx].showImage = true;
        }
      }
      content.updatedAt = new Date().toISOString();
      await store.saveSiteContent(content);

      const { mediaSlots } = getPublicMediaInfo();
      res.json({
        ok: true,
        slot,
        url: mediaSlots[slot].url,
        mediaSlots,
        content,
      });
    }
  );

  app.delete('/api/admin/media/:slot', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const slot = req.params.slot;
    if (!isValidMediaSlot(slot)) {
      res.status(400).json({ error: 'Invalid media slot.' });
      return;
    }

    const base = getMediaSlotBasename(slot);
    for (const ext of ['png', 'jpg', 'webp']) {
      const oldPath = resolveConfinedPrivateFile(DATA_DIR, `${base}.${ext}`);
      await fsp.unlink(oldPath).catch(() => undefined);
    }

    const shouldHide = req.query.hide === 'true';
    const content = await getEffectiveSiteContent();
    if (shouldHide) {
      if (slot === 'hero-cover') {
        content.hero.showImage = false;
      } else if (slot === 'author-avatar') {
        content.author.showAvatarImage = false;
      } else if (slot.startsWith('gallery-')) {
        const idx = Number(slot.slice('gallery-'.length));
        if (content.preview.items[idx]) {
          content.preview.items[idx].showImage = false;
        }
      }
      content.updatedAt = new Date().toISOString();
      await store.saveSiteContent(content);
    } else if (slot === 'author-avatar') {
      content.author.showAvatarImage = false;
      content.updatedAt = new Date().toISOString();
      await store.saveSiteContent(content);
    }

    const { mediaSlots } = getPublicMediaInfo();
    res.json({ ok: true, slot, mediaSlots, content });
  });

  app.get('/api/admin/download-pdf', adminLimiter, requireAdmin, async (_req: Request, res: Response) => {
    const privatePdfPath = resolveConfiguredPdfFile();
    if (!privatePdfPath) {
      res.status(404).json({ error: 'No full PDF has been uploaded yet.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${SERVER_PRODUCT_CONFIG.downloadFilename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(privatePdfPath);
  });

  app.post('/api/admin/orders/:orderId/verify-upi', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.orderId, 64);
    const order = await store.getOrderById(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const receipt = await finalizePaidOrder({
      order,
      paymentId: order.upiUtr || order.razorpayPaymentId || `UPI-${order.orderId}`,
      verifiedBy: 'admin',
      baseUrl: getPublicBaseUrl(req),
    });

    res.json({ ok: true, receipt });
  });

  app.post('/api/admin/orders/:orderId/resend-link', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.orderId, 64);
    const order = await store.getOrderById(orderId);
    if (!order || order.status !== 'paid') {
      res.status(404).json({ error: 'Verified paid order not found.' });
      return;
    }

    const storeSettings = await getEffectiveStoreSettings();
    const access = await issueDownloadAccess({
      orderId: order.orderId,
      baseUrl: getPublicBaseUrl(req),
      expiryHours: storeSettings.downloadExpiryHours,
      maxDownloads: storeSettings.downloadMaxAttempts,
    });

    const emailResult = await sendEbookDeliveryEmail({
      toEmail: order.customerEmail,
      customerName: order.customerName,
      orderId: order.orderId,
      paymentId: order.razorpayPaymentId || order.upiUtr || 'Verified',
      downloadUrl: access.downloadUrl,
      expiresAtIso: access.expiresAt,
      supportEmail: storeSettings.supportEmail,
    });

    await store.updateOrder(order.orderId, {
      emailSent: order.emailSent || emailResult.sent,
      emailLastError: emailResult.reason,
    });

    res.json({
      ok: true,
      downloadUrl: access.downloadUrl,
      expiresAt: access.expiresAt,
      emailSent: emailResult.sent,
      message: emailResult.sent
        ? `Fresh download link emailed to ${order.customerEmail}.`
        : 'Fresh download link generated (SMTP not configured on server — copy link below to share manually).',
    });
  });

  app.delete('/api/admin/orders/:orderId', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.orderId, 64);
    const deleted = await store.deleteOrder(orderId);
    if (!deleted) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/orders/:orderId/reject-upi', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.orderId, 64);
    const reason = sanitizeText(req.body?.reason, 240) || 'UPI UTR could not be matched with bank statement.';
    const order = await store.getOrderById(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.status === 'paid') {
      res.status(400).json({ error: 'Paid orders cannot be rejected.' });
      return;
    }
    const updated = await store.updateOrder(orderId, {
      status: 'failed',
      failureReason: reason,
    });
    res.json({ ok: true, order: updated });
  });

  app.delete('/api/admin/sample-leads/:id', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const deleted = await store.deleteSampleLead(id);
    if (!deleted) {
      res.status(404).json({ error: 'Sample lead not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/support-tickets/:ticketId', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const ticketId = sanitizeText(req.params.ticketId, 64);
    const status = req.body?.status === 'resolved' ? 'resolved' : 'open';
    const updated = await store.updateSupportTicketStatus(ticketId, status);
    if (!updated) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    res.json({ ok: true, ticket: updated });
  });

  app.delete('/api/admin/support-tickets/:ticketId', adminLimiter, requireAdmin, async (req: Request, res: Response) => {
    const ticketId = sanitizeText(req.params.ticketId, 64);
    const deleted = await store.deleteSupportTicket(ticketId);
    if (!deleted) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Support & Delivery Help Form Endpoint
  app.post('/api/support', supportLimiter, async (req: Request, res: Response) => {
    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 180).toLowerCase();
    const orderId = sanitizeText(req.body?.orderId, 64);
    const message = sanitizeText(req.body?.message, 2000);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name.', field: 'name' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.', field: 'email' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Please write at least 10 characters describing how we can help.', field: 'message' });
      return;
    }

    const ticketId = generateTicketId();
    const record = await store.createSupportTicket({
      ticketId,
      name,
      email,
      orderId: orderId || undefined,
      message,
      createdAt: new Date().toISOString(),
    });

    const storeSettings = await getEffectiveStoreSettings();
    await sendSupportNotificationEmail({
      ticketId: record.ticketId,
      name: record.name,
      email: record.email,
      orderId: record.orderId,
      message: record.message,
      supportEmail: storeSettings.supportEmail,
    });

    res.status(201).json({
      ticketId: record.ticketId,
      message: `Thank you, ${record.name}. Your support request (${record.ticketId}) has been recorded and our team will reply to ${record.email}.`,
    });
  });

  // Dynamic robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const base = getPublicBaseUrl(req);
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /private_storage/',
        'Disallow: /data/',
        'Disallow: /order/',
        '',
        `Sitemap: ${base}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = getPublicBaseUrl(req);
    const urls = [
      { loc: `${base}/`, priority: '1.0', changefreq: 'weekly' },
      { loc: `${base}/privacy-policy`, priority: '0.4', changefreq: 'monthly' },
      { loc: `${base}/terms-and-conditions`, priority: '0.4', changefreq: 'monthly' },
      { loc: `${base}/refund-policy`, priority: '0.4', changefreq: 'monthly' },
      { loc: `${base}/delivery-policy`, priority: '0.4', changefreq: 'monthly' },
      { loc: `${base}/contact`, priority: '0.6', changefreq: 'monthly' },
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Never serve admin.html directly as a static file
  app.get('/admin.html', (_req, res) => {
    res.status(404).type('text/plain').send('404 Not Found');
  });

  // Ensure unknown /api/* endpoints return JSON 404 instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    const adminHtmlPath = path.resolve(process.cwd(), 'admin.html');
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const reqPath = req.path.replace(/\/+$/, '') || '/';
      if (reqPath.toLowerCase() === '/admin.html') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }
      const adminRoute = await resolveEffectiveAdminRoute();
      if (reqPath === adminRoute.path) {
        const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
        const creds = await store.getAdminCredentials();
        if (!envPasscode && !creds.passwordHash && isSharedPublicHost(req)) {
          res.status(404).type('text/plain').send('404 Not Found');
          return;
        }
        try {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
          const rawHtml = await fsp.readFile(adminHtmlPath, 'utf8');
          const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
        } catch (err) {
          next(err);
        }
        return;
      }
      if (reqPath.toLowerCase() === '/admin' && adminRoute.path !== '/admin') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const reqPath = req.path.replace(/\/+$/, '') || '/';
      if (reqPath.toLowerCase() === '/admin.html') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }
      const adminRoute = await resolveEffectiveAdminRoute();
      if (reqPath === adminRoute.path) {
        const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
        const creds = await store.getAdminCredentials();
        if (!envPasscode && !creds.passwordHash && isSharedPublicHost(req)) {
          res.status(404).type('text/plain').send('404 Not Found');
          return;
        }
        res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        res.sendFile(path.join(distDir, 'admin.html'));
        return;
      }
      if (reqPath.toLowerCase() === '/admin' && adminRoute.path !== '/admin') {
        res.status(404).type('text/plain').send('404 Not Found');
        return;
      }
      next();
    });
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`6000 English Learning Entries server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
