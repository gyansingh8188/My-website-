/* ==========================================================================
   6,000 English Learning Entries — UI Interactions (Vanilla JavaScript)
   ========================================================================== */
(function () {
  'use strict';

  var GALLERY_SLIDES = [
    {
      title: 'Cover Page',
      pageLabel: 'Page 1 of 192',
      src: '/assets/images/sample-cover.png',
      alt: 'Cover page sample of 6,000 English Learning Entries'
    },
    {
      title: 'Vocabulary Sample Page',
      pageLabel: 'Page 6 · Part 1: Words 1–1900',
      src: '/assets/images/sample-vocabulary.png',
      alt: 'Vocabulary sample page showing Part 1 Words 1 to 1900 with Hinglish meanings'
    },
    {
      title: 'Phrasal Verbs Sample',
      pageLabel: 'Page 119 · Part 4: Phrasal Verbs 3787–3952',
      src: '/assets/images/sample-phrasal-verbs.png',
      alt: 'Phrasal verbs sample page showing Part 4 entries 3787 to 3952'
    },
    {
      title: 'Ready-to-use Sentences Sample',
      pageLabel: 'Page 146 · Part 6: Everyday Sentences 4620–5119',
      src: '/assets/images/sample-sentences.png',
      alt: 'Ready-to-use sentences sample page showing Part 6 everyday dialogues'
    }
  ];

  var POLICIES = {
    privacy: {
      title: 'Privacy Policy',
      html:
        '<h4>Information Collected</h4>' +
        '<p>When you purchase <strong>6,000 English Learning Entries</strong> or request the free sample PDF, we collect only your name, email address, optional mobile number, and payment order reference strictly for digital delivery and support.</p>' +
        '<h4>Payment Security</h4>' +
        '<p>Card, UPI, and NetBanking credentials are entered directly inside Razorpay’s encrypted payment flow. We do not store card numbers or UPI PINs on our servers.</p>' +
        '<h4>Contact</h4>' +
        '<p>For privacy questions, email <a href="mailto:gyanm775@gmail.com">gyanm775@gmail.com</a>.</p>'
    },
    terms: {
      title: 'Terms & Conditions',
      html:
        '<h4>Personal Non-Transferable License</h4>' +
        '<p>Purchase grants a single-user personal license to download and read the 192-page PDF across your personal mobile, tablet, or computer devices.</p>' +
        '<h4>Intellectual Property</h4>' +
        '<p>All content inside <strong>6,000 English Learning Entries</strong> is copyrighted by Gyan Singh (2026). Commercial redistribution, reselling, or public re-uploading is prohibited.</p>'
    },
    refund: {
      title: 'Refund & Cancellation Policy',
      html:
        '<h4>Digital Download Goods</h4>' +
        '<p>Because digital PDF files are delivered electronically immediately after server verification, orders where the PDF download link has been accessed are normally non-refundable.</p>' +
        '<h4>Duplicate Charges or Failed Delivery</h4>' +
        '<p>If money was debited without link activation or billed twice, contact <a href="mailto:gyanm775@gmail.com">gyanm775@gmail.com</a> with your payment reference for resolution.</p>'
    },
    delivery: {
      title: 'Digital Delivery Policy',
      html:
        '<h4>Instant Verified Access</h4>' +
        '<p>No physical book is shipped. Once Razorpay or UPI payment verification completes on the backend, your private time-limited download link activates immediately inside checkout and via email.</p>' +
        '<h4>Re-sending Your Link</h4>' +
        '<p>If you misplace your file or link expires, email <a href="mailto:gyanm775@gmail.com">gyanm775@gmail.com</a> with your Order ID.</p>'
    }
  };

  var activeSlideIndex = 0;

  var galleryModal = document.getElementById('gallery-modal');
  var galleryTitle = document.getElementById('gallery-modal-title');
  var galleryPage = document.getElementById('gallery-modal-page');
  var galleryImg = document.getElementById('gallery-modal-img');
  var galleryCounter = document.getElementById('gallery-counter');

  var sampleModal = document.getElementById('sample-modal');
  var policyModal = document.getElementById('policy-modal');
  var siteHeader = document.getElementById('site-header');
  var mobileDrawer = document.getElementById('mobile-drawer');
  var mobileBackdrop = document.getElementById('mobile-nav-backdrop');
  var mobileToggle = document.getElementById('mobile-menu-toggle');

  function syncMobileDrawerTop() {
    if (!mobileDrawer || !siteHeader) return;
    var rect = siteHeader.getBoundingClientRect();
    var topPx = Math.max(56, Math.round(rect.bottom));
    mobileDrawer.style.setProperty('--mobile-drawer-top', topPx + 'px');
  }

  function closeMobileMenu(restoreFocus) {
    if (!mobileDrawer || !mobileToggle) return;
    var wasOpen = mobileDrawer.classList.contains('is-open');
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileToggle.setAttribute('aria-label', 'Open navigation menu');
    mobileDrawer.classList.remove('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    if (mobileBackdrop) {
      mobileBackdrop.classList.remove('is-open');
    }
    document.body.classList.remove('mobile-menu-open');
    if (wasOpen && restoreFocus) {
      mobileToggle.focus();
    }
  }

  function openMobileMenu() {
    if (!mobileDrawer || !mobileToggle) return;
    syncMobileDrawerTop();
    mobileToggle.setAttribute('aria-expanded', 'true');
    mobileToggle.setAttribute('aria-label', 'Close navigation menu');
    mobileDrawer.classList.add('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    if (mobileBackdrop) {
      mobileBackdrop.classList.add('is-open');
    }
    document.body.classList.add('mobile-menu-open');
  }

  window.closeMobileMenu = closeMobileMenu;

  function closeAllModals() {
    closeMobileMenu(false);
    if (galleryModal) galleryModal.hidden = true;
    if (sampleModal) sampleModal.hidden = true;
    if (policyModal) policyModal.hidden = true;
    if (typeof window.closeCheckoutModal === 'function') {
      window.closeCheckoutModal();
    }
    document.body.style.overflow = '';
  }

  window.closeAllModals = closeAllModals;

  function getActiveGallerySlides() {
    var source =
      Array.isArray(window.__cmsGallerySlides) && window.__cmsGallerySlides.length
        ? window.__cmsGallerySlides
        : GALLERY_SLIDES;
    var mapped = source.map(function (slide, idx) {
      return {
        originalIndex: idx,
        title: slide.title,
        pageLabel: slide.pageLabel,
        src: slide.src,
        alt: slide.alt,
        visible: slide.visible !== false
      };
    });
    var visibleSlides = mapped.filter(function (s) {
      return s.visible;
    });
    return visibleSlides.length ? visibleSlides : mapped;
  }

  function renderGallerySlide(index) {
    var slides = getActiveGallerySlides();
    if (!slides.length) return;
    activeSlideIndex = ((index % slides.length) + slides.length) % slides.length;
    var slide = slides[activeSlideIndex];
    if (galleryTitle) galleryTitle.textContent = slide.title;
    if (galleryPage) galleryPage.textContent = slide.pageLabel;
    if (galleryImg) {
      galleryImg.setAttribute('src', slide.src);
      galleryImg.setAttribute('alt', slide.alt);
    }
    if (galleryCounter) {
      galleryCounter.textContent = activeSlideIndex + 1 + ' / ' + slides.length;
    }
  }

  function openGalleryModal(startIndex) {
    closeAllModals();
    var targetOrig = Number(startIndex) || 0;
    var slides = getActiveGallerySlides();
    var resolvedPos = 0;
    for (var i = 0; i < slides.length; i++) {
      if (slides[i].originalIndex === targetOrig) {
        resolvedPos = i;
        break;
      }
    }
    renderGallerySlide(resolvedPos);
    if (galleryModal) {
      galleryModal.hidden = false;
      document.body.style.overflow = 'hidden';
    }
  }

  function scrollToSectionHref(href) {
    if (!href || href.charAt(0) !== '#') return false;
    var target = document.querySelector(href);
    if (!target) return false;

    var reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var headerHeight = siteHeader ? Math.round(siteHeader.getBoundingClientRect().height) : 64;
    var targetTop =
      href === '#hero'
        ? 0
        : Math.max(0, Math.round((window.scrollY || window.pageYOffset || 0) + target.getBoundingClientRect().top - headerHeight - 8));

    window.scrollTo({
      top: targetTop,
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
    return true;
  }

  function initMobileMenu() {
    if (!mobileToggle || !mobileDrawer) return;

    mobileToggle.addEventListener('click', function () {
      var expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      if (expanded) {
        closeMobileMenu(false);
      } else {
        openMobileMenu();
      }
    });

    if (mobileBackdrop) {
      mobileBackdrop.addEventListener('click', function () {
        closeMobileMenu(false);
      });
    }

    var navAnchors = document.querySelectorAll('.mobile-drawer a[href^="#"], .desktop-nav a[href^="#"], .brand-logo[href^="#"]');
    for (var i = 0; i < navAnchors.length; i++) {
      navAnchors[i].addEventListener('click', function (e) {
        var href = e.currentTarget.getAttribute('href');
        var isInsideDrawer = mobileDrawer.contains(e.currentTarget);
        if (isInsideDrawer) {
          closeMobileMenu(false);
        }
        if (href && href.charAt(0) === '#') {
          if (scrollToSectionHref(href)) {
            e.preventDefault();
          }
        }
      });
    }

    var drawerButtons = mobileDrawer.querySelectorAll('button');
    for (var b = 0; b < drawerButtons.length; b++) {
      drawerButtons[b].addEventListener('click', function () {
        closeMobileMenu(false);
      });
    }

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1180) {
        closeMobileMenu(false);
      } else if (mobileDrawer.classList.contains('is-open')) {
        syncMobileDrawerTop();
      }
    });

    if (siteHeader) {
      var updateScrolledHeader = function () {
        siteHeader.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset || 0) > 8);
      };
      updateScrolledHeader();
      window.addEventListener('scroll', updateScrolledHeader, { passive: true });
    }
  }

  function initGalleryModal() {
    var triggers = document.querySelectorAll('[data-open-gallery]');
    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function (e) {
        var idx = e.currentTarget.getAttribute('data-open-gallery');
        openGalleryModal(Number(idx) || 0);
      });
    }

    var prevBtn = document.getElementById('gallery-prev-btn');
    var nextBtn = document.getElementById('gallery-next-btn');
    var closeBtn = document.getElementById('gallery-close-btn');

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        renderGallerySlide(activeSlideIndex - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        renderGallerySlide(activeSlideIndex + 1);
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeAllModals);
    if (galleryModal) {
      galleryModal.addEventListener('click', function (e) {
        if (e.target === galleryModal) closeAllModals();
      });
    }
  }

  function initSamplePdfModal() {
    var openBtn = document.getElementById('open-sample-pdf-btn');
    var closeBtn = document.getElementById('sample-close-btn');
    var form = document.getElementById('sample-download-form');
    var emailInput = document.getElementById('sample-email-input');
    var errMsg = document.getElementById('sample-error-msg');
    var okMsg = document.getElementById('sample-success-msg');
    var submitBtn = document.getElementById('sample-submit-btn');

    if (openBtn && sampleModal) {
      openBtn.addEventListener('click', function () {
        closeAllModals();
        if (errMsg) errMsg.hidden = true;
        if (okMsg) okMsg.hidden = true;
        sampleModal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (emailInput) emailInput.focus();
      });
    }

    if (closeBtn) closeBtn.addEventListener('click', closeAllModals);
    if (sampleModal) {
      sampleModal.addEventListener('click', function (e) {
        if (e.target === sampleModal) closeAllModals();
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (errMsg) errMsg.hidden = true;
        if (okMsg) okMsg.hidden = true;

        var email = (emailInput ? emailInput.value : '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          if (errMsg) {
            errMsg.textContent = 'Please enter a valid email address.';
            errMsg.hidden = false;
          }
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Preparing Sample PDF...';
        }

        fetch('/api/sample-download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email })
        })
          .then(function (res) {
            if (!res.ok) {
              return res.json().then(function (body) {
                throw new Error(body.error || 'Unable to download the sample PDF.');
              });
            }
            return res.blob();
          })
          .then(function (blob) {
            var url = URL.createObjectURL(blob);
            var link = document.createElement('a');
            link.href = url;
            link.download = '6000-English-Learning-Entries-Sample-Gyan-Singh.pdf';
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);

            if (okMsg) {
              okMsg.textContent = 'Your free 5-page sample PDF has started downloading.';
              okMsg.hidden = false;
            }
          })
          .catch(function (err) {
            if (errMsg) {
              errMsg.textContent = err.message || 'Unable to download sample right now.';
              errMsg.hidden = false;
            }
          })
          .finally(function () {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = 'Download 5-Page Sample PDF';
            }
          });
      });
    }
  }

  function initFaqAccordion() {
    var container = document.getElementById('faq-accordion');
    if (!container) return;

    container.addEventListener('click', function (e) {
      var target = e.target;
      var btn = target && target.closest ? target.closest('.faq-question') : null;
      if (!btn || !container.contains(btn)) return;
      var isExpanded = btn.getAttribute('aria-expanded') === 'true';
      var answer = btn.nextElementSibling;
      btn.setAttribute('aria-expanded', String(!isExpanded));
      if (answer) {
        answer.hidden = isExpanded;
      }
    });
  }

  function initPolicyModal() {
    var titleEl = document.getElementById('policy-modal-title');
    var bodyEl = document.getElementById('policy-modal-body');
    var closeBtn = document.getElementById('policy-close-btn');
    var triggers = document.querySelectorAll('[data-open-policy]');

    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function (e) {
        var key = e.currentTarget.getAttribute('data-open-policy');
        var data = POLICIES[key];
        if (!data || !policyModal) return;
        closeAllModals();
        if (titleEl) titleEl.textContent = data.title;
        if (bodyEl) {
          bodyEl.innerHTML = data.html;
          var cfg = window.EbookPaymentConfig;
          if (cfg && cfg.supportEmail) {
            var policyMailLinks = bodyEl.querySelectorAll('a[href^="mailto:"]');
            for (var pm = 0; pm < policyMailLinks.length; pm++) {
              policyMailLinks[pm].setAttribute('href', 'mailto:' + cfg.supportEmail);
              policyMailLinks[pm].textContent = cfg.supportEmail;
            }
          }
        }
        policyModal.hidden = false;
        document.body.style.overflow = 'hidden';
      });
    }

    if (closeBtn) closeBtn.addEventListener('click', closeAllModals);
    if (policyModal) {
      policyModal.addEventListener('click', function (e) {
        if (e.target === policyModal) closeAllModals();
      });
    }
  }

  function initStickyBuyBar() {
    var hero = document.getElementById('hero');
    var bar = document.getElementById('sticky-buy-bar');
    if (!hero || !bar || !('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var showSticky = !entries[i].isIntersecting;
          bar.hidden = !showSticky;
          document.body.classList.toggle('has-sticky-bar', showSticky);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(hero);
  }

  function initScrollReveals() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    var reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      document.documentElement.classList.remove('reveal-ready');
      for (var i = 0; i < items.length; i++) {
        items[i].classList.add('is-visible', 'is-revealed-done');
      }
      return;
    }

    document.documentElement.classList.add('reveal-ready');

    // Assign gentle sibling stagger delays per container grid/list (capped every 4 cards)
    var parentCounts = typeof WeakMap === 'function' ? new WeakMap() : null;
    for (var s = 0; s < items.length; s++) {
      var el = items[s];
      var parent = el.parentElement;
      if (parent && parentCounts) {
        var count = parentCounts.get(parent) || 0;
        parentCounts.set(parent, count + 1);
        var step = count % 4;
        if (step > 0) {
          el.style.setProperty('--reveal-delay', step * 55 + 'ms');
        }
      }
    }

    var observer = null;

    function markVisible(target) {
      if (target.classList.contains('is-visible')) return;
      target.classList.add('is-visible');
      if (observer) observer.unobserve(target);

      var delayMs = parseInt(target.style.getPropertyValue('--reveal-delay') || '0', 10) || 0;
      window.setTimeout(function () {
        target.classList.add('is-revealed-done');
        target.style.removeProperty('--reveal-delay');
      }, 540 + delayMs);
    }

    function revealVisibleAndPassed() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var triggerBottom = vh + 24;
      var scrollBottom = (window.scrollY || window.pageYOffset || 0) + vh;
      var atPageBottom = scrollBottom >= document.documentElement.scrollHeight - 40;

      for (var j = 0; j < items.length; j++) {
        var node = items[j];
        if (node.classList.contains('is-visible')) continue;
        var rect = node.getBoundingClientRect();
        if (atPageBottom || rect.top <= triggerBottom) {
          markVisible(node);
        }
      }
    }

    observer = new IntersectionObserver(
      function (entries) {
        for (var k = 0; k < entries.length; k++) {
          if (entries[k].isIntersecting) {
            markVisible(entries[k].target);
          }
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px 40px 0px'
      }
    );

    // Reveal items already in or above viewport before observing remaining sections
    revealVisibleAndPassed();
    for (var n = 0; n < items.length; n++) {
      if (!items[n].classList.contains('is-visible')) {
        observer.observe(items[n]);
      }
    }

    // Fallback check on fast scroll / anchor jumps so skipped sections never stay hidden
    var rafPending = false;
    function scheduleCheck() {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(function () {
        rafPending = false;
        revealVisibleAndPassed();
      });
    }

    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('hashchange', scheduleCheck);
  }

  function initKeyboardNav() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (mobileDrawer && mobileDrawer.classList.contains('is-open')) {
          closeMobileMenu(true);
        }
        closeAllModals();
      } else if (galleryModal && !galleryModal.hidden) {
        if (e.key === 'ArrowLeft') renderGallerySlide(activeSlideIndex - 1);
        if (e.key === 'ArrowRight') renderGallerySlide(activeSlideIndex + 1);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initMobileMenu();
    initGalleryModal();
    initSamplePdfModal();
    initFaqAccordion();
    initPolicyModal();
    initStickyBuyBar();
    initScrollReveals();
    initKeyboardNav();
  });
})();
