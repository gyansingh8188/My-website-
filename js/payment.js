/* ==========================================================================
   Configurable Payment & Verified PDF Delivery Integration (Vanilla JS)
   ========================================================================== */
(function () {
  'use strict';

  var DEFAULT_HEADLINE = 'Master English Vocabulary with 6,000 Words Phrases Sentences';

  var EbookPaymentConfig = {
    priceInr: 199,
    currency: 'INR',
    bookTitle: '6,000 English Learning Entries',
    author: 'Gyan Singh',
    heroHeadline: DEFAULT_HEADLINE,
    heroSubheadline:
      'Learn English faster with easy Hinglish meanings practical examples daily use sentences and phrasal verbs all in one ebook',
    whatsappNumber: '918052593075',
    supportEmail: 'gyanm775@gmail.com',
    checkoutEnabled: true,
    sampleDownloadEnabled: true,
    razorpayEnabled: true,
    upiQrEnabled: false,
    upiQrAvailable: false,
    whatsappFloatEnabled: false,
    salesPausedMessage:
      'Checkout is temporarily paused for maintenance. Please contact support for assistance.',
    checkoutEndpoint: '/api/payments/create-order',
    verifyEndpoint: '/api/payments/verify',
    upiQrEndpoint: '/api/payments/create-upi-qr',
    upiStatusEndpoint: '/api/payments/qr-status',
    submitUtrEndpoint: '/api/payments/submit-upi-utr',
    publicConfigEndpoint: '/api/config/public',
    downloadUrlFallback: '#pricing'
  };

  window.EbookPaymentConfig = EbookPaymentConfig;

  var checkoutModal = document.getElementById('checkout-modal');
  var stepForm = document.getElementById('checkout-step-form');
  var stepUpi = document.getElementById('checkout-step-upi');
  var stepSuccess = document.getElementById('checkout-step-success');

  var closeBtn = document.getElementById('checkout-close-btn');
  var nameInput = document.getElementById('buyer-name');
  var emailInput = document.getElementById('buyer-email');
  var phoneInput = document.getElementById('buyer-phone');
  var errorBox = document.getElementById('checkout-error-msg');
  var razorpayBtn = document.getElementById('pay-razorpay-btn');
  var upiQrBtn = document.getElementById('pay-upi-qr-btn');

  var upiPollStatus = document.getElementById('upi-poll-status');
  var upiQrImage = document.getElementById('upi-qr-image');
  var upiOrderIdEl = document.getElementById('upi-order-id');
  var upiIntentLink = document.getElementById('upi-intent-link');
  var upiUtrPanel = document.getElementById('upi-utr-panel');
  var upiUtrInput = document.getElementById('upi-utr-input');
  var upiUtrSubmitBtn = document.getElementById('upi-utr-submit-btn');
  var upiErrorBox = document.getElementById('upi-error-msg');
  var upiInfoBox = document.getElementById('upi-info-msg');
  var upiBackBtn = document.getElementById('upi-back-btn');

  var verifiedMeta = document.getElementById('verified-receipt-meta');
  var verifiedDownloadLink = document.getElementById('verified-download-link');
  var verifiedEmailNote = document.getElementById('verified-email-note');

  var activePollTimer = null;
  var activeUpiOrder = null;

  function formatInr(amount) {
    return '\u20B9' + Number(amount || 199).toLocaleString('en-IN');
  }

  function applyCheckoutButtonState() {
    if (!razorpayBtn) return;
    if (!EbookPaymentConfig.checkoutEnabled) {
      razorpayBtn.disabled = true;
      razorpayBtn.textContent = 'Checkout Temporarily Paused';
      return;
    }
    if (!EbookPaymentConfig.razorpayEnabled && !EbookPaymentConfig.upiQrEnabled) {
      razorpayBtn.disabled = true;
      razorpayBtn.textContent = 'Online Payment Unavailable';
      return;
    }
    razorpayBtn.disabled = false;
    razorpayBtn.textContent = 'Pay ' + formatInr(EbookPaymentConfig.priceInr) + ' Get Your Ebook \u2192';
  }

  function syncPriceAndLinks() {
    var priceText = formatInr(EbookPaymentConfig.priceInr);
    var priceNodes = document.querySelectorAll('[data-price-label]');
    for (var i = 0; i < priceNodes.length; i++) {
      priceNodes[i].textContent = priceText;
    }

    var cleanWa = String(EbookPaymentConfig.whatsappNumber || '').replace(/\D/g, '');
    var footerWa = document.getElementById('footer-whatsapp-link');
    var faqWa = document.getElementById('faq-whatsapp-link');
    if (cleanWa) {
      var waMsg = encodeURIComponent(
        'Hello ' + EbookPaymentConfig.author + ' Support, I have a question regarding "' + EbookPaymentConfig.bookTitle + '".'
      );
      var waUrl = 'https://wa.me/' + cleanWa + '?text=' + waMsg;
      if (footerWa) footerWa.setAttribute('href', waUrl);
      if (faqWa) faqWa.setAttribute('href', waUrl);
    }

    var sampleBtn = document.getElementById('open-sample-pdf-btn');
    if (sampleBtn) {
      sampleBtn.hidden = EbookPaymentConfig.sampleDownloadEnabled === false;
    }

    var email = String(EbookPaymentConfig.supportEmail || '').trim();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      var mailLinks = document.querySelectorAll('a[href^="mailto:"]');
      for (var m = 0; m < mailLinks.length; m++) {
        mailLinks[m].setAttribute('href', 'mailto:' + email);
        mailLinks[m].textContent = email;
      }
    }

    var brandTitles = document.querySelectorAll('.brand-title, .footer-brand h3, .sticky-buy-info strong, .checkout-product-title');
    for (var b = 0; b < brandTitles.length; b++) {
      brandTitles[b].textContent = EbookPaymentConfig.bookTitle;
    }

    var brandAuthors = document.querySelectorAll('.site-header .brand-author');
    for (var a = 0; a < brandAuthors.length; a++) {
      brandAuthors[a].textContent = 'By ' + EbookPaymentConfig.author;
    }

    var heroHeadlineEl = document.querySelector('.hero-headline');
    if (heroHeadlineEl && EbookPaymentConfig.heroHeadline) {
      if (EbookPaymentConfig.heroHeadline === DEFAULT_HEADLINE) {
        if (!heroHeadlineEl.querySelector('.text-accent')) {
          heroHeadlineEl.textContent = '';
          heroHeadlineEl.appendChild(document.createTextNode('Master English Vocabulary with '));
          var accentSpan = document.createElement('span');
          accentSpan.className = 'text-accent';
          accentSpan.textContent = '6,000 Words Phrases Sentences';
          heroHeadlineEl.appendChild(accentSpan);
        }
      } else {
        heroHeadlineEl.textContent = EbookPaymentConfig.heroHeadline;
      }
    }

    var heroSubEl = document.querySelector('.hero-subheadline');
    if (heroSubEl && EbookPaymentConfig.heroSubheadline) {
      heroSubEl.textContent = EbookPaymentConfig.heroSubheadline;
    }

    applyCheckoutButtonState();
  }

  function fetchPublicConfig() {
    fetch(EbookPaymentConfig.publicConfigEndpoint)
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (!data) return;
        if (typeof data.priceInr === 'number' && data.priceInr > 0) {
          EbookPaymentConfig.priceInr = data.priceInr;
        }
        if (data.currency) EbookPaymentConfig.currency = data.currency;
        if (data.productTitle) EbookPaymentConfig.bookTitle = data.productTitle;
        if (data.author) EbookPaymentConfig.author = data.author;
        if (data.heroHeadline) EbookPaymentConfig.heroHeadline = data.heroHeadline;
        if (data.heroSubheadline) EbookPaymentConfig.heroSubheadline = data.heroSubheadline;
        if (typeof data.checkoutEnabled === 'boolean') EbookPaymentConfig.checkoutEnabled = data.checkoutEnabled;
        if (typeof data.sampleDownloadEnabled === 'boolean') {
          EbookPaymentConfig.sampleDownloadEnabled = data.sampleDownloadEnabled;
        }
        if (typeof data.razorpayEnabled === 'boolean') EbookPaymentConfig.razorpayEnabled = data.razorpayEnabled;
        if (typeof data.upiQrEnabled === 'boolean') EbookPaymentConfig.upiQrEnabled = data.upiQrEnabled;
        if (typeof data.upiQrAvailable === 'boolean') EbookPaymentConfig.upiQrAvailable = data.upiQrAvailable;
        if (typeof data.whatsappFloatEnabled === 'boolean') {
          EbookPaymentConfig.whatsappFloatEnabled = data.whatsappFloatEnabled;
        }
        if (data.salesPausedMessage) EbookPaymentConfig.salesPausedMessage = data.salesPausedMessage;
        if (data.supportWhatsAppNumber) EbookPaymentConfig.whatsappNumber = data.supportWhatsAppNumber;
        if (data.supportEmail) EbookPaymentConfig.supportEmail = data.supportEmail;
        if (data.customBookCoverUrl && !data.siteContent) {
          var heroImg = document.getElementById('hero-cover-img');
          if (heroImg) {
            heroImg.setAttribute('src', data.customBookCoverUrl);
          }
        }
        syncPriceAndLinks();
        if (typeof window.applySiteContent === 'function') {
          window.applySiteContent(data);
        }
      })
      .catch(function () {
        // Retain safe configured defaults when backend config is unreachable
      });
  }

  function showError(target, message) {
    if (!target) return;
    target.textContent = message;
    target.hidden = false;
  }

  function clearFeedback(target) {
    if (!target) return;
    target.textContent = '';
    target.hidden = true;
  }

  function stopPolling() {
    if (activePollTimer) {
      clearInterval(activePollTimer);
      activePollTimer = null;
    }
  }

  function setStep(stepName) {
    if (!stepForm || !stepUpi || !stepSuccess) return;
    stepForm.hidden = stepName !== 'form';
    stepUpi.hidden = stepName !== 'upi';
    stepSuccess.hidden = stepName !== 'success';
  }

  function openCheckoutModal() {
    if (!checkoutModal) return;
    if (typeof window.closeAllModals === 'function') {
      window.closeAllModals();
    }
    clearFeedback(errorBox);
    clearFeedback(upiErrorBox);
    clearFeedback(upiInfoBox);
    setStep('form');
    applyCheckoutButtonState();
    if (!EbookPaymentConfig.checkoutEnabled) {
      showError(errorBox, EbookPaymentConfig.salesPausedMessage);
    } else if (!EbookPaymentConfig.razorpayEnabled && !EbookPaymentConfig.upiQrEnabled) {
      showError(errorBox, 'All payment methods are temporarily disabled. Please contact support.');
    }
    checkoutModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (nameInput && EbookPaymentConfig.checkoutEnabled) nameInput.focus();
  }

  function closeCheckoutModal() {
    if (!checkoutModal) return;
    stopPolling();
    checkoutModal.hidden = true;
    document.body.style.overflow = '';
  }

  function validateCustomerFields() {
    clearFeedback(errorBox);
    var name = (nameInput ? nameInput.value : '').trim();
    var email = (emailInput ? emailInput.value : '').trim().toLowerCase();
    var phone = (phoneInput ? phoneInput.value : '').replace(/[\s\-()]/g, '').trim();

    if (name.length < 2) {
      showError(errorBox, 'Please enter your full name (at least 2 characters).');
      if (nameInput) nameInput.focus();
      return null;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showError(errorBox, 'Please enter a valid email address for PDF delivery.');
      if (emailInput) emailInput.focus();
      return null;
    }

    if (phone && !/^\+?\d{10,15}$/.test(phone)) {
      showError(errorBox, 'Please enter a valid 10 to 15 digit mobile number or leave it blank.');
      if (phoneInput) phoneInput.focus();
      return null;
    }

    return { name: name, email: email, phone: phone };
  }

  function loadRazorpaySdk() {
    return new Promise(function (resolve, reject) {
      if (window.Razorpay) {
        resolve(window.Razorpay);
        return;
      }
      var existing = document.querySelector('script[data-razorpay-sdk]');
      if (existing) {
        existing.addEventListener('load', function () {
          resolve(window.Razorpay);
        });
        existing.addEventListener('error', function () {
          reject(new Error('Failed to load Razorpay SDK.'));
        });
        return;
      }
      var script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.setAttribute('data-razorpay-sdk', 'true');
      script.onload = function () {
        if (window.Razorpay) resolve(window.Razorpay);
        else reject(new Error('Razorpay checkout did not initialize.'));
      };
      script.onerror = function () {
        reject(new Error('Unable to load Razorpay checkout script. Check your internet connection.'));
      };
      document.head.appendChild(script);
    });
  }

  function revealVerifiedDownload(receipt) {
    stopPolling();
    if (!receipt || !receipt.verified || !receipt.downloadPath) {
      showError(errorBox, 'Payment verification could not be confirmed by server.');
      setStep('form');
      return;
    }

    setStep('success');
    if (verifiedMeta) {
      verifiedMeta.textContent =
        'Order ' +
        receipt.orderId +
        ' (' +
        formatInr(receipt.amountInr || EbookPaymentConfig.priceInr) +
        ') has been verified. Click "Download Ebook" below if your download does not begin automatically.';
    }
    if (verifiedDownloadLink) {
      verifiedDownloadLink.setAttribute('href', receipt.downloadPath);
    }
    if (verifiedEmailNote) {
      verifiedEmailNote.textContent =
        receipt.emailMessage ||
        (receipt.customerEmail
          ? 'Your download link has also been prepared for ' + receipt.customerEmail + '.'
          : '');
    }

    // Automatically trigger verified download once
    var autoLink = document.createElement('a');
    autoLink.href = receipt.downloadPath;
    autoLink.download = '6000-English-Learning-Entries-Gyan-Singh.pdf';
    document.body.appendChild(autoLink);
    autoLink.click();
    autoLink.remove();
  }

  function setBusy(button, isBusy, busyText, idleText) {
    if (!button) return;
    button.disabled = isBusy;
    if (isBusy) {
      button.textContent = busyText;
    } else if (idleText) {
      button.textContent = idleText;
    }
  }

  function handleRazorpayCheckout() {
    if (!EbookPaymentConfig.checkoutEnabled) {
      showError(errorBox, EbookPaymentConfig.salesPausedMessage);
      return;
    }
    if (!EbookPaymentConfig.razorpayEnabled) {
      if (EbookPaymentConfig.upiQrEnabled && EbookPaymentConfig.upiQrAvailable) {
        handleUpiQrCheckout();
        return;
      }
      showError(errorBox, 'Online payment is currently paused. Please contact support.');
      return;
    }
    var customer = validateCustomerFields();
    if (!customer) return;

    var idleLabel = 'Pay ' + formatInr(EbookPaymentConfig.priceInr) + ' Get Your Ebook \u2192';
    setBusy(razorpayBtn, true, 'Initializing Razorpay...', idleLabel);

    Promise.all([
      loadRazorpaySdk(),
      fetch(EbookPaymentConfig.checkoutEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customer)
      }).then(function (res) {
        return res.json().then(function (body) {
          if (!res.ok) throw new Error(body.error || 'Unable to create Razorpay order.');
          return body;
        });
      })
    ])
      .then(function (results) {
        var RazorpayCtor = results[0];
        var orderData = results[1];

        var options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency || EbookPaymentConfig.currency,
          name: EbookPaymentConfig.bookTitle,
          description: '192-Page Digital PDF E-book by ' + EbookPaymentConfig.author,
          order_id: orderData.razorpayOrderId,
          prefill: {
            name: customer.name,
            email: customer.email,
            contact: customer.phone || undefined
          },
          theme: {
            color: '#0E1E36'
          },
          handler: function (response) {
            setBusy(razorpayBtn, true, 'Verifying Payment Signature...', idleLabel);
            fetch(EbookPaymentConfig.verifyEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: orderData.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            })
              .then(function (res) {
                return res.json().then(function (body) {
                  if (!res.ok) throw new Error(body.error || 'Server payment verification failed.');
                  return body;
                });
              })
              .then(function (receipt) {
                setBusy(razorpayBtn, false, '', idleLabel);
                revealVerifiedDownload(receipt);
              })
              .catch(function (err) {
                setBusy(razorpayBtn, false, '', idleLabel);
                showError(errorBox, err.message || 'Verification error. Please contact support with your payment ID.');
              });
          },
          modal: {
            ondismiss: function () {
              setBusy(razorpayBtn, false, '', idleLabel);
            }
          }
        };

        var rzp = new RazorpayCtor(options);
        rzp.on('payment.failed', function (resp) {
          setBusy(razorpayBtn, false, '', idleLabel);
          var reason = (resp && resp.error && resp.error.description) || 'Payment was not completed.';
          showError(errorBox, reason);
        });
        rzp.open();
      })
      .catch(function (err) {
        setBusy(razorpayBtn, false, '', idleLabel);
        showError(errorBox, err.message || 'Unable to start Razorpay checkout right now.');
      });
  }

  function startQrPolling(orderId, pollToken) {
    stopPolling();
    activePollTimer = setInterval(function () {
      fetch(
        EbookPaymentConfig.upiStatusEndpoint +
          '/' +
          encodeURIComponent(orderId) +
          '?token=' +
          encodeURIComponent(pollToken)
      )
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .then(function (data) {
          if (data && data.status === 'paid' && data.receipt) {
            revealVerifiedDownload(data.receipt);
          }
        })
        .catch(function () {
          // Silently retry next poll interval
        });
    }, 3500);
  }

  function handleUpiQrCheckout() {
    if (!EbookPaymentConfig.checkoutEnabled) {
      showError(errorBox, EbookPaymentConfig.salesPausedMessage);
      return;
    }
    if (!EbookPaymentConfig.upiQrEnabled) {
      showError(errorBox, 'UPI QR payment is currently disabled.');
      return;
    }
    var customer = validateCustomerFields();
    if (!customer) return;

    clearFeedback(upiErrorBox);
    clearFeedback(upiInfoBox);
    setBusy(upiQrBtn, true, 'Generating Secure UPI QR...', 'Show Instant UPI QR Code');

    fetch(EbookPaymentConfig.upiQrEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customer)
    })
      .then(function (res) {
        return res.json().then(function (body) {
          if (!res.ok) throw new Error(body.error || 'Unable to generate UPI QR right now.');
          return body;
        });
      })
      .then(function (qrData) {
        setBusy(upiQrBtn, false, '', 'Show Instant UPI QR Code');
        activeUpiOrder = qrData;
        setStep('upi');

        if (upiQrImage) upiQrImage.setAttribute('src', qrData.qrImageUrl || '');
        if (upiOrderIdEl) upiOrderIdEl.textContent = qrData.orderId;

        if (upiIntentLink) {
          if (qrData.upiIntentUrl) {
            upiIntentLink.setAttribute('href', qrData.upiIntentUrl);
            upiIntentLink.hidden = false;
          } else {
            upiIntentLink.hidden = true;
          }
        }

        var isAutomatedRazorpayQr = qrData.provider === 'razorpay_qr';
        if (upiUtrPanel) {
          upiUtrPanel.hidden = isAutomatedRazorpayQr;
        }
        if (upiPollStatus) {
          upiPollStatus.textContent = isAutomatedRazorpayQr
            ? 'Scan QR to pay ' + formatInr(qrData.amountInr) + ' — auto-detecting verification...'
            : 'Scan QR to pay ' + formatInr(qrData.amountInr) + ', then submit your 12-digit UTR below.';
        }

        startQrPolling(qrData.orderId, qrData.pollToken);
      })
      .catch(function (err) {
        setBusy(upiQrBtn, false, '', 'Show Instant UPI QR Code');
        showError(errorBox, err.message || 'UPI QR initialization failed.');
      });
  }

  function handleUtrSubmit() {
    clearFeedback(upiErrorBox);
    clearFeedback(upiInfoBox);
    if (!activeUpiOrder) return;

    var utr = (upiUtrInput ? upiUtrInput.value : '').replace(/\s+/g, '').trim().toUpperCase();
    if (!/^[A-Z0-9]{10,24}$/.test(utr)) {
      showError(upiErrorBox, 'Please enter a valid 10 to 24 character UPI Ref / UTR number (usually 12 digits).');
      return;
    }

    setBusy(upiUtrSubmitBtn, true, 'Submitting UTR...', 'Submit UTR for Verification');
    fetch(EbookPaymentConfig.submitUtrEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: activeUpiOrder.orderId,
        pollToken: activeUpiOrder.pollToken,
        utr: utr
      })
    })
      .then(function (res) {
        return res.json().then(function (body) {
          if (!res.ok) throw new Error(body.error || 'Unable to submit UTR.');
          return body;
        });
      })
      .then(function (data) {
        setBusy(upiUtrSubmitBtn, false, '', 'Submit UTR for Verification');
        if (data.status === 'paid' && data.receipt) {
          revealVerifiedDownload(data.receipt);
          return;
        }
        if (upiInfoBox) {
          upiInfoBox.textContent =
            data.message || 'UTR submitted! Your PDF download link unlocks automatically once payment verification completes.';
          upiInfoBox.hidden = false;
        }
      })
      .catch(function (err) {
        setBusy(upiUtrSubmitBtn, false, '', 'Submit UTR for Verification');
        showError(upiErrorBox, err.message || 'Unable to submit UTR right now.');
      });
  }

  function initCheckoutBindings() {
    var openButtons = document.querySelectorAll('[data-open-checkout]');
    for (var i = 0; i < openButtons.length; i++) {
      openButtons[i].addEventListener('click', openCheckoutModal);
    }

    if (closeBtn) closeBtn.addEventListener('click', closeCheckoutModal);
    if (checkoutModal) {
      checkoutModal.addEventListener('click', function (e) {
        if (e.target === checkoutModal) closeCheckoutModal();
      });
    }

    var customerForm = document.getElementById('checkout-customer-form');
    if (customerForm) {
      customerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        handleRazorpayCheckout();
      });
    }
    if (razorpayBtn) razorpayBtn.addEventListener('click', handleRazorpayCheckout);
    if (upiQrBtn) upiQrBtn.addEventListener('click', handleUpiQrCheckout);
    if (upiUtrSubmitBtn) upiUtrSubmitBtn.addEventListener('click', handleUtrSubmit);
    if (upiBackBtn) {
      upiBackBtn.addEventListener('click', function () {
        stopPolling();
        clearFeedback(upiErrorBox);
        clearFeedback(upiInfoBox);
        setStep('form');
      });
    }

    window.closeCheckoutModal = closeCheckoutModal;
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncPriceAndLinks();
    fetchPublicConfig();
    initCheckoutBindings();
  });
})();
