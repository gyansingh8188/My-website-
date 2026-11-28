import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import path from 'node:path';
import {
  SERVER_PRODUCT_CONFIG,
  buildUpiPaymentUri,
  createSignedAdminToken,
  createSignedDownloadToken,
  createSignedReceiptToken,
  detectSafeRasterImageType,
  generateOrderId,
  hasPdfMagicHeader,
  hashAdminPasswordScrypt,
  isValidAdminUserId,
  isValidSafeQrDataUrl,
  isValidUpiId,
  isValidUpiUtr,
  normalizeAdminUserId,
  normalizeUpiUtr,
  resolveConfinedPrivateFile,
  verifyAdminPasscodeConstantTime,
  verifyAdminPasswordScrypt,
  verifyAdminUserIdConstantTime,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifySignedAdminToken,
  verifySignedDownloadToken,
  verifySignedReceiptToken,
} from './security';

test('server enforces fixed ₹199 INR price invariant', () => {
  assert.equal(SERVER_PRODUCT_CONFIG.priceInr, 199);
  assert.equal(SERVER_PRODUCT_CONFIG.pricePaise, 19900);
  assert.equal(SERVER_PRODUCT_CONFIG.currency, 'INR');
});

test('generateOrderId follows ENG6K-YYYYMMDD-XXXXXX format', () => {
  const id = generateOrderId(new Date('2026-11-23T08:00:00Z'));
  assert.match(id, /^ENG6K-20261123-[0-9A-F]{6}$/);
});

test('verifyRazorpayPaymentSignature validates authentic HMAC-SHA256 signatures and rejects tampering', () => {
  const secret = 'test_secret_key_for_unit_test_only';
  const orderId = 'order_Q1234567890';
  const paymentId = 'pay_Q0987654321';
  const validSig = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSig,
      secret,
    }),
    true
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: `${validSig.slice(0, -2)}00`,
      secret,
    }),
    false
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: 'pay_TAMPERED',
      razorpaySignature: validSig,
      secret,
    }),
    false
  );
});

test('verifyRazorpayWebhookSignature validates raw payload HMAC-SHA256', () => {
  const webhookSecret = 'whsec_unit_test_secret';
  const rawBody = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_123' } } } });
  const sig = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: sig, webhookSecret }), true);
  assert.equal(verifyRazorpayWebhookSignature({ rawBody: `${rawBody} `, signature: sig, webhookSecret }), false);
});

test('signed download tokens verify valid payloads, reject tampering, and enforce expiration', () => {
  const secret = 'download_signing_secret_unit_test';
  const now = 1_760_000_000_000;
  const token = createSignedDownloadToken({
    orderId: 'ENG6K-20261123-ABCDEF',
    tokenId: 'tok_001',
    expiresAtMs: now + 3600_000,
    secret,
  });

  const ok = verifySignedDownloadToken({ token, secret, nowMs: now + 1000 });
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.payload.orderId, 'ENG6K-20261123-ABCDEF');
    assert.equal(ok.payload.tokenId, 'tok_001');
  }

  const expired = verifySignedDownloadToken({ token, secret, nowMs: now + 3600_001 });
  assert.equal(expired.valid, false);

  const tampered = verifySignedDownloadToken({ token: `${token}x`, secret, nowMs: now + 1000 });
  assert.equal(tampered.valid, false);
});

test('signed receipt tokens verify only matching secrets and non-expired tokens', () => {
  const secret = 'receipt_secret_unit_test';
  const now = 1_760_000_000_000;
  const token = createSignedReceiptToken({
    orderId: 'ENG6K-20261123-112233',
    expiresAtMs: now + 60_000,
    secret,
  });

  const ok = verifySignedReceiptToken({ token, secret, nowMs: now + 5000 });
  assert.equal(ok.valid, true);
  assert.equal(verifySignedReceiptToken({ token, secret: 'wrong', nowMs: now + 5000 }).valid, false);
  assert.equal(verifySignedReceiptToken({ token, secret, nowMs: now + 61_000 }).valid, false);
});

test('resolveConfinedPrivateFile blocks directory traversal attempts', () => {
  const baseDir = path.resolve('/tmp/ebook-private-storage');
  const safePath = resolveConfinedPrivateFile(baseDir, '6000-english-learning-entries.pdf');
  assert.equal(safePath, path.join(baseDir, '6000-english-learning-entries.pdf'));

  assert.throws(() => resolveConfinedPrivateFile(baseDir, '../.env'), /Blocked file path/);
  assert.throws(() => resolveConfinedPrivateFile(baseDir, '../../etc/passwd'), /Blocked file path/);
});

test('UPI ID, UTR validation, and NPCI deep link builder work accurately', () => {
  assert.equal(isValidUpiId('gyan.singh@okaxis'), true);
  assert.equal(isValidUpiId('invalid-upi'), false);

  assert.equal(normalizeUpiUtr(' 4321 9876 5432 '), '432198765432');
  assert.equal(isValidUpiUtr('432198765432'), true);
  assert.equal(isValidUpiUtr('12345'), false);

  const uri = buildUpiPaymentUri({
    upiId: 'gyan@okaxis',
    payeeName: 'Gyan Singh',
    orderId: 'ENG6K-20261123-ABC123',
  });
  assert.ok(uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('pa=gyan%40okaxis'));
  assert.ok(uri.includes('am=199.00'));
  assert.ok(uri.includes('cu=INR'));
  assert.ok(uri.includes('tr=ENG6K-20261123-ABC123'));
});

test('scrypt admin hashing, User ID verification, and signed admin tokens verify properly', () => {
  const hash = hashAdminPasswordScrypt('StrongPass#2026');
  assert.equal(verifyAdminPasswordScrypt('StrongPass#2026', hash), true);
  assert.equal(verifyAdminPasswordScrypt('WrongPass#2026', hash), false);
  assert.equal(verifyAdminPasscodeConstantTime('secret-123', 'secret-123'), true);
  assert.equal(verifyAdminPasscodeConstantTime('secret-124', 'secret-123'), false);

  assert.equal(normalizeAdminUserId('  Gyan.Admin  '), 'gyan.admin');
  assert.equal(isValidAdminUserId('gyan.admin'), true);
  assert.equal(isValidAdminUserId('gyanm775@gmail.com'), true);
  assert.equal(isValidAdminUserId('ab'), false);
  assert.equal(isValidAdminUserId('bad user!'), false);
  assert.equal(verifyAdminUserIdConstantTime('Gyan.Admin', 'gyan.admin'), true);
  assert.equal(verifyAdminUserIdConstantTime('other.admin', 'gyan.admin'), false);

  const now = 1_760_000_000_000;
  const adminToken = createSignedAdminToken({ expiresAtMs: now + 60_000, secret: 'admin-key', userId: 'gyan.admin' });
  const verified = verifySignedAdminToken({ token: adminToken, secret: 'admin-key', nowMs: now + 1000 });
  assert.equal(verified.valid, true);
  if (verified.valid) {
    assert.equal(verified.payload.userId, 'gyan.admin');
  }
  assert.equal(verifySignedAdminToken({ token: adminToken, secret: 'wrong-key', nowMs: now + 1000 }).valid, false);
  assert.equal(verifySignedAdminToken({ token: adminToken, secret: 'admin-key', nowMs: now + 61_000 }).valid, false);
});

test('isValidSafeQrDataUrl allows safe raster QR data URLs and blocks SVG/XSS/external URLs', () => {
  assert.equal(isValidSafeQrDataUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ'), true);
  assert.equal(isValidSafeQrDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ=='), true);
  assert.equal(isValidSafeQrDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isValidSafeQrDataUrl('https://evil.example/qr.png'), false);
  assert.equal(isValidSafeQrDataUrl('javascript:alert(1)'), false);
});

test('detectSafeRasterImageType and hasPdfMagicHeader validate real file signatures only', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  const webp = Buffer.from('524946460000000057454250', 'hex');
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

  assert.deepEqual(detectSafeRasterImageType(png), { ext: 'png', mimeType: 'image/png' });
  assert.deepEqual(detectSafeRasterImageType(jpg), { ext: 'jpg', mimeType: 'image/jpeg' });
  assert.deepEqual(detectSafeRasterImageType(webp), { ext: 'webp', mimeType: 'image/webp' });
  assert.equal(detectSafeRasterImageType(svg), null);

  assert.equal(hasPdfMagicHeader(Buffer.from('%PDF-1.7\n...')), true);
  assert.equal(hasPdfMagicHeader(Buffer.from('<html>not a pdf</html>')), false);
});



