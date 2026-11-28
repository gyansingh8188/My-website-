import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeCsvCell,
  generateRandomAdminSlug,
  getDefaultStorefrontSettings,
  normalizeAdminRouteSlug,
  normalizeWhatsAppDigits,
  resolveEffectiveStorefrontSettings,
  validateStorefrontSettingsPayload,
} from './adminControls';

const BASE_ENV = {
  supportEmail: 'gyanm775@gmail.com',
  supportWhatsAppNumber: '919876543210',
  downloadExpiryHours: 24,
  downloadMaxAttempts: 5,
};

test('resolveEffectiveStorefrontSettings merges saved overrides cleanly onto defaults', () => {
  const defaults = getDefaultStorefrontSettings(BASE_ENV);
  assert.equal(defaults.checkoutEnabled, true);
  assert.equal(defaults.upiQrEnabled, false);
  assert.equal(defaults.whatsappFloatEnabled, false);
  assert.equal(defaults.downloadExpiryHours, 24);

  const merged = resolveEffectiveStorefrontSettings(
    {
      checkoutEnabled: false,
      downloadExpiryHours: 72,
      supportEmail: 'Support@Example.com',
    },
    BASE_ENV
  );
  assert.equal(merged.checkoutEnabled, false);
  assert.equal(merged.downloadExpiryHours, 72);
  assert.equal(merged.supportEmail, 'support@example.com');
  assert.equal(merged.bookTitle, defaults.bookTitle);
});

test('validateStorefrontSettingsPayload rejects invalid email, WhatsApp, and expiry ranges', () => {
  const badEmail = validateStorefrontSettingsPayload(
    {
      bookTitle: '6,000 English Entries',
      authorName: 'Gyan Singh',
      heroHeadline: 'Master English Vocabulary Faster',
      heroSubheadline: 'Easy Hinglish meanings and daily sentences.',
      supportEmail: 'not-an-email',
      supportWhatsAppNumber: '919876543210',
      downloadExpiryHours: 24,
      downloadMaxAttempts: 5,
    },
    BASE_ENV
  );
  assert.equal(badEmail.ok, false);

  const badWa = validateStorefrontSettingsPayload(
    {
      bookTitle: '6,000 English Entries',
      authorName: 'Gyan Singh',
      heroHeadline: 'Master English Vocabulary Faster',
      heroSubheadline: 'Easy Hinglish meanings and daily sentences.',
      supportEmail: 'gyanm775@gmail.com',
      supportWhatsAppNumber: '12345',
      downloadExpiryHours: 24,
      downloadMaxAttempts: 5,
    },
    BASE_ENV
  );
  assert.equal(badWa.ok, false);

  const valid = validateStorefrontSettingsPayload(
    {
      checkoutEnabled: true,
      sampleDownloadEnabled: false,
      razorpayEnabled: true,
      upiQrEnabled: false,
      whatsappFloatEnabled: true,
      bookTitle: '6,000 English Learning Entries',
      authorName: 'Gyan Singh',
      heroHeadline: 'Master English Vocabulary with 6,000 Words',
      heroSubheadline: 'Learn English faster with easy Hinglish meanings and daily sentences.',
      supportEmail: 'gyanm775@gmail.com',
      supportWhatsAppNumber: '+91 98765-43210',
      downloadExpiryHours: 48,
      downloadMaxAttempts: 10,
    },
    BASE_ENV
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.settings.sampleDownloadEnabled, false);
    assert.equal(valid.settings.upiQrEnabled, false);
    assert.equal(valid.settings.supportWhatsAppNumber, '919876543210');
    assert.equal(valid.settings.downloadExpiryHours, 48);
    assert.equal(valid.settings.downloadMaxAttempts, 10);
  }
});

test('normalizeWhatsAppDigits and escapeCsvCell sanitize dangerous inputs cleanly', () => {
  assert.equal(normalizeWhatsAppDigits('+91 (987) 654-3210'), '919876543210');
  assert.equal(normalizeWhatsAppDigits('123'), '');
  assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  assert.equal(escapeCsvCell('Hello, World'), '"Hello, World"');
});

test('normalizeAdminRouteSlug validates custom secret admin URL slugs safely', () => {
  assert.deepEqual(normalizeAdminRouteSlug('/gyan-panel-775/'), { ok: true, slug: 'gyan-panel-775' });
  assert.deepEqual(normalizeAdminRouteSlug(''), { ok: true, slug: '' });
  assert.deepEqual(normalizeAdminRouteSlug('/admin'), { ok: true, slug: '' });

  assert.equal(normalizeAdminRouteSlug('api').ok, false);
  assert.equal(normalizeAdminRouteSlug('ab').ok, false);
  assert.equal(normalizeAdminRouteSlug('bad/nested/path').ok, false);
  assert.equal(normalizeAdminRouteSlug('privacy-policy').ok, false);
  assert.equal(generateRandomAdminSlug('9f1b2c3d'), 'owner-9f1b2c3d');
});
