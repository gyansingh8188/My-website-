import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDefaultSiteContent,
  isSafeNavHref,
  isValidHexColor,
  isValidMediaSlot,
  resolveEffectiveSiteContent,
  validateSiteContentPayload,
} from './siteContent';

test('getDefaultSiteContent returns complete defaults with all main sections visible', () => {
  const def = getDefaultSiteContent();
  assert.equal(def.theme.accentColor, '#d84b7e');
  assert.equal(def.theme.footerBgColor, '#2b0f22');
  assert.equal(def.header.visible, true);
  assert.equal(def.hero.visible, true);
  assert.equal(def.hero.showImage, true);
  assert.equal(def.contents.parts.length, 8);
  assert.equal(def.preview.items.length, 4);
  assert.equal(def.faq.items.length, 5);
  assert.equal(def.author.name, 'Gyan Singh');
  assert.equal(def.header.authorDrawerLabel, 'About the Author');
  assert.deepEqual(
    def.header.navLinks.map((n) => n.label),
    ['Home', 'Benefits', "What's Inside", '8 Learning Categories', 'Preview Ebook', 'Pricing', 'FAQ']
  );
});

test('validateSiteContentPayload sanitizes XSS tags, blocks javascript: hrefs, and supports section removal', () => {
  const badHref = validateSiteContentPayload({
    header: {
      navLinks: [{ id: 'home', label: 'Home', href: 'javascript:alert(1)', visible: true }],
    },
  });
  assert.equal(badHref.ok, false);

  const badColor = validateSiteContentPayload({
    theme: {
      accentColor: 'red; background: url(javascript:alert(1))',
    },
  });
  assert.equal(badColor.ok, false);

  const valid = validateSiteContentPayload({
    theme: {
      preset: 'royal-navy',
      accentColor: '#C97A16',
      footerBgColor: '#0C182C',
    },
    header: {
      visible: true,
      brandMark: 'GS',
      brandTitle: '<b>My Custom Book</b>',
      ctaLabel: 'Get PDF',
    },
    hero: {
      visible: true,
      showImage: false,
      headline: 'Learn English Fast <script>alert(1)</script>',
      badges: ['6,000 Entries', '', 'English + Hinglish'],
    },
    stats: {
      visible: false,
    },
    faq: {
      visible: true,
      title: 'Common Questions',
      items: [{ question: 'New Q?', answer: 'New A.', visible: true }],
    },
  });

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.content.theme.preset, 'royal-navy');
    assert.equal(valid.content.theme.accentColor, '#c97a16');
    assert.equal(valid.content.theme.footerBgColor, '#0c182c');
    assert.equal(valid.content.theme.pageBgColor, '#ffffff');
    assert.equal(valid.content.header.brandTitle, 'bMy Custom Book/b');
    assert.equal(valid.content.hero.showImage, false);
    assert.equal(valid.content.hero.badges[1], '');
    assert.equal(valid.content.stats.visible, false);
    assert.equal(valid.content.faq.items.length, 1);
    assert.equal(valid.content.faq.items[0].question, 'New Q?');
  }
});

test('media slot whitelist, hex validator, and safe nav href helpers reject unsafe values', () => {
  assert.equal(isValidHexColor('#d84b7e'), true);
  assert.equal(isValidHexColor('#AABBCC'), true);
  assert.equal(isValidHexColor('#fff'), false);
  assert.equal(isValidHexColor('rgb(0,0,0)'), false);

  assert.equal(isValidMediaSlot('hero-cover'), true);
  assert.equal(isValidMediaSlot('gallery-2'), true);
  assert.equal(isValidMediaSlot('author-avatar'), true);
  assert.equal(isValidMediaSlot('../etc/passwd'), false);
  assert.equal(isValidMediaSlot('gallery-99'), false);

  assert.equal(isSafeNavHref('#pricing'), true);
  assert.equal(isSafeNavHref('/contact'), true);
  assert.equal(isSafeNavHref('https://example.com'), true);
  assert.equal(isSafeNavHref('mailto:gyanm775@gmail.com'), true);
  assert.equal(isSafeNavHref('javascript:alert(1)'), false);
  assert.equal(isSafeNavHref('//evil.example'), false);
});

test('resolveEffectiveSiteContent preserves defaults for untouched sections', () => {
  const merged = resolveEffectiveSiteContent({
    author: {
      visible: false,
    } as never,
  });
  assert.equal(merged.author.visible, false);
  assert.equal(merged.author.name, 'Gyan Singh');
  assert.equal(merged.pricing.visible, true);
  assert.equal(merged.theme.accentColor, '#d84b7e');
});
