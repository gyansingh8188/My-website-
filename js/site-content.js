/* ==========================================================================
   6,000 English Learning Entries — Safe CMS Content & Media Renderer
   Uses textContent and validated URLs exclusively (no innerHTML).
   ========================================================================== */
(function () {
  'use strict';

  var DEFAULT_HERO_COVER = '/assets/images/ebook-cover.png';
  var DEFAULT_HERO_HEADLINE = 'Master English Vocabulary with 6,000 Words Phrases Sentences';
  var DEFAULT_GALLERY_SRCS = [
    '/assets/images/sample-cover.png',
    '/assets/images/sample-vocabulary.png',
    '/assets/images/sample-phrasal-verbs.png',
    '/assets/images/sample-sentences.png',
  ];

  function isSafeHref(raw) {
    if (typeof raw !== 'string') return false;
    var trimmed = raw.trim();
    if (!trimmed || trimmed.length > 240) return false;
    if (trimmed.charAt(0) === '#') return /^#[a-zA-Z0-9_-]{1,64}$/.test(trimmed);
    if (trimmed.charAt(0) === '/') return trimmed.indexOf('//') !== 0;
    return /^(https?:\/\/|mailto:)/i.test(trimmed);
  }

  function setText(selector, value) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = value;
    }
  }

  function applyHeroHeadline(headline) {
    var el = document.querySelector('.hero-headline');
    if (!el || !headline) return;
    if (headline === DEFAULT_HERO_HEADLINE) {
      el.textContent = '';
      el.appendChild(document.createTextNode('Master English Vocabulary with '));
      var span = document.createElement('span');
      span.className = 'text-accent';
      span.textContent = '6,000 Words Phrases Sentences';
      el.appendChild(span);
    } else {
      el.textContent = headline;
    }
  }

  function renderFaqItems(items) {
    var container = document.getElementById('faq-accordion');
    if (!container || !Array.isArray(items)) return;

    var visibleItems = items.filter(function (item) {
      return item && item.visible !== false && item.question && item.answer;
    });

    container.textContent = '';
    visibleItems.forEach(function (item, idx) {
      var wrapper = document.createElement('div');
      wrapper.className = 'faq-item is-visible is-revealed-done';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'faq-question';
      btn.setAttribute('aria-expanded', idx === 0 ? 'true' : 'false');

      var qSpan = document.createElement('span');
      qSpan.textContent = item.question;

      var iconSpan = document.createElement('span');
      iconSpan.className = 'faq-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = '+';

      btn.appendChild(qSpan);
      btn.appendChild(iconSpan);

      var ansDiv = document.createElement('div');
      ansDiv.className = 'faq-answer';
      if (idx !== 0) {
        ansDiv.hidden = true;
      }
      var p = document.createElement('p');
      p.textContent = item.answer;
      ansDiv.appendChild(p);

      wrapper.appendChild(btn);
      wrapper.appendChild(ansDiv);
      container.appendChild(wrapper);
    });
  }

  var DEFAULT_THEME = {
    accentColor: '#d84b7e',
    accentDarkColor: '#8f2149',
    headingColor: '#2a1228',
    bodyTextColor: '#55394f',
    pageBgColor: '#ffffff',
    surfaceBgColor: '#fff4f8',
    heroBgColor: '#fdecf2',
    footerBgColor: '#2b0f22',
  };

  var THEME_CSS_KEYS = [
    '--navy-950', '--navy-900', '--navy-800', '--navy-700', '--navy-600', '--navy-500',
    '--cream-50', '--cream-100', '--cream-200', '--cream-border',
    '--pink-50', '--pink-100', '--pink-200', '--pink-300', '--pink-500', '--pink-600', '--pink-700',
    '--orange-600', '--orange-700', '--gold-500', '--gold-300', '--gold-100', '--white',
    '--brand-btn-start', '--brand-btn-end', '--brand-btn-hover-start', '--brand-btn-hover-end',
    '--brand-btn-shadow', '--brand-btn-ink', '--brand-mark-start', '--brand-mark-end', '--brand-mark-shadow',
    '--brand-header-bg', '--brand-sticky-bg', '--brand-hero-top', '--brand-hero-mid', '--brand-hero-end',
    '--brand-hero-glow-a', '--brand-hero-glow-b', '--brand-hero-glow-c', '--brand-ebook-glow',
    '--brand-title-grad-mid', '--brand-title-grad-end', '--brand-section-title-end',
    '--brand-dark-start', '--brand-dark-mid', '--brand-dark-end',
    '--brand-banner-text', '--brand-banner-subtext', '--brand-banner-highlight',
    '--brand-quote-start', '--brand-quote-mid', '--brand-quote-end', '--brand-quote-mark',
    '--brand-section-white-end', '--brand-section-cream-mid', '--brand-section-cream-end',
    '--brand-part-top', '--brand-part-hover-top', '--brand-story-border',
    '--brand-footer-start', '--brand-footer-end', '--brand-footer-text', '--brand-footer-subtext',
    '--brand-footer-muted', '--brand-zoom-bg', '--brand-gold-btn-end', '--brand-gold-btn-ink',
    '--shadow-soft', '--shadow-card', '--shadow-deep',
  ];

  function isValidHex(raw) {
    return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim());
  }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    function part(n) {
      var clamped = Math.max(0, Math.min(255, Math.round(n)));
      return (clamped < 16 ? '0' : '') + clamped.toString(16);
    }
    return '#' + part(r) + part(g) + part(b);
  }

  function mixHex(hexA, hexB, weightB) {
    var a = hexToRgb(hexA);
    var b = hexToRgb(hexB);
    var w = Math.max(0, Math.min(1, weightB));
    return rgbToHex(
      a.r * (1 - w) + b.r * w,
      a.g * (1 - w) + b.g * w,
      a.b * (1 - w) + b.b * w
    );
  }

  function hexToRgba(hex, alpha) {
    var c = hexToRgb(hex);
    return 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + alpha + ')';
  }

  function isLightHex(hex) {
    var c = hexToRgb(hex);
    var lum = (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
    return lum > 0.56;
  }

  function applyThemeColors(theme) {
    var root = document.documentElement;
    if (!root || !root.style) return;
    if (!theme || typeof theme !== 'object') return;

    var t = {
      accentColor: isValidHex(theme.accentColor) ? theme.accentColor.trim().toLowerCase() : DEFAULT_THEME.accentColor,
      accentDarkColor: isValidHex(theme.accentDarkColor)
        ? theme.accentDarkColor.trim().toLowerCase()
        : DEFAULT_THEME.accentDarkColor,
      headingColor: isValidHex(theme.headingColor) ? theme.headingColor.trim().toLowerCase() : DEFAULT_THEME.headingColor,
      bodyTextColor: isValidHex(theme.bodyTextColor)
        ? theme.bodyTextColor.trim().toLowerCase()
        : DEFAULT_THEME.bodyTextColor,
      pageBgColor: isValidHex(theme.pageBgColor) ? theme.pageBgColor.trim().toLowerCase() : DEFAULT_THEME.pageBgColor,
      surfaceBgColor: isValidHex(theme.surfaceBgColor)
        ? theme.surfaceBgColor.trim().toLowerCase()
        : DEFAULT_THEME.surfaceBgColor,
      heroBgColor: isValidHex(theme.heroBgColor) ? theme.heroBgColor.trim().toLowerCase() : DEFAULT_THEME.heroBgColor,
      footerBgColor: isValidHex(theme.footerBgColor)
        ? theme.footerBgColor.trim().toLowerCase()
        : DEFAULT_THEME.footerBgColor,
    };

    var isDefault =
      t.accentColor === DEFAULT_THEME.accentColor &&
      t.accentDarkColor === DEFAULT_THEME.accentDarkColor &&
      t.headingColor === DEFAULT_THEME.headingColor &&
      t.bodyTextColor === DEFAULT_THEME.bodyTextColor &&
      t.pageBgColor === DEFAULT_THEME.pageBgColor &&
      t.surfaceBgColor === DEFAULT_THEME.surfaceBgColor &&
      t.heroBgColor === DEFAULT_THEME.heroBgColor &&
      t.footerBgColor === DEFAULT_THEME.footerBgColor;

    if (isDefault) {
      THEME_CSS_KEYS.forEach(function (key) {
        root.style.removeProperty(key);
      });
      return;
    }

    var accent = t.accentColor;
    var accentDark = t.accentDarkColor;
    var accentMid = mixHex(accent, accentDark, 0.45);
    var accentBorder = mixHex(accent, t.pageBgColor, 0.72);
    var accentSoft = mixHex(accent, t.pageBgColor, 0.92);
    var accentPale = mixHex(accent, '#ffffff', 0.65);

    var bannerLightInk = !isLightHex(accentDark);
    var bannerText = bannerLightInk ? '#ffffff' : '#1b141a';
    var bannerSubtext = bannerLightInk ? mixHex(accentDark, '#ffffff', 0.8) : mixHex(accentDark, '#1b141a', 0.72);
    var bannerHighlight = bannerLightInk ? mixHex(accent, '#ffffff', 0.72) : mixHex(accentDark, '#111111', 0.3);

    var footerLightInk = !isLightHex(t.footerBgColor);
    var footerText = footerLightInk ? '#f4eef2' : '#1b141a';
    var footerSubtext = footerLightInk ? mixHex(t.footerBgColor, '#ffffff', 0.74) : mixHex(t.footerBgColor, '#1b141a', 0.7);
    var footerMuted = footerLightInk ? mixHex(t.footerBgColor, '#ffffff', 0.58) : mixHex(t.footerBgColor, '#1b141a', 0.55);

    var pageIsDark = !isLightHex(t.pageBgColor);
    var borderColor = pageIsDark ? mixHex(accent, t.pageBgColor, 0.55) : accentBorder;
    var surfaceMid = mixHex(t.surfaceBgColor, accent, 0.06);

    var vars = {
      '--navy-950': t.footerBgColor,
      '--navy-900': t.headingColor,
      '--navy-800': mixHex(t.headingColor, accentDark, 0.35),
      '--navy-700': mixHex(t.headingColor, t.bodyTextColor, 0.5),
      '--navy-600': t.bodyTextColor,
      '--navy-500': mixHex(t.bodyTextColor, t.pageBgColor, 0.28),
      '--cream-50': mixHex(t.pageBgColor, t.surfaceBgColor, 0.5),
      '--cream-100': t.surfaceBgColor,
      '--cream-200': mixHex(t.surfaceBgColor, accent, 0.1),
      '--cream-border': borderColor,
      '--pink-50': accentSoft,
      '--pink-100': mixHex(accent, t.pageBgColor, 0.86),
      '--pink-200': borderColor,
      '--pink-300': accentPale,
      '--pink-500': accent,
      '--pink-600': accentMid,
      '--pink-700': accentDark,
      '--orange-600': accent,
      '--orange-700': accentDark,
      '--gold-500': mixHex(accent, '#ffffff', 0.12),
      '--gold-300': accentPale,
      '--gold-100': accentSoft,
      '--white': t.pageBgColor,

      '--brand-btn-start': accent,
      '--brand-btn-end': accentMid,
      '--brand-btn-hover-start': mixHex(accent, '#ffffff', 0.12),
      '--brand-btn-hover-end': accentDark,
      '--brand-btn-shadow': hexToRgba(accentMid, 0.45),
      '--brand-btn-ink': isLightHex(accent) ? '#1b141a' : '#ffffff',

      '--brand-mark-start': accentDark,
      '--brand-mark-end': accentMid,
      '--brand-mark-shadow': hexToRgba(accentMid, 0.42),

      '--brand-header-bg': hexToRgba(t.pageBgColor, 0.94),
      '--brand-sticky-bg': hexToRgba(t.pageBgColor, 0.96),

      '--brand-hero-top': t.pageBgColor,
      '--brand-hero-mid': mixHex(t.pageBgColor, t.heroBgColor, 0.55),
      '--brand-hero-end': t.heroBgColor,
      '--brand-hero-glow-a': hexToRgba(accent, 0.2),
      '--brand-hero-glow-b': hexToRgba(t.heroBgColor, 0.55),
      '--brand-hero-glow-c': hexToRgba(accentMid, 0.12),
      '--brand-ebook-glow': hexToRgba(accent, 0.3),

      '--brand-title-grad-mid': mixHex(t.headingColor, accentDark, 0.45),
      '--brand-title-grad-end': accentMid,
      '--brand-section-title-end': accentDark,

      '--brand-dark-start': mixHex(accentDark, '#000000', 0.32),
      '--brand-dark-mid': accentDark,
      '--brand-dark-end': mixHex(accentDark, accent, 0.38),
      '--brand-banner-text': bannerText,
      '--brand-banner-subtext': bannerSubtext,
      '--brand-banner-highlight': bannerHighlight,

      '--brand-quote-start': mixHex(accentDark, '#000000', 0.25),
      '--brand-quote-mid': accentDark,
      '--brand-quote-end': mixHex(accentDark, accent, 0.35),
      '--brand-quote-mark': bannerHighlight,

      '--brand-section-white-end': mixHex(t.pageBgColor, t.surfaceBgColor, 0.35),
      '--brand-section-cream-mid': surfaceMid,
      '--brand-section-cream-end': t.surfaceBgColor,

      '--brand-part-top': accentDark,
      '--brand-part-hover-top': accent,
      '--brand-story-border': accentDark,

      '--brand-footer-start': t.footerBgColor,
      '--brand-footer-end': mixHex(t.footerBgColor, '#000000', 0.24),
      '--brand-footer-text': footerText,
      '--brand-footer-subtext': footerSubtext,
      '--brand-footer-muted': footerMuted,

      '--brand-zoom-bg': hexToRgba(accentDark, 0.9),
      '--brand-gold-btn-end': mixHex('#ffffff', accent, 0.18),
      '--brand-gold-btn-ink': accentDark,

      '--shadow-soft': '0 10px 26px -8px ' + hexToRgba(accentDark, 0.1),
      '--shadow-card': '0 16px 38px -12px ' + hexToRgba(accentDark, 0.14),
      '--shadow-deep': '0 28px 60px -14px ' + hexToRgba(accentDark, 0.24),
    };

    Object.keys(vars).forEach(function (prop) {
      root.style.setProperty(prop, vars[prop]);
    });
  }

  window.applySiteContent = function (publicConfig) {
    if (!publicConfig || !publicConfig.siteContent) return;
    var c = publicConfig.siteContent;
    if (c.theme) {
      applyThemeColors(c.theme);
    }
    var mediaUrls = publicConfig.mediaUrls || {};
    var heroCoverUrl = mediaUrls.heroCover || publicConfig.customBookCoverUrl || DEFAULT_HERO_COVER;
    var authorAvatarUrl = mediaUrls.authorAvatar || '';
    var galleryUrls = Array.isArray(mediaUrls.gallery) ? mediaUrls.gallery : [];

    // 1. Header
    var headerEl = document.getElementById('site-header');
    if (headerEl && c.header) {
      headerEl.hidden = c.header.visible === false;
      setText('[data-cms="header-brand-mark"]', c.header.brandMark || '6K');
      setText('[data-cms="header-brand-title"]', c.header.brandTitle || '');
      setText('.sticky-buy-info strong', c.header.brandTitle || '');
      setText('.checkout-product-title', c.header.brandTitle || '');
      var subNodes = document.querySelectorAll('[data-cms="header-brand-subtitle"]');
      for (var s = 0; s < subNodes.length; s++) {
        subNodes[s].textContent = c.header.brandSubtitle || '';
        subNodes[s].hidden = !c.header.brandSubtitle;
      }
      setText('[data-cms="header-cta-label"]', c.header.ctaLabel || 'Buy Now');

      if (Array.isArray(c.header.navLinks)) {
        c.header.navLinks.forEach(function (link, idx) {
          var anchors = document.querySelectorAll('[data-cms-nav="' + idx + '"]');
          for (var a = 0; a < anchors.length; a++) {
            anchors[a].hidden = link.visible === false;
            var span = anchors[a].querySelector('span');
            if (span) span.textContent = link.label;
            if (isSafeHref(link.href)) {
              anchors[a].setAttribute('href', link.href);
            }
          }
        });
      }

      var authorDrawerLinks = document.querySelectorAll('[data-cms="author-drawer-link"]');
      for (var al = 0; al < authorDrawerLinks.length; al++) {
        authorDrawerLinks[al].hidden = Boolean(c.author && c.author.visible === false);
        var adSpan = authorDrawerLinks[al].querySelector('span');
        if (adSpan && c.header.authorDrawerLabel) {
          adSpan.textContent = c.header.authorDrawerLabel;
        }
      }
    }

    // 2. Hero
    var heroEl = document.getElementById('hero');
    if (heroEl && c.hero) {
      heroEl.hidden = c.hero.visible === false;
      applyHeroHeadline(c.hero.headline);
      setText('.hero-subheadline', c.hero.subheadline || '');
      if (Array.isArray(c.hero.badges)) {
        for (var b = 0; b < 3; b++) {
          var badgeText = c.hero.badges[b] || '';
          var badgeWrap = document.querySelector('[data-cms-badge="' + b + '"]');
          var badgeSpan = document.querySelector('[data-cms="hero-badge-' + b + '"]');
          if (badgeSpan) badgeSpan.textContent = badgeText;
          if (badgeWrap) badgeWrap.hidden = !badgeText;
        }
      }
      setText('[data-cms="hero-primary-cta"]', c.hero.primaryCtaLabel || 'Buy Now');
      setText('[data-cms="hero-secondary-cta"]', c.hero.secondaryCtaLabel || 'Preview E-book');

      var heroVisual = heroEl.querySelector('.hero-visual');
      var heroGrid = heroEl.querySelector('.hero-grid');
      var showHeroImg = c.hero.showImage !== false;
      if (heroVisual) heroVisual.hidden = !showHeroImg;
      if (heroGrid) heroGrid.classList.toggle('no-hero-visual', !showHeroImg);

      var heroImg = document.getElementById('hero-cover-img');
      if (heroImg) {
        heroImg.setAttribute('src', heroCoverUrl);
        if (c.hero.imageAlt) heroImg.setAttribute('alt', c.hero.imageAlt);
      }
    }

    // 3. Stats
    var statsEl = document.getElementById('stats');
    if (statsEl && c.stats) {
      statsEl.hidden = c.stats.visible === false;
      var statCards = statsEl.querySelectorAll('.stat-card');
      if (Array.isArray(c.stats.items)) {
        c.stats.items.forEach(function (item, idx) {
          var card = statCards[idx];
          if (!card) return;
          card.hidden = item.visible === false;
          var valEl = card.querySelector('.stat-value');
          var lblEl = card.querySelector('.stat-label');
          if (valEl) valEl.textContent = item.value;
          if (lblEl) lblEl.textContent = item.label;
        });
      }
    }

    // 4. Benefits
    var benefitsEl = document.getElementById('benefits');
    if (benefitsEl && c.benefits) {
      benefitsEl.hidden = c.benefits.visible === false;
      var benTitle = benefitsEl.querySelector('.section-title');
      if (benTitle) benTitle.textContent = c.benefits.title;
      var benCards = benefitsEl.querySelectorAll('.benefit-highlight-card');
      if (Array.isArray(c.benefits.items)) {
        c.benefits.items.forEach(function (item, idx) {
          var card = benCards[idx];
          if (!card) return;
          card.hidden = item.visible === false;
          var h3 = card.querySelector('h3');
          var p = card.querySelector('p');
          if (h3) h3.textContent = item.title;
          if (p) p.textContent = item.description;
        });
      }
    }

    // 5. What's Inside
    var insideEl = document.getElementById('whats-inside');
    if (insideEl && c.inside) {
      insideEl.hidden = c.inside.visible === false;
      var inTitle = insideEl.querySelector('.section-title');
      var inLead = insideEl.querySelector('.section-lead');
      if (inTitle) inTitle.textContent = c.inside.title;
      if (inLead) inLead.textContent = c.inside.lead;

      var metaRows = insideEl.querySelectorAll('.inside-meta-row');
      if (Array.isArray(c.inside.metaRows)) {
        c.inside.metaRows.forEach(function (row, idx) {
          var el = metaRows[idx];
          if (!el) return;
          el.hidden = row.visible === false;
          var k = el.querySelector('.meta-key');
          var v = el.querySelector('.meta-val');
          if (k) k.textContent = row.label;
          if (v) v.textContent = row.value;
        });
      }

      var pillarCards = insideEl.querySelectorAll('.pillar-card');
      if (Array.isArray(c.inside.pillars)) {
        c.inside.pillars.forEach(function (item, idx) {
          var card = pillarCards[idx];
          if (!card) return;
          card.hidden = item.visible === false;
          var cnt = card.querySelector('.pillar-count');
          var tag = card.querySelector('.pillar-tag');
          var h3 = card.querySelector('h3');
          var p = card.querySelector('p');
          if (cnt) cnt.textContent = item.count;
          if (tag) tag.textContent = item.tag;
          if (h3) h3.textContent = item.title;
          if (p) p.textContent = item.description;
        });
      }
    }

    // 6. Eight-Part Contents
    var contentsEl = document.getElementById('contents');
    if (contentsEl && c.contents) {
      contentsEl.hidden = c.contents.visible === false;
      var conTitle = contentsEl.querySelector('.section-title');
      if (conTitle) conTitle.textContent = c.contents.title;
      var partCards = contentsEl.querySelectorAll('.part-card');
      if (Array.isArray(c.contents.parts)) {
        c.contents.parts.forEach(function (part, idx) {
          var card = partCards[idx];
          if (!card) return;
          card.hidden = part.visible === false;
          var tag = card.querySelector('.part-num');
          var h3 = card.querySelector('h3');
          var p = card.querySelector('p');
          var foot = card.querySelector('.part-footer');
          if (tag) tag.textContent = part.tag;
          if (h3) h3.textContent = part.title;
          if (p) p.textContent = part.description;
          if (foot) foot.textContent = part.footer;
        });
      }
    }

    // 7. Preview Gallery & Reader Slides
    var previewEl = document.getElementById('preview');
    if (previewEl && c.preview) {
      previewEl.hidden = c.preview.visible === false;
      var preTitle = previewEl.querySelector('.section-title');
      var preLead = previewEl.querySelector('.section-lead');
      var readerBtn = previewEl.querySelector('.preview-header-actions [data-open-gallery]');
      var sampleBtn = document.getElementById('open-sample-pdf-btn');
      if (preTitle) preTitle.textContent = c.preview.title;
      if (preLead) preLead.textContent = c.preview.lead;
      if (readerBtn && c.preview.readerBtnLabel) readerBtn.textContent = c.preview.readerBtnLabel;
      if (sampleBtn && c.preview.sampleBtnLabel) sampleBtn.textContent = c.preview.sampleBtnLabel;

      var galleryCards = previewEl.querySelectorAll('.gallery-card');
      var dynamicSlides = [];
      if (Array.isArray(c.preview.items)) {
        c.preview.items.forEach(function (item, idx) {
          var card = galleryCards[idx];
          var resolvedSrc = galleryUrls[idx] || DEFAULT_GALLERY_SRCS[idx] || DEFAULT_GALLERY_SRCS[0];
          if (card) {
            card.hidden = item.visible === false;
            var thumbBtn = card.querySelector('.gallery-thumb-btn');
            var img = card.querySelector('img');
            var pageTag = card.querySelector('.gallery-page-tag');
            var h3 = card.querySelector('h3');
            var p = card.querySelector('p');
            if (thumbBtn) thumbBtn.hidden = item.showImage === false;
            if (img) {
              img.setAttribute('src', resolvedSrc);
              img.setAttribute('alt', item.alt || item.title);
            }
            if (pageTag) pageTag.textContent = item.pageTag;
            if (h3) h3.textContent = item.title;
            if (p) p.textContent = item.description;
          }
          dynamicSlides.push({
            title: item.title,
            pageLabel: item.pageTag + ' · ' + item.title,
            src: resolvedSrc,
            alt: item.alt || item.title,
            visible: item.visible !== false && item.showImage !== false,
          });
        });
      }
      window.__cmsGallerySlides = dynamicSlides;
    }

    // 8. Audience
    var audienceEl = document.getElementById('audience');
    if (audienceEl && c.audience) {
      audienceEl.hidden = c.audience.visible === false;
      var audTitle = audienceEl.querySelector('.section-title');
      if (audTitle) audTitle.textContent = c.audience.title;
      var audCards = audienceEl.querySelectorAll('.audience-card');
      if (Array.isArray(c.audience.items)) {
        c.audience.items.forEach(function (item, idx) {
          var card = audCards[idx];
          if (!card) return;
          card.hidden = item.visible === false;
          var h3 = card.querySelector('h3');
          var p = card.querySelector('p');
          if (h3) h3.textContent = item.title;
          if (p) p.textContent = item.description;
        });
      }
    }

    // 9. How to Use
    var howEl = document.getElementById('how-to-use');
    if (howEl && c.howToUse) {
      howEl.hidden = c.howToUse.visible === false;
      var howTitle = howEl.querySelector('.section-title');
      if (howTitle) howTitle.textContent = c.howToUse.title;
      var stepCards = howEl.querySelectorAll('.step-card');
      if (Array.isArray(c.howToUse.items)) {
        c.howToUse.items.forEach(function (item, idx) {
          var card = stepCards[idx];
          if (!card) return;
          card.hidden = item.visible === false;
          var num = card.querySelector('.step-number');
          var h3 = card.querySelector('h3');
          var p = card.querySelector('p');
          if (num) num.textContent = item.stepNumber;
          if (h3) h3.textContent = item.title;
          if (p) p.textContent = item.description;
        });
      }
    }

    // 10. Author
    var authorEl = document.getElementById('author');
    if (authorEl && c.author) {
      authorEl.hidden = c.author.visible === false;
      var monoSpan = authorEl.querySelector('[data-cms="author-monogram-text"]');
      var avatarImg = document.getElementById('author-avatar-img');
      if (monoSpan) monoSpan.textContent = c.author.monogram || 'GS';
      if (avatarImg && monoSpan) {
        if (c.author.showAvatarImage && authorAvatarUrl) {
          avatarImg.setAttribute('src', authorAvatarUrl);
          avatarImg.setAttribute('alt', c.author.name || 'Author');
          avatarImg.hidden = false;
          monoSpan.hidden = true;
        } else {
          avatarImg.hidden = true;
          avatarImg.removeAttribute('src');
          monoSpan.hidden = false;
        }
      }
      setText('[data-cms="author-kicker"]', c.author.kicker);
      setText('[data-cms="author-name"]', c.author.name);
      setText('[data-cms="author-role"]', c.author.role);
      setText('[data-cms="author-bio"]', c.author.bio);

      var storyPanel = authorEl.querySelector('.author-story-panel');
      if (storyPanel) storyPanel.hidden = c.author.showStory === false;
      setText('[data-cms="author-story-title"]', c.author.storyTitle);
      setText('[data-cms="author-story-p1"]', c.author.storyPara1);
      var p2 = authorEl.querySelector('[data-cms="author-story-p2"]');
      if (p2) {
        p2.textContent = c.author.storyPara2 || '';
        p2.hidden = !c.author.storyPara2;
      }

      var pillarsGrid = authorEl.querySelector('.author-pillars-grid');
      if (pillarsGrid) pillarsGrid.hidden = c.author.showPillars === false;
      setText('[data-cms="author-goal-title"]', c.author.goalTitle);
      setText('[data-cms="author-goal-text"]', c.author.goalText);
      setText('[data-cms="author-message-title"]', c.author.messageTitle);
      setText('[data-cms="author-message-text"]', c.author.messageText);

      var infoGrid = authorEl.querySelector('.author-info-grid');
      if (infoGrid) infoGrid.hidden = c.author.showDetails === false;
      setText('[data-cms="author-details-title"]', c.author.detailsTitle);
      setText('[data-cms="author-detail-edition"]', c.author.detailEdition);
      setText('[data-cms="author-detail-coverage"]', c.author.detailCoverage);
      setText('[data-cms="author-detail-language"]', c.author.detailLanguage);
      setText('[data-cms="author-support-title"]', c.author.supportTitle);
      setText('[data-cms="author-support-lead"]', c.author.supportLead);

      var quoteBanner = authorEl.querySelector('.author-quote-banner');
      if (quoteBanner) quoteBanner.hidden = c.author.showQuote === false;
      setText('[data-cms="author-quote-text"]', c.author.quoteText);
    }

    // 11. Pricing
    var pricingEl = document.getElementById('pricing');
    if (pricingEl && c.pricing) {
      pricingEl.hidden = c.pricing.visible === false;
      var priTitle = pricingEl.querySelector('.section-title');
      if (priTitle) priTitle.textContent = c.pricing.title;
      setText('[data-cms="pricing-edition"]', c.pricing.editionLabel);
      setText('[data-cms="pricing-card-title"]', c.pricing.cardTitle);
      setText('[data-cms="pricing-card-meta"]', c.pricing.cardMeta);
      setText('[data-cms="pricing-term"]', c.pricing.termLabel);
      setText('[data-cms="pricing-cta-label"]', c.pricing.ctaLabel);

      var trustEl = pricingEl.querySelector('[data-cms="pricing-trust"]');
      if (trustEl) {
        trustEl.hidden = !c.pricing.trustText;
        trustEl.textContent = c.pricing.trustText || '';
      }

      var featureNodes = pricingEl.querySelectorAll('.pricing-features li');
      if (Array.isArray(c.pricing.features)) {
        c.pricing.features.forEach(function (feat, idx) {
          var li = featureNodes[idx];
          if (!li) return;
          li.hidden = feat.visible === false;
          li.textContent = feat.text;
        });
      }
    }

    // 12. FAQ
    var faqEl = document.getElementById('faq');
    if (faqEl && c.faq) {
      faqEl.hidden = c.faq.visible === false;
      var faqTitle = faqEl.querySelector('.section-title');
      if (faqTitle) faqTitle.textContent = c.faq.title;
      renderFaqItems(c.faq.items);
    }

    // 13. Final CTA
    var finalEl = document.getElementById('final-cta');
    if (finalEl && c.finalCta) {
      finalEl.hidden = c.finalCta.visible === false;
      setText('[data-cms="final-cta-heading"]', c.finalCta.heading);
      setText('[data-cms="final-cta-primary"]', c.finalCta.primaryBtnLabel);
      setText('[data-cms="final-cta-secondary"]', c.finalCta.secondaryBtnLabel);
    }

    // 14. Footer
    var footerEl = document.querySelector('footer.site-footer');
    if (footerEl && c.footer) {
      footerEl.hidden = c.footer.visible === false;
      setText('[data-cms="footer-sections-title"]', c.footer.sectionsTitle);
      setText('[data-cms="footer-support-title"]', c.footer.supportTitle);
      var waItem = footerEl.querySelector('[data-cms="footer-whatsapp-item"]');
      var waLink = document.getElementById('footer-whatsapp-link');
      if (waItem) waItem.hidden = c.footer.showWhatsappLink === false;
      if (waLink && c.footer.whatsappLinkLabel) waLink.textContent = c.footer.whatsappLinkLabel;
      setText('[data-cms="footer-copyright"]', c.footer.copyrightText);
      var payNote = footerEl.querySelector('[data-cms="footer-payment-note"]');
      if (payNote) {
        payNote.textContent = c.footer.paymentNote || '';
        payNote.hidden = !c.footer.paymentNote;
      }
    }
  };
})();
