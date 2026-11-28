/* ==========================================================================
   6,000 English Learning Entries — Admin Login & Full Control Dashboard (Vanilla JS)
   Session token is kept strictly in memory (never localStorage/sessionStorage).
   All dynamic strings are rendered safely via textContent (no innerHTML).
   ========================================================================== */
(function () {
  'use strict';

  var adminToken = '';
  var currentUserId = '';
  var configuredViaEnv = false;
  var currentAdminPath = '/admin';
  var currentAdminSlug = '';
  var routeLockedViaEnv = false;
  var allOrders = [];
  var allLeads = [];
  var allTickets = [];
  var activeOrderFilter = 'all';
  var searchQuery = '';
  var pendingCustomQrDataUrl = '';
  var clearCustomQrFlag = false;
  var currentSiteContent = null;
  var currentMediaSlots = null;
  var hasCustomCmsContent = false;

  var loadingPanel = document.getElementById('admin-loading-panel');
  var setupPanel = document.getElementById('admin-setup-panel');
  var loginPanel = document.getElementById('admin-login-panel');
  var dashboardPanel = document.getElementById('admin-dashboard-panel');

  var userBadge = document.getElementById('admin-user-badge');
  var userIdLabel = document.getElementById('admin-user-id-label');
  var logoutBtn = document.getElementById('admin-logout-btn');
  var refreshBtn = document.getElementById('admin-refresh-btn');

  var setupForm = document.getElementById('admin-setup-form');
  var setupUserIdInput = document.getElementById('setup-user-id');
  var setupPasswordInput = document.getElementById('setup-password');
  var setupConfirmInput = document.getElementById('setup-password-confirm');
  var setupAdminSlugInput = document.getElementById('setup-admin-slug');
  var setupGenerateSlugBtn = document.getElementById('setup-generate-slug-btn');
  var setupErrorMsg = document.getElementById('setup-error-msg');
  var setupSubmitBtn = document.getElementById('setup-submit-btn');

  var loginForm = document.getElementById('admin-login-form');
  var loginUserGroup = document.getElementById('login-user-id-group');
  var loginUserIdInput = document.getElementById('login-user-id');
  var loginPasswordInput = document.getElementById('login-password');
  var loginErrorMsg = document.getElementById('login-error-msg');
  var loginSubmitBtn = document.getElementById('login-submit-btn');

  var globalError = document.getElementById('dash-global-error');
  var globalSuccess = document.getElementById('dash-global-success');

  var kpiRevenue = document.getElementById('kpi-revenue');
  var kpiPaidCount = document.getElementById('kpi-paid-count');
  var kpiPendingCount = document.getElementById('kpi-pending-count');
  var kpiLeadsCount = document.getElementById('kpi-leads-count');

  var resentLinkBanner = document.getElementById('resent-link-banner');
  var resentLinkTitle = document.getElementById('resent-link-title');
  var resentLinkUrl = document.getElementById('resent-link-url');
  var copyResentLinkBtn = document.getElementById('copy-resent-link-btn');
  var dismissResentLinkBtn = document.getElementById('dismiss-resent-link-btn');

  var ordersSearchInput = document.getElementById('orders-search-input');
  var exportOrdersBtn = document.getElementById('export-orders-btn');
  var exportLeadsBtn = document.getElementById('export-leads-btn');
  var ordersTableBody = document.getElementById('orders-table-body');
  var leadsList = document.getElementById('leads-list');
  var ticketsList = document.getElementById('tickets-list');
  var leadsBadgeCount = document.getElementById('leads-badge-count');
  var ticketsBadgeCount = document.getElementById('tickets-badge-count');

  var storeOverrideBadge = document.getElementById('store-override-badge');
  var storeForm = document.getElementById('admin-store-settings-form');
  var storeCheckoutToggle = document.getElementById('store-checkout-enabled');
  var storeSampleToggle = document.getElementById('store-sample-enabled');
  var storeRazorpayToggle = document.getElementById('store-razorpay-enabled');
  var storeUpiToggle = document.getElementById('store-upi-enabled');
  var storeWhatsappToggle = document.getElementById('store-whatsapp-enabled');
  var storePausedMessageInput = document.getElementById('store-paused-message');
  var storeBookTitleInput = document.getElementById('store-book-title');
  var storeAuthorNameInput = document.getElementById('store-author-name');
  var storeHeroHeadlineInput = document.getElementById('store-hero-headline');
  var storeHeroSubheadlineInput = document.getElementById('store-hero-subheadline');
  var storeSupportEmailInput = document.getElementById('store-support-email');
  var storeWhatsappNumberInput = document.getElementById('store-whatsapp-number');
  var storeExpiryHoursInput = document.getElementById('store-expiry-hours');
  var storeMaxAttemptsInput = document.getElementById('store-max-attempts');
  var storeSaveBtn = document.getElementById('admin-store-save-btn');
  var storeResetBtn = document.getElementById('admin-store-reset-btn');

  var pdfStatusText = document.getElementById('pdf-status-text');
  var pdfForm = document.getElementById('admin-pdf-form');
  var pdfInput = document.getElementById('admin-pdf-input');
  var pdfUploadBtn = document.getElementById('admin-pdf-upload-btn');
  var pdfDownloadBtn = document.getElementById('admin-pdf-download-btn');
  var pdfDeleteBtn = document.getElementById('admin-pdf-delete-btn');

  var coverPreviewImg = document.getElementById('admin-cover-preview-img');
  var coverStatusText = document.getElementById('cover-status-text');
  var coverForm = document.getElementById('admin-cover-form');
  var coverInput = document.getElementById('admin-cover-input');
  var coverUploadBtn = document.getElementById('admin-cover-upload-btn');
  var coverResetBtn = document.getElementById('admin-cover-reset-btn');

  var gatewayStatusText = document.getElementById('gateway-status-text');
  var upiForm = document.getElementById('admin-upi-form');
  var upiIdInput = document.getElementById('admin-upi-id');
  var payeeNameInput = document.getElementById('admin-payee-name');
  var upiQrPreviewRow = document.getElementById('admin-upi-qr-preview-row');
  var upiQrPreviewImg = document.getElementById('admin-upi-qr-preview');
  var upiQrInput = document.getElementById('admin-upi-qr-input');
  var upiSaveBtn = document.getElementById('admin-upi-save-btn');
  var upiQrClearBtn = document.getElementById('admin-upi-qr-clear-btn');
  var upiResetBtn = document.getElementById('admin-upi-reset-btn');

  var routeModeBadge = document.getElementById('route-mode-badge');
  var routeStatusText = document.getElementById('route-status-text');
  var currentAdminUrlCode = document.getElementById('current-admin-url-code');
  var copyAdminUrlBtn = document.getElementById('copy-admin-url-btn');
  var routeForm = document.getElementById('admin-route-form');
  var accountAdminSlugInput = document.getElementById('account-admin-slug');
  var accountGenerateSlugBtn = document.getElementById('account-generate-slug-btn');
  var adminRouteSaveBtn = document.getElementById('admin-route-save-btn');
  var adminRouteResetBtn = document.getElementById('admin-route-reset-btn');

  var accountStatusText = document.getElementById('account-status-text');
  var accountModeBadge = document.getElementById('account-mode-badge');
  var credentialsForm = document.getElementById('admin-credentials-form');
  var accountCurrentPassInput = document.getElementById('account-current-password');
  var accountNewUserIdInput = document.getElementById('account-new-user-id');
  var accountNewPassInput = document.getElementById('account-new-password');
  var accountConfirmPassInput = document.getElementById('account-confirm-password');
  var credentialsSaveBtn = document.getElementById('admin-credentials-save-btn');

  var cmsStatusBadge = document.getElementById('cms-status-badge');
  var cmsSaveTopBtn = document.getElementById('cms-save-top-btn');
  var cmsSaveBottomBtn = document.getElementById('cms-save-bottom-btn');
  var cmsExpandAllBtn = document.getElementById('cms-expand-all-btn');
  var cmsCollapseAllBtn = document.getElementById('cms-collapse-all-btn');
  var cmsResetAllBtn = document.getElementById('cms-reset-all-btn');
  var cmsMediaGrid = document.getElementById('cms-media-grid');
  var cmsSectionsContainer = document.getElementById('cms-sections-container');

  function showMessage(target, text) {
    if (!target) return;
    target.textContent = text;
    target.hidden = false;
  }

  function clearMessage(target) {
    if (!target) return;
    target.textContent = '';
    target.hidden = true;
  }

  function formatInr(paise) {
    var inr = Math.round(Number(paise || 0) / 100);
    return '\u20B9' + inr.toLocaleString('en-IN');
  }

  function formatDate(iso) {
    if (!iso) return '-';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function createTextEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    return el;
  }

  function escapeCsvCell(value) {
    var str = String(value === undefined || value === null ? '' : value)
      .replace(/[\r\n]+/g, ' ')
      .trim();
    var safe = /^[=+\-@\t]/.test(str) ? "'" + str : str;
    if (safe.indexOf(',') !== -1 || safe.indexOf('"') !== -1) {
      return '"' + safe.replace(/"/g, '""') + '"';
    }
    return safe;
  }

  function downloadCsvFile(filename, headers, rows) {
    var lines = [headers.map(escapeCsvCell).join(',')];
    for (var i = 0; i < rows.length; i++) {
      lines.push(rows[i].map(escapeCsvCell).join(','));
    }
    var blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function requireTwoClickConfirm(btn, idleLabel, confirmLabel, onConfirm) {
    if (btn.getAttribute('data-confirming') === 'true') {
      btn.removeAttribute('data-confirming');
      onConfirm();
      return;
    }
    btn.setAttribute('data-confirming', 'true');
    btn.textContent = confirmLabel;
    window.setTimeout(function () {
      if (btn && btn.getAttribute('data-confirming') === 'true' && !btn.disabled) {
        btn.removeAttribute('data-confirming');
        btn.textContent = idleLabel;
      }
    }, 4000);
  }

  function setActiveView(viewName) {
    if (loadingPanel) loadingPanel.hidden = viewName !== 'loading';
    if (setupPanel) setupPanel.hidden = viewName !== 'setup';
    if (loginPanel) loginPanel.hidden = viewName !== 'login';
    if (dashboardPanel) dashboardPanel.hidden = viewName !== 'dashboard';

    if (viewName === 'setup' && setupAdminSlugInput && !setupAdminSlugInput.value.trim()) {
      setupAdminSlugInput.value = generateClientSecretSlug();
    }

    var signedIn = viewName === 'dashboard';
    if (userBadge) userBadge.hidden = !signedIn;
    if (logoutBtn) logoutBtn.hidden = !signedIn;
    if (signedIn && userIdLabel) {
      userIdLabel.textContent = currentUserId || 'admin';
    }
    syncAccountSecurityUi();
  }

  function generateClientSecretSlug() {
    var bytes = new Uint8Array(4);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    var hex = '';
    for (var j = 0; j < bytes.length; j++) {
      hex += ('0' + bytes[j].toString(16)).slice(-2);
    }
    return 'owner-' + hex;
  }

  function syncPrivateRouteUi() {
    var fullUrl = window.location.origin + (currentAdminPath || '/admin');
    if (currentAdminUrlCode) {
      currentAdminUrlCode.textContent = fullUrl;
    }
    if (accountAdminSlugInput) {
      accountAdminSlugInput.value = currentAdminSlug || '';
      accountAdminSlugInput.disabled = Boolean(routeLockedViaEnv);
    }
    if (routeModeBadge) {
      if (routeLockedViaEnv) {
        routeModeBadge.textContent = 'Locked by ADMIN_PATH';
      } else if (currentAdminSlug) {
        routeModeBadge.textContent = 'Stealth Secret URL Active';
      } else {
        routeModeBadge.textContent = 'Default /admin';
      }
    }
    if (routeStatusText) {
      if (routeLockedViaEnv) {
        routeStatusText.textContent =
          'Your secret admin path (' + currentAdminPath + ') is locked via the ADMIN_PATH environment variable.';
      } else if (currentAdminSlug) {
        routeStatusText.textContent =
          'Public /admin is hidden (returns 404 Not Found). Only your private URL (' +
          currentAdminPath +
          ') opens this dashboard.';
      } else {
        routeStatusText.textContent =
          'Currently using /admin. Set a secret custom path below so /admin returns 404 Not Found to everyone else.';
      }
    }
    var routeControls = [accountGenerateSlugBtn, adminRouteSaveBtn, adminRouteResetBtn];
    for (var i = 0; i < routeControls.length; i++) {
      if (routeControls[i]) {
        routeControls[i].disabled = Boolean(routeLockedViaEnv);
      }
    }
    if (adminRouteResetBtn && !routeLockedViaEnv) {
      adminRouteResetBtn.hidden = !currentAdminSlug;
    }
  }

  function syncAccountSecurityUi() {
    if (accountNewUserIdInput && currentUserId) {
      accountNewUserIdInput.value = currentUserId;
    }
    if (accountModeBadge) {
      accountModeBadge.textContent = configuredViaEnv ? 'Environment Secrets Active' : 'Dashboard Managed';
    }
    if (accountStatusText) {
      accountStatusText.textContent = configuredViaEnv
        ? 'Login is currently locked to ADMIN_USER_ID / ADMIN_PASSCODE environment secrets. Edit them in your Secrets settings.'
        : 'Signed in as "' + (currentUserId || 'admin') + '". Update your Admin User ID or password anytime below.';
    }
    var inputs = [
      accountCurrentPassInput,
      accountNewUserIdInput,
      accountNewPassInput,
      accountConfirmPassInput,
      credentialsSaveBtn,
    ];
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i]) inputs[i].disabled = Boolean(configuredViaEnv);
    }
    syncPrivateRouteUi();
  }

  function apiFetch(url, options) {
    var opts = options ? Object.assign({}, options) : {};
    var headers = Object.assign({}, opts.headers || {});
    if (adminToken) {
      headers.Authorization = 'Bearer ' + adminToken;
    }
    opts.headers = headers;

    return fetch(url, opts).then(function (res) {
      return res
        .json()
        .catch(function () {
          return {};
        })
        .then(function (data) {
          if (res.status === 401 && adminToken && url.indexOf('/api/admin/credentials') === -1) {
            adminToken = '';
            currentUserId = '';
            setActiveView('login');
          }
          if (!res.ok) {
            throw new Error(data.error || 'Request failed (' + res.status + ').');
          }
          return data;
        });
    });
  }

  function checkSession() {
    setActiveView('loading');
    apiFetch('/api/admin/session')
      .then(function (data) {
        configuredViaEnv = Boolean(data.configuredViaEnv);
        if (data.authenticated) {
          currentUserId = data.userId || currentUserId || 'admin';
          currentAdminPath = data.adminPath || '/admin';
          currentAdminSlug = data.adminRouteSlug || '';
          routeLockedViaEnv = Boolean(data.routeLockedViaEnv);
          setActiveView('dashboard');
          loadDashboardData();
        } else if (data.needsSetup) {
          setActiveView('setup');
          if (setupUserIdInput) setupUserIdInput.focus();
        } else {
          if (loginUserGroup) {
            loginUserGroup.hidden = data.requiresUserId === false;
          }
          if (loginUserIdInput) {
            loginUserIdInput.required = data.requiresUserId !== false;
          }
          setActiveView('login');
          if (data.requiresUserId !== false && loginUserIdInput) {
            loginUserIdInput.focus();
          } else if (loginPasswordInput) {
            loginPasswordInput.focus();
          }
        }
      })
      .catch(function () {
        setActiveView('login');
        showMessage(loginErrorMsg, 'Unable to reach server. Please refresh.');
      });
  }

  function renderKpis() {
    var paidOrders = allOrders.filter(function (o) {
      return o.status === 'paid';
    });
    var pendingOrders = allOrders.filter(function (o) {
      return o.status === 'pending_verification';
    });
    var totalPaise = paidOrders.reduce(function (sum, o) {
      return sum + Number(o.amountPaise || 19900);
    }, 0);

    if (kpiRevenue) kpiRevenue.textContent = formatInr(totalPaise);
    if (kpiPaidCount) kpiPaidCount.textContent = String(paidOrders.length);
    if (kpiPendingCount) kpiPendingCount.textContent = String(pendingOrders.length);
    if (kpiLeadsCount) kpiLeadsCount.textContent = String(allLeads.length);
  }

  function formatStatusLabel(status) {
    if (status === 'pending_verification') return 'Pending UPI';
    if (status === 'paid') return 'Paid';
    if (status === 'failed') return 'Failed';
    return 'Created';
  }

  function renderOrdersTable() {
    if (!ordersTableBody) return;
    ordersTableBody.textContent = '';

    var q = searchQuery.trim().toLowerCase();
    var filtered = allOrders.filter(function (order) {
      if (activeOrderFilter !== 'all' && order.status !== activeOrderFilter) {
        return false;
      }
      if (!q) return true;
      var haystack = [
        order.orderId || '',
        order.customerName || '',
        order.customerEmail || '',
        order.customerPhone || '',
        order.upiUtr || '',
        order.razorpayPaymentId || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.indexOf(q) !== -1;
    });

    if (!filtered.length) {
      var emptyTr = document.createElement('tr');
      var emptyTd = createTextEl('td', 'admin-empty-cell', 'No matching orders found.');
      emptyTd.setAttribute('colspan', '6');
      emptyTr.appendChild(emptyTd);
      ordersTableBody.appendChild(emptyTr);
      return;
    }

    filtered.forEach(function (order) {
      var tr = document.createElement('tr');

      var tdId = document.createElement('td');
      tdId.appendChild(createTextEl('span', 'admin-mono', order.orderId || '-'));
      tdId.appendChild(createTextEl('span', 'admin-muted', formatDate(order.createdAt)));
      tr.appendChild(tdId);

      var tdCust = document.createElement('td');
      tdCust.appendChild(createTextEl('strong', '', order.customerName || 'Customer'));
      tdCust.appendChild(createTextEl('span', 'admin-muted', order.customerEmail || '-'));
      if (order.customerPhone) {
        tdCust.appendChild(createTextEl('span', 'admin-muted', order.customerPhone));
      }
      tr.appendChild(tdCust);

      var tdMethod = document.createElement('td');
      var methodLabel =
        order.paymentMethod === 'direct_upi_qr'
          ? 'Direct UPI QR'
          : order.paymentMethod === 'razorpay_upi_qr'
            ? 'Razorpay UPI QR'
            : 'Razorpay Checkout';
      tdMethod.appendChild(createTextEl('span', '', methodLabel));
      if (order.upiUtr) {
        tdMethod.appendChild(createTextEl('span', 'admin-muted admin-mono', 'UTR: ' + order.upiUtr));
      } else if (order.razorpayPaymentId) {
        tdMethod.appendChild(createTextEl('span', 'admin-muted admin-mono', order.razorpayPaymentId));
      }
      tr.appendChild(tdMethod);

      var tdAmount = createTextEl('td', 'admin-mono', formatInr(order.amountPaise || 19900));
      tr.appendChild(tdAmount);

      var tdStatus = document.createElement('td');
      var badge = createTextEl(
        'span',
        'status-badge status-' + (order.status || 'created'),
        formatStatusLabel(order.status)
      );
      tdStatus.appendChild(badge);
      if (order.status === 'paid' && order.verifiedBy) {
        tdStatus.appendChild(createTextEl('span', 'admin-muted', 'via ' + order.verifiedBy));
      } else if (order.failureReason && order.status === 'failed') {
        tdStatus.appendChild(createTextEl('span', 'admin-muted', order.failureReason));
      }
      tr.appendChild(tdStatus);

      var tdActions = document.createElement('td');
      var wrap = document.createElement('div');
      wrap.className = 'admin-row-actions';

      if (order.status === 'paid') {
        var resendBtn = createTextEl('button', 'btn btn-secondary btn-xs', 'Resend Link');
        resendBtn.type = 'button';
        resendBtn.setAttribute('aria-label', 'Resend download link for ' + order.orderId);
        resendBtn.addEventListener('click', function () {
          resendOrderLink(order.orderId, resendBtn);
        });
        wrap.appendChild(resendBtn);
      } else {
        var verifyBtn = createTextEl('button', 'btn btn-primary btn-xs', 'Verify & Unlock');
        verifyBtn.type = 'button';
        verifyBtn.setAttribute('aria-label', 'Verify and unlock ' + order.orderId);
        verifyBtn.addEventListener('click', function () {
          verifyUpiOrder(order.orderId, verifyBtn);
        });
        wrap.appendChild(verifyBtn);

        if (order.status !== 'failed') {
          var rejectBtn = createTextEl('button', 'btn btn-danger-soft btn-xs', 'Reject');
          rejectBtn.type = 'button';
          rejectBtn.setAttribute('aria-label', 'Reject ' + order.orderId);
          rejectBtn.addEventListener('click', function () {
            rejectUpiOrder(order.orderId, rejectBtn);
          });
          wrap.appendChild(rejectBtn);
        }
      }

      var deleteBtn = createTextEl('button', 'btn btn-danger-soft btn-xs', 'Delete');
      deleteBtn.type = 'button';
      deleteBtn.setAttribute('aria-label', 'Delete order ' + order.orderId);
      deleteBtn.addEventListener('click', function () {
        requireTwoClickConfirm(deleteBtn, 'Delete', 'Confirm Delete?', function () {
          deleteOrderRecord(order.orderId, deleteBtn);
        });
      });
      wrap.appendChild(deleteBtn);

      tdActions.appendChild(wrap);
      tr.appendChild(tdActions);
      ordersTableBody.appendChild(tr);
    });
  }

  function renderLeadsAndTickets() {
    if (leadsBadgeCount) leadsBadgeCount.textContent = String(allLeads.length);
    if (ticketsBadgeCount) ticketsBadgeCount.textContent = String(allTickets.length);

    if (leadsList) {
      leadsList.textContent = '';
      if (!allLeads.length) {
        leadsList.appendChild(createTextEl('p', 'admin-card-desc', 'No sample PDF downloads recorded yet.'));
      } else {
        allLeads.forEach(function (lead) {
          var item = document.createElement('div');
          item.className = 'admin-list-item';

          var row = document.createElement('div');
          row.className = 'admin-list-row';

          var main = document.createElement('div');
          main.className = 'admin-list-main';
          main.appendChild(createTextEl('strong', '', lead.email || '-'));
          main.appendChild(createTextEl('span', 'admin-muted', formatDate(lead.createdAt)));

          var delBtn = createTextEl('button', 'btn btn-danger-soft btn-xs', 'Delete');
          delBtn.type = 'button';
          delBtn.setAttribute('aria-label', 'Delete sample lead ' + (lead.email || lead.id));
          delBtn.addEventListener('click', function () {
            requireTwoClickConfirm(delBtn, 'Delete', 'Confirm?', function () {
              deleteLeadRecord(lead.id, delBtn);
            });
          });

          row.appendChild(main);
          row.appendChild(delBtn);
          item.appendChild(row);
          leadsList.appendChild(item);
        });
      }
    }

    if (ticketsList) {
      ticketsList.textContent = '';
      if (!allTickets.length) {
        ticketsList.appendChild(createTextEl('p', 'admin-card-desc', 'No support tickets submitted yet.'));
      } else {
        allTickets.forEach(function (ticket) {
          var item = document.createElement('div');
          item.className = 'admin-list-item';

          var isResolved = ticket.status === 'resolved';
          var head = document.createElement('div');
          head.className = 'admin-ticket-head';
          head.appendChild(
            createTextEl('strong', '', (ticket.name || 'Customer') + ' (' + (ticket.email || '-') + ')')
          );
          head.appendChild(
            createTextEl(
              'span',
              'status-badge ' + (isResolved ? 'status-resolved' : 'status-open'),
              isResolved ? 'Resolved' : 'Open'
            )
          );

          item.appendChild(head);
          item.appendChild(createTextEl('p', '', ticket.message || ''));
          item.appendChild(
            createTextEl(
              'span',
              'admin-muted',
              (ticket.ticketId || '') +
                (ticket.orderId ? ' · Order ' + ticket.orderId : '') +
                ' · ' +
                formatDate(ticket.createdAt)
            )
          );

          var actions = document.createElement('div');
          actions.className = 'admin-inline-actions';

          var toggleBtn = createTextEl(
            'button',
            'btn btn-secondary btn-xs',
            isResolved ? 'Reopen Ticket' : 'Mark Resolved'
          );
          toggleBtn.type = 'button';
          toggleBtn.addEventListener('click', function () {
            updateTicketStatus(ticket.ticketId, isResolved ? 'open' : 'resolved', toggleBtn);
          });

          var delBtn = createTextEl('button', 'btn btn-danger-soft btn-xs', 'Delete');
          delBtn.type = 'button';
          delBtn.addEventListener('click', function () {
            requireTwoClickConfirm(delBtn, 'Delete', 'Confirm?', function () {
              deleteTicketRecord(ticket.ticketId, delBtn);
            });
          });

          actions.appendChild(toggleBtn);
          actions.appendChild(delBtn);
          item.appendChild(actions);
          ticketsList.appendChild(item);
        });
      }
    }
  }

  function showResentLinkBanner(orderId, url, message) {
    if (!resentLinkBanner || !resentLinkUrl) return;
    if (resentLinkTitle) {
      resentLinkTitle.textContent = 'Order ' + orderId + ' · ' + message;
    }
    resentLinkUrl.textContent = url;
    resentLinkBanner.hidden = false;
  }

  function verifyUpiOrder(orderId, btn) {
    clearMessage(globalError);
    clearMessage(globalSuccess);
    btn.disabled = true;
    btn.textContent = 'Verifying...';
    apiFetch('/api/admin/orders/' + encodeURIComponent(orderId) + '/verify-upi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
      .then(function (data) {
        showMessage(globalSuccess, 'Order ' + orderId + ' verified and ebook access unlocked.');
        if (data.receipt && data.receipt.downloadUrl) {
          showResentLinkBanner(orderId, data.receipt.downloadUrl, data.receipt.emailMessage || 'Access unlocked.');
        }
        loadDashboardData();
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = 'Verify & Unlock';
        showMessage(globalError, err.message || 'Unable to verify order.');
      });
  }

  function rejectUpiOrder(orderId, btn) {
    clearMessage(globalError);
    clearMessage(globalSuccess);
    btn.disabled = true;
    btn.textContent = 'Rejecting...';
    apiFetch('/api/admin/orders/' + encodeURIComponent(orderId) + '/reject-upi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'UPI UTR could not be matched.' }),
    })
      .then(function () {
        showMessage(globalSuccess, 'Order ' + orderId + ' marked as failed.');
        loadDashboardData();
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = 'Reject';
        showMessage(globalError, err.message || 'Unable to reject order.');
      });
  }

  function resendOrderLink(orderId, btn) {
    clearMessage(globalError);
    clearMessage(globalSuccess);
    btn.disabled = true;
    btn.textContent = 'Generating...';
    apiFetch('/api/admin/orders/' + encodeURIComponent(orderId) + '/resend-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
      .then(function (data) {
        showMessage(globalSuccess, data.message || 'Fresh download link generated.');
        if (data.downloadUrl) {
          showResentLinkBanner(orderId, data.downloadUrl, data.message || 'Copy link below.');
        }
      })
      .catch(function (err) {
        showMessage(globalError, err.message || 'Unable to resend link.');
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = 'Resend Link';
      });
  }

  function deleteOrderRecord(orderId, btn) {
    clearMessage(globalError);
    clearMessage(globalSuccess);
    btn.disabled = true;
    btn.textContent = 'Deleting...';
    apiFetch('/api/admin/orders/' + encodeURIComponent(orderId), {
      method: 'DELETE',
    })
      .then(function () {
        showMessage(globalSuccess, 'Order ' + orderId + ' deleted.');
        loadDashboardData();
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = 'Delete';
        showMessage(globalError, err.message || 'Unable to delete order.');
      });
  }

  function deleteLeadRecord(leadId, btn) {
    clearMessage(globalError);
    clearMessage(globalSuccess);
    btn.disabled = true;
    apiFetch('/api/admin/sample-leads/' + encodeURIComponent(leadId), {
      method: 'DELETE',
    })
      .then(function () {
        showMessage(globalSuccess, 'Sample lead removed.');
        loadDashboardData();
      })
      .catch(function (err) {
        btn.disabled = false;
        showMessage(globalError, err.message || 'Unable to delete sample lead.');
      });
  }

  function updateTicketStatus(ticketId, status, btn) {
    clearMessage(globalError);
    clearMessage(globalSuccess);
    btn.disabled = true;
    apiFetch('/api/admin/support-tickets/' + encodeURIComponent(ticketId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: status }),
    })
      .then(function () {
        showMessage(globalSuccess, 'Support ticket ' + ticketId + ' marked ' + status + '.');
        loadDashboardData();
      })
      .catch(function (err) {
        btn.disabled = false;
        showMessage(globalError, err.message || 'Unable to update ticket status.');
      });
  }

  function deleteTicketRecord(ticketId, btn) {
    clearMessage(globalError);
    clearMessage(globalSuccess);
    btn.disabled = true;
    apiFetch('/api/admin/support-tickets/' + encodeURIComponent(ticketId), {
      method: 'DELETE',
    })
      .then(function () {
        showMessage(globalSuccess, 'Support ticket ' + ticketId + ' deleted.');
        loadDashboardData();
      })
      .catch(function (err) {
        btn.disabled = false;
        showMessage(globalError, err.message || 'Unable to delete support ticket.');
      });
  }

  function populateStoreSettingsForm(data) {
    var s = data && data.settings ? data.settings : null;
    if (!s) return;
    if (storeOverrideBadge) {
      storeOverrideBadge.textContent = data.hasCustomOverrides ? 'Custom Overrides Active' : 'Default Config';
    }
    if (storeCheckoutToggle) storeCheckoutToggle.checked = s.checkoutEnabled !== false;
    if (storeSampleToggle) storeSampleToggle.checked = s.sampleDownloadEnabled !== false;
    if (storeRazorpayToggle) storeRazorpayToggle.checked = s.razorpayEnabled !== false;
    if (storeUpiToggle) storeUpiToggle.checked = s.upiQrEnabled !== false;
    if (storeWhatsappToggle) storeWhatsappToggle.checked = s.whatsappFloatEnabled !== false;
    if (storePausedMessageInput) storePausedMessageInput.value = s.salesPausedMessage || '';
    if (storeBookTitleInput) storeBookTitleInput.value = s.bookTitle || '';
    if (storeAuthorNameInput) storeAuthorNameInput.value = s.authorName || '';
    if (storeHeroHeadlineInput) storeHeroHeadlineInput.value = s.heroHeadline || '';
    if (storeHeroSubheadlineInput) storeHeroSubheadlineInput.value = s.heroSubheadline || '';
    if (storeSupportEmailInput) storeSupportEmailInput.value = s.supportEmail || '';
    if (storeWhatsappNumberInput) storeWhatsappNumberInput.value = s.supportWhatsAppNumber || '';
    if (storeExpiryHoursInput) storeExpiryHoursInput.value = String(s.downloadExpiryHours || 24);
    if (storeMaxAttemptsInput) storeMaxAttemptsInput.value = String(s.downloadMaxAttempts || 5);
  }

  function loadSettingsData() {
    apiFetch('/api/admin/upi-settings')
      .then(function (data) {
        if (pdfStatusText) {
          if (data.fullPdfUploaded) {
            var mb = (Number(data.fullPdfSizeBytes || 0) / (1024 * 1024)).toFixed(2);
            pdfStatusText.textContent = 'Full E-book PDF is uploaded and ready (' + mb + ' MB).';
          } else {
            pdfStatusText.textContent = 'No full PDF uploaded to private storage yet.';
          }
        }
        if (pdfDownloadBtn) pdfDownloadBtn.hidden = !data.fullPdfUploaded;
        if (pdfDeleteBtn) pdfDeleteBtn.hidden = !data.fullPdfUploaded;

        if (coverPreviewImg) {
          coverPreviewImg.setAttribute('src', data.customBookCoverUrl || '/assets/images/ebook-cover.png');
        }
        if (coverStatusText) {
          coverStatusText.textContent = data.customBookCoverUrl
            ? 'Custom uploaded book cover is active.'
            : 'Default book cover is active.';
        }

        if (gatewayStatusText) {
          var rzpText = data.razorpayConfigured ? 'Razorpay keys configured' : 'Razorpay keys not set';
          var upiText =
            data.savedSettings && data.savedSettings.upiId
              ? 'Merchant UPI: ' + data.savedSettings.upiId
              : data.envUpiConfigured
                ? 'Env UPI: ' + data.envUpiId
                : data.savedSettings && data.savedSettings.customQrDataUrl
                  ? 'Custom uploaded UPI QR active'
                  : 'Default QR fallback active';
          gatewayStatusText.textContent = rzpText + ' · ' + upiText;
        }

        if (upiIdInput) {
          upiIdInput.value = (data.savedSettings && data.savedSettings.upiId) || '';
        }
        if (payeeNameInput) {
          payeeNameInput.value =
            (data.savedSettings && data.savedSettings.payeeName) || data.envPayeeName || 'Gyan Singh';
        }

        pendingCustomQrDataUrl = '';
        clearCustomQrFlag = false;
        var savedQr = data.savedSettings && data.savedSettings.customQrDataUrl;
        if (upiQrPreviewRow && upiQrPreviewImg && upiQrClearBtn) {
          if (savedQr) {
            upiQrPreviewImg.setAttribute('src', savedQr);
            upiQrPreviewRow.hidden = false;
            upiQrClearBtn.hidden = false;
          } else {
            upiQrPreviewImg.removeAttribute('src');
            upiQrPreviewRow.hidden = true;
            upiQrClearBtn.hidden = true;
          }
        }
      })
      .catch(function () {
        // Non-fatal
      });

    apiFetch('/api/admin/store-settings')
      .then(function (data) {
        populateStoreSettingsForm(data);
      })
      .catch(function () {
        // Non-fatal
      });

    apiFetch('/api/admin/site-content')
      .then(function (data) {
        if (data && data.content) {
          currentSiteContent = data.content;
          currentMediaSlots = data.mediaSlots || {};
          hasCustomCmsContent = Boolean(data.hasCustomContent);
          renderCmsEditor();
        }
      })
      .catch(function () {
        // Non-fatal
      });

    apiFetch('/api/admin/session')
      .then(function (data) {
        if (data && data.authenticated) {
          currentAdminPath = data.adminPath || '/admin';
          currentAdminSlug = data.adminRouteSlug || '';
          routeLockedViaEnv = Boolean(data.routeLockedViaEnv);
          syncPrivateRouteUi();
        }
      })
      .catch(function () {
        // Non-fatal
      });
  }

  function loadDashboardData() {
    clearMessage(globalError);
    apiFetch('/api/admin/orders')
      .then(function (data) {
        allOrders = Array.isArray(data.orders) ? data.orders : [];
        allLeads = Array.isArray(data.sampleLeads) ? data.sampleLeads : [];
        allTickets = Array.isArray(data.supportTickets) ? data.supportTickets : [];
        renderKpis();
        renderOrdersTable();
        renderLeadsAndTickets();
        loadSettingsData();
      })
      .catch(function (err) {
        showMessage(globalError, err.message || 'Failed to load dashboard data.');
      });
  }

  function resizeQrFileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var objUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var maxDim = 520;
          var w = img.naturalWidth || 400;
          var h = img.naturalHeight || 400;
          var scale = Math.min(1, maxDim / Math.max(w, h));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          var pngUrl = canvas.toDataURL('image/png');
          if (pngUrl.length <= 300000) {
            URL.revokeObjectURL(objUrl);
            resolve(pngUrl);
            return;
          }
          var jpgUrl = canvas.toDataURL('image/jpeg', 0.85);
          URL.revokeObjectURL(objUrl);
          if (jpgUrl.length > 315000) {
            reject(new Error('QR image is still too large after compression. Choose a simpler QR image.'));
            return;
          }
          resolve(jpgUrl);
        } catch {
          URL.revokeObjectURL(objUrl);
          reject(new Error('Unable to process QR image.'));
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Invalid image file. Use PNG, JPG, or WebP.'));
      };
      img.src = objUrl;
    });
  }

  function initPasswordToggles() {
    var toggles = document.querySelectorAll('[data-toggle-password]');
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].addEventListener('click', function (e) {
        var btn = e.currentTarget;
        var targetId = btn.getAttribute('data-toggle-password');
        var input = document.getElementById(targetId);
        if (!input) return;
        var isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.textContent = isHidden ? 'Hide' : 'Show';
        btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      });
    }
  }

  function initTabs() {
    var tabButtons = document.querySelectorAll('[data-admin-tab]');
    var panels = document.querySelectorAll('.admin-tab-panel');
    for (var i = 0; i < tabButtons.length; i++) {
      tabButtons[i].addEventListener('click', function (e) {
        var selected = e.currentTarget.getAttribute('data-admin-tab');
        for (var j = 0; j < tabButtons.length; j++) {
          var isMatch = tabButtons[j].getAttribute('data-admin-tab') === selected;
          tabButtons[j].classList.toggle('is-active', isMatch);
          tabButtons[j].setAttribute('aria-selected', String(isMatch));
        }
        for (var k = 0; k < panels.length; k++) {
          panels[k].hidden = panels[k].id !== 'tab-' + selected;
        }
      });
    }
  }

  function initFiltersAndExports() {
    if (ordersSearchInput) {
      ordersSearchInput.addEventListener('input', function () {
        searchQuery = ordersSearchInput.value || '';
        renderOrdersTable();
      });
    }

    var filterBtns = document.querySelectorAll('[data-order-filter]');
    for (var i = 0; i < filterBtns.length; i++) {
      filterBtns[i].addEventListener('click', function (e) {
        activeOrderFilter = e.currentTarget.getAttribute('data-order-filter') || 'all';
        for (var j = 0; j < filterBtns.length; j++) {
          filterBtns[j].classList.toggle(
            'is-active',
            filterBtns[j].getAttribute('data-order-filter') === activeOrderFilter
          );
        }
        renderOrdersTable();
      });
    }

    if (exportOrdersBtn) {
      exportOrdersBtn.addEventListener('click', function () {
        if (!allOrders.length) {
          showMessage(globalError, 'No orders available to export yet.');
          return;
        }
        downloadCsvFile(
          'ebook-orders-' + new Date().toISOString().slice(0, 10) + '.csv',
          ['Order ID', 'Created At', 'Name', 'Email', 'Phone', 'Method', 'Amount INR', 'Status', 'Payment/UTR Ref', 'Paid At'],
          allOrders.map(function (o) {
            return [
              o.orderId,
              o.createdAt,
              o.customerName,
              o.customerEmail,
              o.customerPhone || '',
              o.paymentMethod,
              Math.round(Number(o.amountPaise || 19900) / 100),
              o.status,
              o.upiUtr || o.razorpayPaymentId || '',
              o.paidAt || '',
            ];
          })
        );
        showMessage(globalSuccess, 'Orders CSV exported (' + allOrders.length + ' rows).');
      });
    }

    if (exportLeadsBtn) {
      exportLeadsBtn.addEventListener('click', function () {
        if (!allLeads.length) {
          showMessage(globalError, 'No sample leads available to export yet.');
          return;
        }
        downloadCsvFile(
          'sample-leads-' + new Date().toISOString().slice(0, 10) + '.csv',
          ['Lead ID', 'Email', 'Source', 'Requested At'],
          allLeads.map(function (l) {
            return [l.id, l.email, l.source || 'preview_modal', l.createdAt];
          })
        );
        showMessage(globalSuccess, 'Sample leads CSV exported (' + allLeads.length + ' rows).');
      });
    }

    if (copyResentLinkBtn && resentLinkUrl) {
      copyResentLinkBtn.addEventListener('click', function () {
        var urlText = resentLinkUrl.textContent || '';
        if (!urlText) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(urlText).then(function () {
            copyResentLinkBtn.textContent = 'Copied!';
            window.setTimeout(function () {
              copyResentLinkBtn.textContent = 'Copy Link';
            }, 2000);
          });
        }
      });
    }

    if (dismissResentLinkBtn && resentLinkBanner) {
      dismissResentLinkBtn.addEventListener('click', function () {
        resentLinkBanner.hidden = true;
      });
    }
  }

  function initAuthForms() {
    if (setupGenerateSlugBtn && setupAdminSlugInput) {
      setupGenerateSlugBtn.addEventListener('click', function () {
        setupAdminSlugInput.value = generateClientSecretSlug();
      });
    }

    if (setupForm) {
      setupForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearMessage(setupErrorMsg);

        var userId = (setupUserIdInput ? setupUserIdInput.value : '').trim();
        var passcode = setupPasswordInput ? setupPasswordInput.value.trim() : '';
        var confirm = setupConfirmInput ? setupConfirmInput.value.trim() : '';
        var adminSlug = (setupAdminSlugInput ? setupAdminSlugInput.value : '').trim();

        if (!/^[a-zA-Z0-9._@-]{3,64}$/.test(userId)) {
          showMessage(setupErrorMsg, 'Enter a valid User ID (3–64 chars: letters, numbers, ., _, -, @).');
          return;
        }
        if (passcode.length < 8) {
          showMessage(setupErrorMsg, 'Password must be at least 8 characters long.');
          return;
        }
        if (passcode !== confirm) {
          showMessage(setupErrorMsg, 'Passwords do not match.');
          return;
        }

        setupSubmitBtn.disabled = true;
        setupSubmitBtn.textContent = 'Creating Admin Account...';

        apiFetch('/api/admin/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userId,
            passcode: passcode,
            adminSlug: adminSlug || undefined,
          }),
        })
          .then(function (data) {
            adminToken = data.token || '';
            currentUserId = data.userId || userId;
            configuredViaEnv = false;
            currentAdminPath = data.adminPath || '/admin';
            currentAdminSlug = data.adminRouteSlug || '';
            routeLockedViaEnv = Boolean(data.routeLockedViaEnv);
            if (currentAdminPath && window.location.pathname !== currentAdminPath && window.history && window.history.replaceState) {
              window.history.replaceState(null, '', currentAdminPath);
            }
            setupForm.reset();
            setActiveView('dashboard');
            if (currentAdminSlug) {
              showMessage(
                globalSuccess,
                'Admin account created! /admin is now hidden. Bookmark your private link: ' +
                  window.location.origin +
                  currentAdminPath
              );
            }
            loadDashboardData();
          })
          .catch(function (err) {
            showMessage(setupErrorMsg, err.message || 'Unable to create admin account.');
          })
          .finally(function () {
            setupSubmitBtn.disabled = false;
            setupSubmitBtn.textContent = 'Create Admin Account \u2192';
          });
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearMessage(loginErrorMsg);

        var userId = (loginUserIdInput ? loginUserIdInput.value : '').trim();
        var passcode = loginPasswordInput ? loginPasswordInput.value.trim() : '';

        if (loginUserGroup && !loginUserGroup.hidden && !userId) {
          showMessage(loginErrorMsg, 'Please enter your Admin User ID.');
          return;
        }
        if (!passcode) {
          showMessage(loginErrorMsg, 'Please enter your password.');
          return;
        }

        loginSubmitBtn.disabled = true;
        loginSubmitBtn.textContent = 'Signing In...';

        apiFetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: userId, passcode: passcode }),
        })
          .then(function (data) {
            adminToken = data.token || '';
            currentUserId = data.userId || userId || 'admin';
            loginForm.reset();
            setActiveView('dashboard');
            loadDashboardData();
          })
          .catch(function (err) {
            showMessage(loginErrorMsg, err.message || 'Invalid User ID or password.');
          })
          .finally(function () {
            loginSubmitBtn.disabled = false;
            loginSubmitBtn.textContent = 'Sign In to Dashboard \u2192';
          });
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        adminToken = '';
        currentUserId = '';
        allOrders = [];
        allLeads = [];
        allTickets = [];
        clearMessage(globalError);
        clearMessage(globalSuccess);
        if (resentLinkBanner) resentLinkBanner.hidden = true;
        checkSession();
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        clearMessage(globalSuccess);
        loadDashboardData();
      });
    }
  }

  function initStoreControlsForm() {
    if (storeForm) {
      storeForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearMessage(globalError);
        clearMessage(globalSuccess);

        var payload = {
          checkoutEnabled: storeCheckoutToggle ? storeCheckoutToggle.checked : true,
          sampleDownloadEnabled: storeSampleToggle ? storeSampleToggle.checked : true,
          razorpayEnabled: storeRazorpayToggle ? storeRazorpayToggle.checked : true,
          upiQrEnabled: storeUpiToggle ? storeUpiToggle.checked : true,
          whatsappFloatEnabled: storeWhatsappToggle ? storeWhatsappToggle.checked : true,
          salesPausedMessage: storePausedMessageInput ? storePausedMessageInput.value.trim() : '',
          bookTitle: storeBookTitleInput ? storeBookTitleInput.value.trim() : '',
          authorName: storeAuthorNameInput ? storeAuthorNameInput.value.trim() : '',
          heroHeadline: storeHeroHeadlineInput ? storeHeroHeadlineInput.value.trim() : '',
          heroSubheadline: storeHeroSubheadlineInput ? storeHeroSubheadlineInput.value.trim() : '',
          supportEmail: storeSupportEmailInput ? storeSupportEmailInput.value.trim() : '',
          supportWhatsAppNumber: storeWhatsappNumberInput ? storeWhatsappNumberInput.value.trim() : '',
          downloadExpiryHours: Number(storeExpiryHoursInput ? storeExpiryHoursInput.value : 24),
          downloadMaxAttempts: Number(storeMaxAttemptsInput ? storeMaxAttemptsInput.value : 5),
        };

        storeSaveBtn.disabled = true;
        storeSaveBtn.textContent = 'Saving Controls...';

        apiFetch('/api/admin/store-settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then(function (data) {
            populateStoreSettingsForm({ settings: data.settings, hasCustomOverrides: true });
            loadSettingsData();
            showMessage(globalSuccess, 'Storefront & checkout controls saved and applied live.');
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Unable to save storefront controls.');
          })
          .finally(function () {
            storeSaveBtn.disabled = false;
            storeSaveBtn.textContent = 'Save Store Settings';
          });
      });
    }

    if (storeResetBtn) {
      storeResetBtn.addEventListener('click', function () {
        requireTwoClickConfirm(storeResetBtn, 'Reset to Defaults', 'Confirm Reset?', function () {
          clearMessage(globalError);
          clearMessage(globalSuccess);
          storeResetBtn.disabled = true;
          storeResetBtn.textContent = 'Resetting...';
          apiFetch('/api/admin/store-settings', { method: 'DELETE' })
            .then(function (data) {
              populateStoreSettingsForm({ settings: data.settings, hasCustomOverrides: false });
              loadSettingsData();
              showMessage(globalSuccess, 'Storefront settings reset to defaults.');
            })
            .catch(function (err) {
              showMessage(globalError, err.message || 'Unable to reset storefront settings.');
            })
            .finally(function () {
              storeResetBtn.disabled = false;
              storeResetBtn.textContent = 'Reset to Defaults';
            });
        });
      });
    }
  }

  function initSettingsForms() {
    if (pdfForm) {
      pdfForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearMessage(globalError);
        clearMessage(globalSuccess);
        var file = pdfInput && pdfInput.files && pdfInput.files[0];
        if (!file) {
          showMessage(globalError, 'Please choose a PDF file first.');
          return;
        }

        pdfUploadBtn.disabled = true;
        pdfUploadBtn.textContent = 'Uploading PDF...';

        file
          .arrayBuffer()
          .then(function (buf) {
            return apiFetch('/api/admin/upload-pdf', {
              method: 'POST',
              headers: { 'Content-Type': 'application/pdf' },
              body: buf,
            });
          })
          .then(function (res) {
            pdfForm.reset();
            showMessage(globalSuccess, 'Full PDF uploaded (' + res.pageCount + ' pages).');
            loadSettingsData();
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Failed to upload PDF.');
          })
          .finally(function () {
            pdfUploadBtn.disabled = false;
            pdfUploadBtn.textContent = 'Upload Full PDF';
          });
      });
    }

    if (pdfDownloadBtn) {
      pdfDownloadBtn.addEventListener('click', function () {
        clearMessage(globalError);
        pdfDownloadBtn.disabled = true;
        pdfDownloadBtn.textContent = 'Preparing...';
        fetch('/api/admin/download-pdf', {
          headers: { Authorization: 'Bearer ' + adminToken },
        })
          .then(function (res) {
            if (!res.ok) throw new Error('Unable to download stored PDF.');
            return res.blob();
          })
          .then(function (blob) {
            var url = URL.createObjectURL(blob);
            var link = document.createElement('a');
            link.href = url;
            link.download = '6000-English-Learning-Entries-Gyan-Singh.pdf';
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Download failed.');
          })
          .finally(function () {
            pdfDownloadBtn.disabled = false;
            pdfDownloadBtn.textContent = 'Download Current PDF';
          });
      });
    }

    if (pdfDeleteBtn) {
      pdfDeleteBtn.addEventListener('click', function () {
        requireTwoClickConfirm(pdfDeleteBtn, 'Remove PDF', 'Confirm Remove?', function () {
          clearMessage(globalError);
          clearMessage(globalSuccess);
          pdfDeleteBtn.disabled = true;
          apiFetch('/api/admin/upload-pdf', { method: 'DELETE' })
            .then(function () {
              showMessage(globalSuccess, 'Full PDF removed from private storage.');
              loadSettingsData();
            })
            .catch(function (err) {
              showMessage(globalError, err.message || 'Unable to remove PDF.');
            })
            .finally(function () {
              pdfDeleteBtn.disabled = false;
              pdfDeleteBtn.textContent = 'Remove PDF';
            });
        });
      });
    }

    if (coverForm) {
      coverForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearMessage(globalError);
        clearMessage(globalSuccess);
        var file = coverInput && coverInput.files && coverInput.files[0];
        if (!file) {
          showMessage(globalError, 'Please choose an image file first.');
          return;
        }

        coverUploadBtn.disabled = true;
        coverUploadBtn.textContent = 'Uploading...';

        file
          .arrayBuffer()
          .then(function (buf) {
            return apiFetch('/api/admin/upload-cover', {
              method: 'POST',
              headers: { 'Content-Type': file.type || 'application/octet-stream' },
              body: buf,
            });
          })
          .then(function () {
            coverForm.reset();
            showMessage(globalSuccess, 'Book cover updated.');
            loadSettingsData();
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Failed to upload cover image.');
          })
          .finally(function () {
            coverUploadBtn.disabled = false;
            coverUploadBtn.textContent = 'Upload Cover';
          });
      });
    }

    if (coverResetBtn) {
      coverResetBtn.addEventListener('click', function () {
        clearMessage(globalError);
        clearMessage(globalSuccess);
        apiFetch('/api/admin/upload-cover', { method: 'DELETE' })
          .then(function () {
            showMessage(globalSuccess, 'Book cover reset to default.');
            loadSettingsData();
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Unable to reset cover.');
          });
      });
    }

    if (upiQrInput) {
      upiQrInput.addEventListener('change', function () {
        clearMessage(globalError);
        var file = upiQrInput.files && upiQrInput.files[0];
        if (!file) return;
        resizeQrFileToDataUrl(file)
          .then(function (dataUrl) {
            pendingCustomQrDataUrl = dataUrl;
            clearCustomQrFlag = false;
            if (upiQrPreviewImg && upiQrPreviewRow) {
              upiQrPreviewImg.setAttribute('src', dataUrl);
              upiQrPreviewRow.hidden = false;
            }
            if (upiQrClearBtn) upiQrClearBtn.hidden = false;
          })
          .catch(function (err) {
            upiQrInput.value = '';
            showMessage(globalError, err.message || 'Invalid QR image.');
          });
      });
    }

    if (upiQrClearBtn) {
      upiQrClearBtn.addEventListener('click', function () {
        pendingCustomQrDataUrl = '';
        clearCustomQrFlag = true;
        if (upiQrInput) upiQrInput.value = '';
        if (upiQrPreviewImg) upiQrPreviewImg.removeAttribute('src');
        if (upiQrPreviewRow) upiQrPreviewRow.hidden = true;
        upiQrClearBtn.hidden = true;
        showMessage(globalSuccess, 'Custom QR marked for removal. Click "Save UPI Settings" to apply.');
      });
    }

    if (upiForm) {
      upiForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearMessage(globalError);
        clearMessage(globalSuccess);

        var upiId = (upiIdInput ? upiIdInput.value : '').trim();
        var payeeName = (payeeNameInput ? payeeNameInput.value : '').trim();

        upiSaveBtn.disabled = true;
        upiSaveBtn.textContent = 'Saving...';

        apiFetch('/api/admin/upi-settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            upiId: upiId,
            payeeName: payeeName,
            customQrDataUrl: pendingCustomQrDataUrl || undefined,
            clearCustomQr: clearCustomQrFlag,
          }),
        })
          .then(function () {
            if (upiQrInput) upiQrInput.value = '';
            showMessage(globalSuccess, 'Merchant UPI settings saved.');
            loadSettingsData();
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Failed to save UPI settings.');
          })
          .finally(function () {
            upiSaveBtn.disabled = false;
            upiSaveBtn.textContent = 'Save UPI Settings';
          });
      });
    }

    if (upiResetBtn) {
      upiResetBtn.addEventListener('click', function () {
        requireTwoClickConfirm(upiResetBtn, 'Reset All UPI Settings', 'Confirm Reset?', function () {
          clearMessage(globalError);
          clearMessage(globalSuccess);
          upiResetBtn.disabled = true;
          apiFetch('/api/admin/upi-settings', { method: 'DELETE' })
            .then(function () {
              if (upiQrInput) upiQrInput.value = '';
              showMessage(globalSuccess, 'UPI settings reset to server defaults.');
              loadSettingsData();
            })
            .catch(function (err) {
              showMessage(globalError, err.message || 'Unable to reset UPI settings.');
            })
            .finally(function () {
              upiResetBtn.disabled = false;
              upiResetBtn.textContent = 'Reset All UPI Settings';
            });
        });
      });
    }
  }

  function initAccountSecurityForm() {
    if (copyAdminUrlBtn && currentAdminUrlCode) {
      copyAdminUrlBtn.addEventListener('click', function () {
        var text = currentAdminUrlCode.textContent || '';
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copyAdminUrlBtn.textContent = 'Copied!';
            window.setTimeout(function () {
              copyAdminUrlBtn.textContent = 'Copy Private Link';
            }, 2000);
          });
        }
      });
    }

    if (accountGenerateSlugBtn && accountAdminSlugInput) {
      accountGenerateSlugBtn.addEventListener('click', function () {
        accountAdminSlugInput.value = generateClientSecretSlug();
      });
    }

    if (routeForm) {
      routeForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearMessage(globalError);
        clearMessage(globalSuccess);

        var slug = accountAdminSlugInput ? accountAdminSlugInput.value.trim() : '';
        adminRouteSaveBtn.disabled = true;
        adminRouteSaveBtn.textContent = 'Saving URL...';

        apiFetch('/api/admin/route-slug', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: slug }),
        })
          .then(function (data) {
            currentAdminSlug = data.slug || '';
            currentAdminPath = data.adminPath || '/admin';
            if (window.history && window.history.replaceState && window.location.pathname !== currentAdminPath) {
              window.history.replaceState(null, '', currentAdminPath);
            }
            syncPrivateRouteUi();
            showMessage(
              globalSuccess,
              currentAdminSlug
                ? 'Stealth admin URL saved! /admin now returns 404. Bookmark: ' +
                    window.location.origin +
                    currentAdminPath
                : 'Admin portal path restored to /admin.'
            );
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Unable to update private admin URL.');
          })
          .finally(function () {
            adminRouteSaveBtn.disabled = false;
            adminRouteSaveBtn.textContent = 'Save & Switch Private URL';
          });
      });
    }

    if (adminRouteResetBtn) {
      adminRouteResetBtn.addEventListener('click', function () {
        requireTwoClickConfirm(adminRouteResetBtn, 'Reset to /admin', 'Confirm Reset?', function () {
          clearMessage(globalError);
          clearMessage(globalSuccess);
          adminRouteResetBtn.disabled = true;
          apiFetch('/api/admin/route-slug', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug: '' }),
          })
            .then(function (data) {
              currentAdminSlug = data.slug || '';
              currentAdminPath = data.adminPath || '/admin';
              if (window.history && window.history.replaceState && window.location.pathname !== currentAdminPath) {
                window.history.replaceState(null, '', currentAdminPath);
              }
              syncPrivateRouteUi();
              showMessage(globalSuccess, 'Admin URL reset to /admin.');
            })
            .catch(function (err) {
              showMessage(globalError, err.message || 'Unable to reset admin URL.');
            })
            .finally(function () {
              adminRouteResetBtn.disabled = false;
              adminRouteResetBtn.textContent = 'Reset to /admin';
            });
        });
      });
    }

    if (!credentialsForm) return;
    credentialsForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearMessage(globalError);
      clearMessage(globalSuccess);

      var currentPasscode = accountCurrentPassInput ? accountCurrentPassInput.value.trim() : '';
      var newUserId = accountNewUserIdInput ? accountNewUserIdInput.value.trim() : '';
      var newPasscode = accountNewPassInput ? accountNewPassInput.value.trim() : '';
      var confirmPasscode = accountConfirmPassInput ? accountConfirmPassInput.value.trim() : '';

      if (!currentPasscode) {
        showMessage(globalError, 'Enter your current password to confirm changes.');
        return;
      }
      if (!/^[a-zA-Z0-9._@-]{3,64}$/.test(newUserId)) {
        showMessage(globalError, 'Enter a valid Admin User ID (3–64 chars: letters, numbers, ., _, -, @).');
        return;
      }
      if (newPasscode && newPasscode.length < 8) {
        showMessage(globalError, 'New password must be at least 8 characters long.');
        return;
      }
      if (newPasscode !== confirmPasscode) {
        showMessage(globalError, 'New password and confirmation do not match.');
        return;
      }

      credentialsSaveBtn.disabled = true;
      credentialsSaveBtn.textContent = 'Updating Credentials...';

      apiFetch('/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPasscode: currentPasscode,
          newUserId: newUserId,
          newPasscode: newPasscode || undefined,
        }),
      })
        .then(function (data) {
          if (data.token) adminToken = data.token;
          if (data.userId) currentUserId = data.userId;
          if (userIdLabel) userIdLabel.textContent = currentUserId;
          if (accountCurrentPassInput) accountCurrentPassInput.value = '';
          if (accountNewPassInput) accountNewPassInput.value = '';
          if (accountConfirmPassInput) accountConfirmPassInput.value = '';
          syncAccountSecurityUi();
          showMessage(globalSuccess, 'Admin User ID and credentials updated successfully.');
        })
        .catch(function (err) {
          showMessage(globalError, err.message || 'Unable to update credentials.');
        })
        .finally(function () {
          credentialsSaveBtn.disabled = false;
          credentialsSaveBtn.textContent = 'Update Admin Credentials';
        });
    });
  }

  var MEDIA_SLOT_DEFS = [
    { slot: 'hero-cover', label: 'Hero Book Cover', defaultSrc: '/assets/images/ebook-cover.png' },
    { slot: 'author-avatar', label: 'Author Photo / Avatar', defaultSrc: '' },
    { slot: 'gallery-0', label: 'Preview 1: Cover Page', defaultSrc: '/assets/images/sample-cover.png' },
    { slot: 'gallery-1', label: 'Preview 2: Vocabulary', defaultSrc: '/assets/images/sample-vocabulary.png' },
    { slot: 'gallery-2', label: 'Preview 3: Phrasal Verbs', defaultSrc: '/assets/images/sample-phrasal-verbs.png' },
    { slot: 'gallery-3', label: 'Preview 4: Sentences', defaultSrc: '/assets/images/sample-sentences.png' },
  ];

  function isMediaSlotVisible(slot) {
    if (!currentSiteContent) return true;
    if (slot === 'hero-cover') return currentSiteContent.hero && currentSiteContent.hero.showImage !== false;
    if (slot === 'author-avatar') {
      return Boolean(currentSiteContent.author && currentSiteContent.author.showAvatarImage);
    }
    if (slot.indexOf('gallery-') === 0) {
      var idx = Number(slot.slice('gallery-'.length));
      var items = currentSiteContent.preview && currentSiteContent.preview.items;
      return items && items[idx] ? items[idx].showImage !== false : true;
    }
    return true;
  }

  function setMediaSlotVisible(slot, visible) {
    if (!currentSiteContent) return;
    if (slot === 'hero-cover' && currentSiteContent.hero) {
      currentSiteContent.hero.showImage = visible;
    } else if (slot === 'author-avatar' && currentSiteContent.author) {
      currentSiteContent.author.showAvatarImage = visible;
    } else if (slot.indexOf('gallery-') === 0) {
      var idx = Number(slot.slice('gallery-'.length));
      var items = currentSiteContent.preview && currentSiteContent.preview.items;
      if (items && items[idx]) {
        items[idx].showImage = visible;
      }
    }
  }

  function renderCmsMediaGrid() {
    if (!cmsMediaGrid || !currentSiteContent) return;
    cmsMediaGrid.textContent = '';

    MEDIA_SLOT_DEFS.forEach(function (def) {
      var slotInfo = (currentMediaSlots && currentMediaSlots[def.slot]) || {};
      var isCustom = Boolean((slotInfo.hasCustom || slotInfo.isCustom) && slotInfo.url);
      var isVisible = isMediaSlotVisible(def.slot);

      var card = document.createElement('article');
      card.className = 'cms-media-card';
      card.setAttribute('data-cms-media-slot', def.slot);

      var head = document.createElement('div');
      head.className = 'cms-media-head';
      head.appendChild(createTextEl('strong', '', def.label));
      var badge = createTextEl(
        'span',
        'status-badge ' + (isVisible ? 'status-paid' : 'status-failed'),
        isVisible ? (isCustom ? 'Custom Active' : 'Visible') : 'Hidden'
      );
      head.appendChild(badge);
      card.appendChild(head);

      var previewRow = document.createElement('div');
      previewRow.className = 'cms-media-preview-row';

      var thumbBox = document.createElement('div');
      thumbBox.className = 'cms-media-thumb-box';
      if (!isVisible) {
        thumbBox.appendChild(createTextEl('span', 'cms-media-placeholder', 'Hidden'));
      } else if (isCustom) {
        var customImg = document.createElement('img');
        customImg.src = slotInfo.url;
        customImg.alt = def.label;
        thumbBox.appendChild(customImg);
      } else if (def.defaultSrc) {
        var defImg = document.createElement('img');
        defImg.src = def.defaultSrc;
        defImg.alt = def.label;
        thumbBox.appendChild(defImg);
      } else {
        var monogram = (currentSiteContent.author && currentSiteContent.author.monogram) || 'GS';
        thumbBox.appendChild(createTextEl('span', 'cms-media-placeholder', monogram));
      }
      previewRow.appendChild(thumbBox);

      var metaText = !isVisible
        ? 'Image removed/hidden on storefront.'
        : isCustom
          ? 'Custom uploaded image is active.'
          : def.defaultSrc
            ? 'Built-in default image active.'
            : 'Using author initials monogram.';
      previewRow.appendChild(createTextEl('p', 'cms-media-meta', metaText));
      card.appendChild(previewRow);

      var fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/png,image/jpeg,image/webp';
      fileInput.className = 'cms-media-file-input';
      fileInput.setAttribute('aria-label', 'Choose image for ' + def.label);
      card.appendChild(fileInput);

      var actions = document.createElement('div');
      actions.className = 'admin-inline-actions';

      var uploadBtn = createTextEl('button', 'btn btn-primary btn-xs', 'Upload');
      uploadBtn.type = 'button';
      uploadBtn.addEventListener('click', function () {
        clearMessage(globalError);
        clearMessage(globalSuccess);
        var file = fileInput.files && fileInput.files[0];
        if (!file) {
          showMessage(globalError, 'Please choose a PNG, JPG, or WebP file for ' + def.label + '.');
          return;
        }
        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Uploading...';
        file
          .arrayBuffer()
          .then(function (buf) {
            return apiFetch('/api/admin/media/' + encodeURIComponent(def.slot), {
              method: 'POST',
              headers: { 'Content-Type': file.type || 'application/octet-stream' },
              body: buf,
            });
          })
          .then(function (res) {
            currentMediaSlots = res.mediaSlots || currentMediaSlots;
            if (res.content) currentSiteContent = res.content;
            hasCustomCmsContent = true;
            showMessage(globalSuccess, def.label + ' updated and activated live.');
            loadSettingsData();
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Failed to upload image.');
          })
          .finally(function () {
            uploadBtn.disabled = false;
            uploadBtn.textContent = 'Upload';
          });
      });
      actions.appendChild(uploadBtn);

      var removeHideBtn = createTextEl('button', 'btn btn-danger-soft btn-xs', 'Remove / Hide');
      removeHideBtn.type = 'button';
      removeHideBtn.addEventListener('click', function () {
        clearMessage(globalError);
        clearMessage(globalSuccess);
        removeHideBtn.disabled = true;
        apiFetch('/api/admin/media/' + encodeURIComponent(def.slot) + '?hide=true', { method: 'DELETE' })
          .then(function (res) {
            currentMediaSlots = res.mediaSlots || currentMediaSlots;
            if (res.content) currentSiteContent = res.content;
            hasCustomCmsContent = true;
            showMessage(globalSuccess, def.label + ' removed and hidden on storefront.');
            loadSettingsData();
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Unable to hide image.');
          })
          .finally(function () {
            removeHideBtn.disabled = false;
          });
      });
      actions.appendChild(removeHideBtn);

      var resetBtn = createTextEl('button', 'btn btn-secondary btn-xs', 'Reset Default');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', function () {
        clearMessage(globalError);
        clearMessage(globalSuccess);
        resetBtn.disabled = true;
        apiFetch('/api/admin/media/' + encodeURIComponent(def.slot), { method: 'DELETE' })
          .then(function (res) {
            currentMediaSlots = res.mediaSlots || currentMediaSlots;
            if (res.content) currentSiteContent = res.content;
            if (def.slot !== 'author-avatar' && !isMediaSlotVisible(def.slot)) {
              setMediaSlotVisible(def.slot, true);
              return apiFetch('/api/admin/site-content', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentSiteContent),
              });
            }
            return res;
          })
          .then(function () {
            showMessage(globalSuccess, def.label + ' reset to default.');
            loadSettingsData();
          })
          .catch(function (err) {
            showMessage(globalError, err.message || 'Unable to reset image.');
          })
          .finally(function () {
            resetBtn.disabled = false;
          });
      });
      actions.appendChild(resetBtn);

      card.appendChild(actions);
      cmsMediaGrid.appendChild(card);
    });
  }

  function makeCmsField(opts) {
    var wrap = document.createElement('div');
    wrap.className = 'cms-field';
    if (opts.fullWidth) wrap.style.gridColumn = '1 / -1';

    var id = 'cms-f-' + Math.random().toString(36).slice(2, 9);
    var label = document.createElement('label');
    label.setAttribute('for', id);
    label.textContent = opts.label;
    wrap.appendChild(label);

    var input = document.createElement(opts.multiline ? 'textarea' : 'input');
    input.id = id;
    if (!opts.multiline) input.type = 'text';
    if (opts.maxLength) input.maxLength = opts.maxLength;
    if (opts.placeholder) input.placeholder = opts.placeholder;
    input.value = opts.getValue() || '';
    input.addEventListener('input', function () {
      opts.setValue(input.value);
    });
    wrap.appendChild(input);
    return wrap;
  }

  function makeCmsSwitch(labelText, checked, onChange) {
    var lbl = document.createElement('label');
    lbl.className = 'cms-inline-switch';
    var input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'admin-switch';
    input.checked = Boolean(checked);
    input.addEventListener('change', function () {
      onChange(input.checked);
    });
    lbl.appendChild(createTextEl('span', '', labelText));
    lbl.appendChild(input);
    return lbl;
  }

  function makeCmsSectionCard(opts) {
    var details = document.createElement('details');
    details.className = 'cms-section-card';
    if (opts.defaultOpen) details.open = true;
    details.setAttribute('data-cms-section', opts.key);

    var summary = document.createElement('summary');
    summary.className = 'cms-section-summary';

    var left = document.createElement('div');
    left.className = 'cms-section-summary-left';
    left.appendChild(createTextEl('span', 'cms-section-chevron', '\u25B6'));
    var titleWrap = document.createElement('div');
    titleWrap.appendChild(createTextEl('div', 'cms-section-title', opts.title));
    if (opts.desc) titleWrap.appendChild(createTextEl('div', 'cms-section-desc', opts.desc));
    left.appendChild(titleWrap);
    summary.appendChild(left);

    if (typeof opts.getVisible === 'function' && typeof opts.setVisible === 'function') {
      var toggleWrap = document.createElement('div');
      toggleWrap.className = 'cms-section-toggle-wrap';
      toggleWrap.addEventListener('click', function (e) {
        e.stopPropagation();
      });
      var sw = makeCmsSwitch('Show Section', opts.getVisible(), function (val) {
        opts.setVisible(val);
      });
      toggleWrap.appendChild(sw);
      summary.appendChild(toggleWrap);
    }

    details.appendChild(summary);

    var body = document.createElement('div');
    body.className = 'cms-section-body';
    opts.renderBody(body);
    details.appendChild(body);
    return details;
  }

  function makeSubhead(title, extraNode) {
    var row = document.createElement('div');
    row.className = 'cms-subhead-row';
    row.appendChild(createTextEl('h3', '', title));
    if (extraNode) row.appendChild(extraNode);
    return row;
  }

  var THEME_PRESETS = [
    {
      id: 'pink-burgundy',
      name: 'Pink & Burgundy (Default)',
      colors: {
        accentColor: '#d84b7e',
        accentDarkColor: '#8f2149',
        headingColor: '#2a1228',
        bodyTextColor: '#55394f',
        pageBgColor: '#ffffff',
        surfaceBgColor: '#fff4f8',
        heroBgColor: '#fdecf2',
        footerBgColor: '#2b0f22',
      },
    },
    {
      id: 'royal-navy',
      name: 'Royal Navy & Gold',
      colors: {
        accentColor: '#c97a16',
        accentDarkColor: '#132a4a',
        headingColor: '#0f1f38',
        bodyTextColor: '#3f4e63',
        pageBgColor: '#ffffff',
        surfaceBgColor: '#f5f7fb',
        heroBgColor: '#eaf0fa',
        footerBgColor: '#0c182c',
      },
    },
    {
      id: 'emerald-cream',
      name: 'Emerald & Cream',
      colors: {
        accentColor: '#0d8a5f',
        accentDarkColor: '#09523a',
        headingColor: '#0f2a22',
        bodyTextColor: '#3e574e',
        pageBgColor: '#ffffff',
        surfaceBgColor: '#f2fbf7',
        heroBgColor: '#e2f7ee',
        footerBgColor: '#09221a',
      },
    },
    {
      id: 'indigo-violet',
      name: 'Indigo & Violet',
      colors: {
        accentColor: '#6344d4',
        accentDarkColor: '#381f85',
        headingColor: '#1c1438',
        bodyTextColor: '#4b4466',
        pageBgColor: '#ffffff',
        surfaceBgColor: '#f6f4ff',
        heroBgColor: '#ebe6ff',
        footerBgColor: '#181030',
      },
    },
    {
      id: 'crimson-ivory',
      name: 'Crimson & Ivory',
      colors: {
        accentColor: '#c93636',
        accentDarkColor: '#7a1919',
        headingColor: '#2b1010',
        bodyTextColor: '#5c3d3d',
        pageBgColor: '#ffffff',
        surfaceBgColor: '#fff5f5',
        heroBgColor: '#fde8e8',
        footerBgColor: '#260b0b',
      },
    },
  ];

  var THEME_COLOR_FIELDS = [
    { key: 'accentColor', label: 'Primary Accent Color', hint: 'Buy buttons, icons, links, highlights' },
    { key: 'accentDarkColor', label: 'Deep Brand / Banners', hint: 'Brand badge, stats strip, quote & pricing header' },
    { key: 'headingColor', label: 'Headings & Titles', hint: 'Hero headline, section & card headings' },
    { key: 'bodyTextColor', label: 'Body Paragraph Text', hint: 'Subheadings, descriptions & FAQ answers' },
    { key: 'pageBgColor', label: 'Main Page & Card Background', hint: 'White sections, cards & header backdrop' },
    { key: 'surfaceBgColor', label: 'Soft Section Tint', hint: 'Alternating tinted sections & card accents' },
    { key: 'heroBgColor', label: 'Hero Background Tint', hint: 'Top hero gradient backdrop' },
    { key: 'footerBgColor', label: 'Footer Background', hint: 'Bottom footer & legal bar' },
  ];

  function renderCmsSectionsEditor() {
    if (!cmsSectionsContainer || !currentSiteContent) return;
    var openKeys = {};
    var existingDetails = cmsSectionsContainer.querySelectorAll('details[data-cms-section]');
    for (var i = 0; i < existingDetails.length; i++) {
      if (existingDetails[i].open) {
        openKeys[existingDetails[i].getAttribute('data-cms-section')] = true;
      }
    }
    var hasExisting = existingDetails.length > 0;

    cmsSectionsContainer.textContent = '';
    var c = currentSiteContent;
    if (!c.theme) {
      c.theme = Object.assign({ preset: 'pink-burgundy' }, THEME_PRESETS[0].colors);
    }

    function isOpen(key, defOpen) {
      return hasExisting ? Boolean(openKeys[key]) : Boolean(defOpen);
    }

    // 0. Theme & Website Colors
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'theme',
        title: '0. Theme & Website Colors',
        desc: 'Customize all website colors (buttons, hero, backgrounds, headings, banners & footer) or pick a preset',
        defaultOpen: isOpen('theme', true),
        renderBody: function (body) {
          var resetColorsBtn = createTextEl('button', 'btn btn-secondary btn-xs', 'Reset Colors to Default');
          resetColorsBtn.type = 'button';
          body.appendChild(makeSubhead('One-Click Color Presets', resetColorsBtn));

          var presetsRow = document.createElement('div');
          presetsRow.className = 'cms-presets-row';

          var previewBox = document.createElement('div');
          previewBox.className = 'cms-theme-preview';

          var previewHero = document.createElement('div');
          previewHero.className = 'cms-theme-preview-hero';

          var previewCopy = document.createElement('div');
          previewCopy.className = 'cms-theme-preview-copy';
          var previewHeading = createTextEl('strong', '', 'Live Color Preview — 6,000 English Learning Entries');
          var previewSub = createTextEl('span', '', 'Instant preview of hero tint, heading, body text, accent CTA & footer.');
          previewCopy.appendChild(previewHeading);
          previewCopy.appendChild(previewSub);

          var previewActions = document.createElement('div');
          previewActions.className = 'cms-theme-preview-actions';
          var previewBtn = createTextEl('span', 'cms-theme-preview-btn', 'Buy Now – ₹199');
          previewActions.appendChild(previewBtn);

          previewHero.appendChild(previewCopy);
          previewHero.appendChild(previewActions);

          var previewBanner = document.createElement('div');
          previewBanner.className = 'cms-theme-preview-banner';
          previewBanner.appendChild(createTextEl('span', '', 'Deep Banner / Stats Strip'));
          var previewFooterChip = createTextEl('span', '', 'Footer Tone');
          previewFooterChip.style.padding = '3px 8px';
          previewFooterChip.style.borderRadius = '6px';
          previewBanner.appendChild(previewFooterChip);

          previewBox.appendChild(previewHero);
          previewBox.appendChild(previewBanner);

          var colorSyncHandlers = [];
          var presetBtns = [];

          function updateColorPreview() {
            var th = c.theme;
            previewHero.style.background =
              'linear-gradient(135deg, ' + (th.pageBgColor || '#ffffff') + ' 0%, ' + (th.heroBgColor || '#fdecf2') + ' 100%)';
            previewHeading.style.color = th.headingColor || '#2a1228';
            previewSub.style.color = th.bodyTextColor || '#55394f';
            previewBtn.style.background = th.accentColor || '#d84b7e';
            previewBanner.style.background = th.accentDarkColor || '#8f2149';
            previewBanner.style.color = '#ffffff';
            previewFooterChip.style.background = th.footerBgColor || '#2b0f22';
            previewFooterChip.style.color = '#ffffff';
            presetBtns.forEach(function (item) {
              item.btn.classList.toggle('is-active', th.preset === item.id);
            });
          }

          function applyThemePreset(preset) {
            c.theme.preset = preset.id;
            Object.keys(preset.colors).forEach(function (k) {
              c.theme[k] = preset.colors[k];
            });
            colorSyncHandlers.forEach(function (fn) {
              fn();
            });
            updateColorPreview();
          }

          THEME_PRESETS.forEach(function (preset) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cms-preset-btn' + (c.theme.preset === preset.id ? ' is-active' : '');
            var dots = document.createElement('span');
            dots.className = 'cms-preset-dots';
            [preset.colors.accentColor, preset.colors.accentDarkColor, preset.colors.heroBgColor].forEach(function (hex) {
              var dot = document.createElement('span');
              dot.className = 'cms-preset-dot';
              dot.style.background = hex;
              dots.appendChild(dot);
            });
            btn.appendChild(dots);
            btn.appendChild(createTextEl('span', '', preset.name));
            btn.addEventListener('click', function () {
              applyThemePreset(preset);
            });
            presetBtns.push({ id: preset.id, btn: btn });
            presetsRow.appendChild(btn);
          });

          resetColorsBtn.addEventListener('click', function () {
            applyThemePreset(THEME_PRESETS[0]);
          });

          body.appendChild(presetsRow);
          body.appendChild(previewBox);
          body.appendChild(makeSubhead('Custom Color Pickers (Click color box or enter #HEX)'));

          var colorGrid = document.createElement('div');
          colorGrid.className = 'cms-color-grid';

          THEME_COLOR_FIELDS.forEach(function (spec) {
            var card = document.createElement('div');
            card.className = 'cms-color-field';
            var inputId = 'cms-color-' + spec.key;
            var label = document.createElement('label');
            label.setAttribute('for', inputId + '-hex');
            label.textContent = spec.label;
            card.appendChild(label);
            card.appendChild(createTextEl('span', 'cms-color-hint', spec.hint));

            var row = document.createElement('div');
            row.className = 'cms-color-input-row';

            var picker = document.createElement('input');
            picker.type = 'color';
            picker.id = inputId;
            picker.className = 'cms-color-swatch';
            picker.setAttribute('aria-label', spec.label + ' color picker');

            var hexInput = document.createElement('input');
            hexInput.type = 'text';
            hexInput.id = inputId + '-hex';
            hexInput.className = 'cms-color-hex';
            hexInput.maxLength = 7;
            hexInput.placeholder = '#d84b7e';

            function syncFromModel() {
              var val = c.theme[spec.key] || THEME_PRESETS[0].colors[spec.key];
              picker.value = /^#[0-9a-fA-F]{6}$/.test(val) ? val : THEME_PRESETS[0].colors[spec.key];
              hexInput.value = val;
            }
            syncFromModel();
            colorSyncHandlers.push(syncFromModel);

            picker.addEventListener('input', function () {
              c.theme.preset = 'custom';
              c.theme[spec.key] = picker.value.toLowerCase();
              hexInput.value = c.theme[spec.key];
              updateColorPreview();
            });

            hexInput.addEventListener('input', function () {
              var raw = hexInput.value.trim();
              if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
                c.theme.preset = 'custom';
                c.theme[spec.key] = raw.toLowerCase();
                picker.value = raw.toLowerCase();
                updateColorPreview();
              } else {
                c.theme.preset = 'custom';
                c.theme[spec.key] = raw;
              }
            });

            row.appendChild(picker);
            row.appendChild(hexInput);
            card.appendChild(row);
            colorGrid.appendChild(card);
          });

          body.appendChild(colorGrid);
          updateColorPreview();
        },
      })
    );

    // 1. Header & Navigation
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'header',
        title: '1. Header & Navigation Bar',
        desc: 'Brand badge, header title, subtitle, Buy button, and navigation links',
        defaultOpen: isOpen('header', false),
        getVisible: function () {
          return c.header.visible !== false;
        },
        setVisible: function (v) {
          c.header.visible = v;
        },
        renderBody: function (body) {
          var grid = document.createElement('div');
          grid.className = 'cms-field-grid';
          grid.appendChild(
            makeCmsField({
              label: 'Brand Mark (e.g. 6K)',
              maxLength: 6,
              getValue: function () {
                return c.header.brandMark;
              },
              setValue: function (v) {
                c.header.brandMark = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Header Brand Title',
              maxLength: 120,
              getValue: function () {
                return c.header.brandTitle;
              },
              setValue: function (v) {
                c.header.brandTitle = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Header Subtitle (blank to hide)',
              maxLength: 80,
              getValue: function () {
                return c.header.brandSubtitle;
              },
              setValue: function (v) {
                c.header.brandSubtitle = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Header Buy Button Text',
              maxLength: 40,
              getValue: function () {
                return c.header.ctaLabel;
              },
              setValue: function (v) {
                c.header.ctaLabel = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Mobile Drawer Author Link Label',
              maxLength: 40,
              getValue: function () {
                return c.header.authorDrawerLabel;
              },
              setValue: function (v) {
                c.header.authorDrawerLabel = v;
              },
            })
          );
          body.appendChild(grid);

          body.appendChild(makeSubhead('Navigation Links'));
          var navGrid = document.createElement('div');
          navGrid.className = 'cms-items-grid';
          (c.header.navLinks || []).forEach(function (link, idx) {
            var itemCard = document.createElement('div');
            itemCard.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Nav Link #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', link.visible !== false, function (v) {
                link.visible = v;
              })
            );
            itemCard.appendChild(head);
            itemCard.appendChild(
              makeCmsField({
                label: 'Label',
                maxLength: 40,
                getValue: function () {
                  return link.label;
                },
                setValue: function (v) {
                  link.label = v;
                },
              })
            );
            itemCard.appendChild(
              makeCmsField({
                label: 'Target URL / Anchor (#section or https://...)',
                maxLength: 240,
                getValue: function () {
                  return link.href;
                },
                setValue: function (v) {
                  link.href = v;
                },
              })
            );
            navGrid.appendChild(itemCard);
          });
          body.appendChild(navGrid);
        },
      })
    );

    // 2. Hero
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'hero',
        title: '2. Hero Section',
        desc: 'Main headline, subheading, badges, CTAs, and cover image toggle',
        defaultOpen: isOpen('hero', true),
        getVisible: function () {
          return c.hero.visible !== false;
        },
        setVisible: function (v) {
          c.hero.visible = v;
        },
        renderBody: function (body) {
          body.appendChild(
            makeCmsSwitch('Show Hero Cover Image', c.hero.showImage !== false, function (v) {
              c.hero.showImage = v;
              renderCmsMediaGrid();
            })
          );
          var grid = document.createElement('div');
          grid.className = 'cms-field-grid';
          grid.appendChild(
            makeCmsField({
              label: 'Hero Headline',
              maxLength: 180,
              fullWidth: true,
              getValue: function () {
                return c.hero.headline;
              },
              setValue: function (v) {
                c.hero.headline = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Hero Subheading',
              maxLength: 360,
              multiline: true,
              fullWidth: true,
              getValue: function () {
                return c.hero.subheadline;
              },
              setValue: function (v) {
                c.hero.subheadline = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Primary Buy Button Label',
              maxLength: 40,
              getValue: function () {
                return c.hero.primaryCtaLabel;
              },
              setValue: function (v) {
                c.hero.primaryCtaLabel = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Secondary Preview Button Label',
              maxLength: 40,
              getValue: function () {
                return c.hero.secondaryCtaLabel;
              },
              setValue: function (v) {
                c.hero.secondaryCtaLabel = v;
              },
            })
          );
          for (var b = 0; b < 3; b++) {
            (function (idx) {
              grid.appendChild(
                makeCmsField({
                  label: 'Hero Badge ' + (idx + 1) + ' (blank to hide)',
                  maxLength: 60,
                  getValue: function () {
                    return c.hero.badges[idx];
                  },
                  setValue: function (v) {
                    c.hero.badges[idx] = v;
                  },
                })
              );
            })(b);
          }
          grid.appendChild(
            makeCmsField({
              label: 'Cover Image Alt Text',
              maxLength: 140,
              getValue: function () {
                return c.hero.imageAlt;
              },
              setValue: function (v) {
                c.hero.imageAlt = v;
              },
            })
          );
          body.appendChild(grid);
        },
      })
    );

    // 3. Stats
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'stats',
        title: '3. Quick Stats Strip',
        desc: '3 highlight stat blocks right below the hero',
        defaultOpen: isOpen('stats', false),
        getVisible: function () {
          return c.stats.visible !== false;
        },
        setVisible: function (v) {
          c.stats.visible = v;
        },
        renderBody: function (body) {
          var itemsGrid = document.createElement('div');
          itemsGrid.className = 'cms-items-grid';
          (c.stats.items || []).forEach(function (item, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Stat Block #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', item.visible !== false, function (v) {
                item.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Stat Value',
                maxLength: 60,
                getValue: function () {
                  return item.value;
                },
                setValue: function (v) {
                  item.value = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Stat Description',
                maxLength: 80,
                getValue: function () {
                  return item.label;
                },
                setValue: function (v) {
                  item.label = v;
                },
              })
            );
            itemsGrid.appendChild(card);
          });
          body.appendChild(itemsGrid);
        },
      })
    );

    // 4. Benefits
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'benefits',
        title: '4. Benefits Section',
        desc: 'Section heading and 4 learner highlight cards',
        defaultOpen: isOpen('benefits', false),
        getVisible: function () {
          return c.benefits.visible !== false;
        },
        setVisible: function (v) {
          c.benefits.visible = v;
        },
        renderBody: function (body) {
          body.appendChild(
            makeCmsField({
              label: 'Section Heading',
              maxLength: 140,
              getValue: function () {
                return c.benefits.title;
              },
              setValue: function (v) {
                c.benefits.title = v;
              },
            })
          );
          var itemsGrid = document.createElement('div');
          itemsGrid.className = 'cms-items-grid';
          (c.benefits.items || []).forEach(function (item, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Benefit Card #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', item.visible !== false, function (v) {
                item.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Title',
                maxLength: 80,
                getValue: function () {
                  return item.title;
                },
                setValue: function (v) {
                  item.title = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Description',
                maxLength: 160,
                getValue: function () {
                  return item.description;
                },
                setValue: function (v) {
                  item.description = v;
                },
              })
            );
            itemsGrid.appendChild(card);
          });
          body.appendChild(itemsGrid);
        },
      })
    );

    // 5. What's Inside
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'inside',
        title: "5. What's Inside the E-book",
        desc: 'Intro copy, book spec rows, and 4 content pillar cards',
        defaultOpen: isOpen('inside', false),
        getVisible: function () {
          return c.inside.visible !== false;
        },
        setVisible: function (v) {
          c.inside.visible = v;
        },
        renderBody: function (body) {
          var topGrid = document.createElement('div');
          topGrid.className = 'cms-field-grid';
          topGrid.appendChild(
            makeCmsField({
              label: 'Section Heading',
              maxLength: 140,
              getValue: function () {
                return c.inside.title;
              },
              setValue: function (v) {
                c.inside.title = v;
              },
            })
          );
          topGrid.appendChild(
            makeCmsField({
              label: 'Lead Description',
              maxLength: 240,
              multiline: true,
              getValue: function () {
                return c.inside.lead;
              },
              setValue: function (v) {
                c.inside.lead = v;
              },
            })
          );
          body.appendChild(topGrid);

          body.appendChild(makeSubhead('Metadata Rows'));
          var metaGrid = document.createElement('div');
          metaGrid.className = 'cms-items-grid';
          (c.inside.metaRows || []).forEach(function (row, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Spec Row #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', row.visible !== false, function (v) {
                row.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Label',
                maxLength: 50,
                getValue: function () {
                  return row.label;
                },
                setValue: function (v) {
                  row.label = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Value',
                maxLength: 80,
                getValue: function () {
                  return row.value;
                },
                setValue: function (v) {
                  row.value = v;
                },
              })
            );
            metaGrid.appendChild(card);
          });
          body.appendChild(metaGrid);

          body.appendChild(makeSubhead('Content Pillars'));
          var pillarGrid = document.createElement('div');
          pillarGrid.className = 'cms-items-grid';
          (c.inside.pillars || []).forEach(function (pillar, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Pillar #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', pillar.visible !== false, function (v) {
                pillar.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Count (e.g. 3,786)',
                maxLength: 24,
                getValue: function () {
                  return pillar.count;
                },
                setValue: function (v) {
                  pillar.count = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Tag (e.g. Parts 1 - 3)',
                maxLength: 40,
                getValue: function () {
                  return pillar.tag;
                },
                setValue: function (v) {
                  pillar.tag = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Title',
                maxLength: 90,
                getValue: function () {
                  return pillar.title;
                },
                setValue: function (v) {
                  pillar.title = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Description',
                maxLength: 260,
                multiline: true,
                getValue: function () {
                  return pillar.description;
                },
                setValue: function (v) {
                  pillar.description = v;
                },
              })
            );
            pillarGrid.appendChild(card);
          });
          body.appendChild(pillarGrid);
        },
      })
    );

    // 6. Eight-Part Contents
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'contents',
        title: '6. Eight-Part Book Contents',
        desc: 'Edit or hide any of the 8 chapter/part breakdown cards',
        defaultOpen: isOpen('contents', false),
        getVisible: function () {
          return c.contents.visible !== false;
        },
        setVisible: function (v) {
          c.contents.visible = v;
        },
        renderBody: function (body) {
          body.appendChild(
            makeCmsField({
              label: 'Section Heading',
              maxLength: 140,
              getValue: function () {
                return c.contents.title;
              },
              setValue: function (v) {
                c.contents.title = v;
              },
            })
          );
          var partsGrid = document.createElement('div');
          partsGrid.className = 'cms-items-grid';
          (c.contents.parts || []).forEach(function (part, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Book Part #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', part.visible !== false, function (v) {
                part.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Part Tag',
                maxLength: 32,
                getValue: function () {
                  return part.tag;
                },
                setValue: function (v) {
                  part.tag = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Title',
                maxLength: 90,
                getValue: function () {
                  return part.title;
                },
                setValue: function (v) {
                  part.title = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Description',
                maxLength: 220,
                multiline: true,
                getValue: function () {
                  return part.description;
                },
                setValue: function (v) {
                  part.description = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Footer Page Range',
                maxLength: 80,
                getValue: function () {
                  return part.footer;
                },
                setValue: function (v) {
                  part.footer = v;
                },
              })
            );
            partsGrid.appendChild(card);
          });
          body.appendChild(partsGrid);
        },
      })
    );

    // 7. Preview Gallery
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'preview',
        title: '7. E-book Preview Gallery',
        desc: 'Preview section text, buttons, and 4 gallery cards & thumbnails',
        defaultOpen: isOpen('preview', false),
        getVisible: function () {
          return c.preview.visible !== false;
        },
        setVisible: function (v) {
          c.preview.visible = v;
        },
        renderBody: function (body) {
          var topGrid = document.createElement('div');
          topGrid.className = 'cms-field-grid';
          topGrid.appendChild(
            makeCmsField({
              label: 'Section Heading',
              maxLength: 140,
              getValue: function () {
                return c.preview.title;
              },
              setValue: function (v) {
                c.preview.title = v;
              },
            })
          );
          topGrid.appendChild(
            makeCmsField({
              label: 'Reader Modal Button Text',
              maxLength: 50,
              getValue: function () {
                return c.preview.readerBtnLabel;
              },
              setValue: function (v) {
                c.preview.readerBtnLabel = v;
              },
            })
          );
          topGrid.appendChild(
            makeCmsField({
              label: 'Sample PDF Button Text',
              maxLength: 50,
              getValue: function () {
                return c.preview.sampleBtnLabel;
              },
              setValue: function (v) {
                c.preview.sampleBtnLabel = v;
              },
            })
          );
          topGrid.appendChild(
            makeCmsField({
              label: 'Lead Description',
              maxLength: 240,
              multiline: true,
              fullWidth: true,
              getValue: function () {
                return c.preview.lead;
              },
              setValue: function (v) {
                c.preview.lead = v;
              },
            })
          );
          body.appendChild(topGrid);

          body.appendChild(makeSubhead('Preview Cards'));
          var galGrid = document.createElement('div');
          galGrid.className = 'cms-items-grid';
          (c.preview.items || []).forEach(function (item, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Gallery Card #' + (idx + 1)));
            var ctrls = document.createElement('div');
            ctrls.className = 'cms-item-controls';
            ctrls.appendChild(
              makeCmsSwitch('Card', item.visible !== false, function (v) {
                item.visible = v;
              })
            );
            ctrls.appendChild(
              makeCmsSwitch('Image', item.showImage !== false, function (v) {
                item.showImage = v;
                renderCmsMediaGrid();
              })
            );
            head.appendChild(ctrls);
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Page Tag',
                maxLength: 32,
                getValue: function () {
                  return item.pageTag;
                },
                setValue: function (v) {
                  item.pageTag = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Card Title',
                maxLength: 90,
                getValue: function () {
                  return item.title;
                },
                setValue: function (v) {
                  item.title = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Description',
                maxLength: 220,
                multiline: true,
                getValue: function () {
                  return item.description;
                },
                setValue: function (v) {
                  item.description = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Image Alt Text',
                maxLength: 140,
                getValue: function () {
                  return item.alt;
                },
                setValue: function (v) {
                  item.alt = v;
                },
              })
            );
            galGrid.appendChild(card);
          });
          body.appendChild(galGrid);
        },
      })
    );

    // 8. Audience
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'audience',
        title: '8. Who Should Read This Book',
        desc: 'Section heading and 4 target reader cards',
        defaultOpen: isOpen('audience', false),
        getVisible: function () {
          return c.audience.visible !== false;
        },
        setVisible: function (v) {
          c.audience.visible = v;
        },
        renderBody: function (body) {
          body.appendChild(
            makeCmsField({
              label: 'Section Heading',
              maxLength: 140,
              getValue: function () {
                return c.audience.title;
              },
              setValue: function (v) {
                c.audience.title = v;
              },
            })
          );
          var grid = document.createElement('div');
          grid.className = 'cms-items-grid';
          (c.audience.items || []).forEach(function (item, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Reader Card #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', item.visible !== false, function (v) {
                item.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Title',
                maxLength: 90,
                getValue: function () {
                  return item.title;
                },
                setValue: function (v) {
                  item.title = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Description',
                maxLength: 200,
                multiline: true,
                getValue: function () {
                  return item.description;
                },
                setValue: function (v) {
                  item.description = v;
                },
              })
            );
            grid.appendChild(card);
          });
          body.appendChild(grid);
        },
      })
    );

    // 9. How to Use
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'howToUse',
        title: '9. How to Use This Book',
        desc: 'Section heading and 4 step cards',
        defaultOpen: isOpen('howToUse', false),
        getVisible: function () {
          return c.howToUse.visible !== false;
        },
        setVisible: function (v) {
          c.howToUse.visible = v;
        },
        renderBody: function (body) {
          body.appendChild(
            makeCmsField({
              label: 'Section Heading',
              maxLength: 140,
              getValue: function () {
                return c.howToUse.title;
              },
              setValue: function (v) {
                c.howToUse.title = v;
              },
            })
          );
          var grid = document.createElement('div');
          grid.className = 'cms-items-grid';
          (c.howToUse.items || []).forEach(function (item, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Step #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', item.visible !== false, function (v) {
                item.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Step Number',
                maxLength: 8,
                getValue: function () {
                  return item.stepNumber;
                },
                setValue: function (v) {
                  item.stepNumber = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Title',
                maxLength: 90,
                getValue: function () {
                  return item.title;
                },
                setValue: function (v) {
                  item.title = v;
                },
              })
            );
            card.appendChild(
              makeCmsField({
                label: 'Description',
                maxLength: 200,
                multiline: true,
                getValue: function () {
                  return item.description;
                },
                setValue: function (v) {
                  item.description = v;
                },
              })
            );
            grid.appendChild(card);
          });
          body.appendChild(grid);
        },
      })
    );

    // 10. Author
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'author',
        title: '10. About the Author Section',
        desc: 'Author name, monogram/photo, Why I Created This Book, Goal, Message, Book Details, Quote',
        defaultOpen: isOpen('author', false),
        getVisible: function () {
          return c.author.visible !== false;
        },
        setVisible: function (v) {
          c.author.visible = v;
        },
        renderBody: function (body) {
          var togglesRow = document.createElement('div');
          togglesRow.className = 'admin-inline-actions';
          togglesRow.appendChild(
            makeCmsSwitch('Show Uploaded Photo', Boolean(c.author.showAvatarImage), function (v) {
              c.author.showAvatarImage = v;
              renderCmsMediaGrid();
            })
          );
          togglesRow.appendChild(
            makeCmsSwitch('Show Why I Created Book', c.author.showStory !== false, function (v) {
              c.author.showStory = v;
            })
          );
          togglesRow.appendChild(
            makeCmsSwitch('Show Goal & Message', c.author.showPillars !== false, function (v) {
              c.author.showPillars = v;
            })
          );
          togglesRow.appendChild(
            makeCmsSwitch('Show Book Details & Support', c.author.showDetails !== false, function (v) {
              c.author.showDetails = v;
            })
          );
          togglesRow.appendChild(
            makeCmsSwitch('Show Closing Quote', c.author.showQuote !== false, function (v) {
              c.author.showQuote = v;
            })
          );
          body.appendChild(togglesRow);

          var grid = document.createElement('div');
          grid.className = 'cms-field-grid';
          var authorFields = [
            ['monogram', 'Monogram Initials (e.g. GS)', 6, false],
            ['kicker', 'Section Kicker', 50, false],
            ['name', 'Author Name', 80, false],
            ['role', 'Author Role / Tagline', 120, false],
            ['bio', 'Author Bio Paragraph', 500, true],
            ['storyTitle', 'Story Block Title', 80, false],
            ['storyPara1', 'Story Paragraph 1', 500, true],
            ['storyPara2', 'Story Paragraph 2 (blank to hide)', 500, true],
            ['goalTitle', 'My Goal Heading', 60, false],
            ['goalText', 'My Goal Text', 350, true],
            ['messageTitle', 'Message Heading', 60, false],
            ['messageText', 'Message Text', 350, true],
            ['detailsTitle', 'Book Details Heading', 60, false],
            ['detailEdition', 'Edition Detail', 80, false],
            ['detailCoverage', 'Coverage Detail', 80, false],
            ['detailLanguage', 'Language Detail', 80, false],
            ['supportTitle', 'Contact & Support Heading', 60, false],
            ['supportLead', 'Support Lead Line', 160, false],
            ['quoteText', 'Closing Quote Text', 240, true],
          ];
          authorFields.forEach(function (spec) {
            var key = spec[0];
            grid.appendChild(
              makeCmsField({
                label: spec[1],
                maxLength: spec[2],
                multiline: spec[3],
                fullWidth: spec[3],
                getValue: function () {
                  return c.author[key];
                },
                setValue: function (v) {
                  c.author[key] = v;
                },
              })
            );
          });
          body.appendChild(grid);
        },
      })
    );

    // 11. Pricing
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'pricing',
        title: '11. Pricing Card & Feature Bullets',
        desc: 'Section heading, edition labels, CTA text, trust line, and 6 feature bullets (₹199 price is fixed)',
        defaultOpen: isOpen('pricing', false),
        getVisible: function () {
          return c.pricing.visible !== false;
        },
        setVisible: function (v) {
          c.pricing.visible = v;
        },
        renderBody: function (body) {
          var grid = document.createElement('div');
          grid.className = 'cms-field-grid';
          var pFields = [
            ['title', 'Section Heading', 140],
            ['editionLabel', 'Edition Label', 80],
            ['cardTitle', 'Pricing Card Title', 120],
            ['cardMeta', 'Pricing Card Meta Line', 140],
            ['termLabel', 'Payment Term Label', 60],
            ['ctaLabel', 'Pricing CTA Button Label', 60],
            ['trustText', 'Trust Note Below Button (blank to hide)', 160],
          ];
          pFields.forEach(function (spec) {
            var key = spec[0];
            grid.appendChild(
              makeCmsField({
                label: spec[1],
                maxLength: spec[2],
                getValue: function () {
                  return c.pricing[key];
                },
                setValue: function (v) {
                  c.pricing[key] = v;
                },
              })
            );
          });
          body.appendChild(grid);

          body.appendChild(makeSubhead('Pricing Feature Checklist'));
          var fGrid = document.createElement('div');
          fGrid.className = 'cms-items-grid';
          (c.pricing.features || []).forEach(function (feat, idx) {
            var card = document.createElement('div');
            card.className = 'cms-item-card';
            var head = document.createElement('div');
            head.className = 'cms-item-header';
            head.appendChild(createTextEl('strong', '', 'Feature #' + (idx + 1)));
            head.appendChild(
              makeCmsSwitch('Show', feat.visible !== false, function (v) {
                feat.visible = v;
              })
            );
            card.appendChild(head);
            card.appendChild(
              makeCmsField({
                label: 'Feature Text',
                maxLength: 140,
                getValue: function () {
                  return feat.text;
                },
                setValue: function (v) {
                  feat.text = v;
                },
              })
            );
            fGrid.appendChild(card);
          });
          body.appendChild(fGrid);
        },
      })
    );

    // 12. FAQ
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'faq',
        title: '12. Frequently Asked Questions (FAQ)',
        desc: 'Edit, hide, add (up to 12), or delete FAQ questions and answers',
        defaultOpen: isOpen('faq', false),
        getVisible: function () {
          return c.faq.visible !== false;
        },
        setVisible: function (v) {
          c.faq.visible = v;
        },
        renderBody: function (body) {
          body.appendChild(
            makeCmsField({
              label: 'FAQ Section Heading',
              maxLength: 140,
              getValue: function () {
                return c.faq.title;
              },
              setValue: function (v) {
                c.faq.title = v;
              },
            })
          );

          var addBtn = createTextEl('button', 'btn btn-secondary btn-xs', '+ Add FAQ Question');
          addBtn.type = 'button';
          addBtn.addEventListener('click', function () {
            if (!Array.isArray(c.faq.items)) c.faq.items = [];
            if (c.faq.items.length >= 12) {
              showMessage(globalError, 'Maximum 12 FAQ items allowed.');
              return;
            }
            c.faq.items.push({
              question: (c.faq.items.length + 1) + '. New Question',
              answer: 'Enter your clear answer here.',
              visible: true,
            });
            renderFaqItemsGrid();
          });
          body.appendChild(makeSubhead('Questions & Answers', addBtn));

          var faqGrid = document.createElement('div');
          faqGrid.className = 'cms-items-grid';
          body.appendChild(faqGrid);

          function renderFaqItemsGrid() {
            faqGrid.textContent = '';
            (c.faq.items || []).forEach(function (item, idx) {
              var card = document.createElement('div');
              card.className = 'cms-item-card';
              var head = document.createElement('div');
              head.className = 'cms-item-header';
              head.appendChild(createTextEl('strong', '', 'FAQ #' + (idx + 1)));

              var ctrls = document.createElement('div');
              ctrls.className = 'cms-item-controls';
              ctrls.appendChild(
                makeCmsSwitch('Show', item.visible !== false, function (v) {
                  item.visible = v;
                })
              );
              var removeBtn = createTextEl('button', 'btn btn-danger-soft btn-xs', 'Remove');
              removeBtn.type = 'button';
              removeBtn.addEventListener('click', function () {
                c.faq.items.splice(idx, 1);
                renderFaqItemsGrid();
              });
              ctrls.appendChild(removeBtn);
              head.appendChild(ctrls);

              card.appendChild(head);
              card.appendChild(
                makeCmsField({
                  label: 'Question',
                  maxLength: 220,
                  getValue: function () {
                    return item.question;
                  },
                  setValue: function (v) {
                    item.question = v;
                  },
                })
              );
              card.appendChild(
                makeCmsField({
                  label: 'Answer',
                  maxLength: 900,
                  multiline: true,
                  getValue: function () {
                    return item.answer;
                  },
                  setValue: function (v) {
                    item.answer = v;
                  },
                })
              );
              faqGrid.appendChild(card);
            });
          }
          renderFaqItemsGrid();
        },
      })
    );

    // 13. Final CTA
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'finalCta',
        title: '13. Final Call-To-Action Banner',
        desc: 'Bottom conversion banner above the footer',
        defaultOpen: isOpen('finalCta', false),
        getVisible: function () {
          return c.finalCta.visible !== false;
        },
        setVisible: function (v) {
          c.finalCta.visible = v;
        },
        renderBody: function (body) {
          var grid = document.createElement('div');
          grid.className = 'cms-field-grid';
          grid.appendChild(
            makeCmsField({
              label: 'Banner Heading',
              maxLength: 180,
              multiline: true,
              fullWidth: true,
              getValue: function () {
                return c.finalCta.heading;
              },
              setValue: function (v) {
                c.finalCta.heading = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Primary Buy Button Label',
              maxLength: 50,
              getValue: function () {
                return c.finalCta.primaryBtnLabel;
              },
              setValue: function (v) {
                c.finalCta.primaryBtnLabel = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Secondary Sample Button Label',
              maxLength: 50,
              getValue: function () {
                return c.finalCta.secondaryBtnLabel;
              },
              setValue: function (v) {
                c.finalCta.secondaryBtnLabel = v;
              },
            })
          );
          body.appendChild(grid);
        },
      })
    );

    // 14. Footer
    cmsSectionsContainer.appendChild(
      makeCmsSectionCard({
        key: 'footer',
        title: '14. Footer & Legal Bar',
        desc: 'Footer column headings, WhatsApp support link visibility, copyright, and payment note',
        defaultOpen: isOpen('footer', false),
        getVisible: function () {
          return c.footer.visible !== false;
        },
        setVisible: function (v) {
          c.footer.visible = v;
        },
        renderBody: function (body) {
          body.appendChild(
            makeCmsSwitch('Show WhatsApp Support Link in Footer', c.footer.showWhatsappLink !== false, function (v) {
              c.footer.showWhatsappLink = v;
            })
          );
          var grid = document.createElement('div');
          grid.className = 'cms-field-grid';
          grid.appendChild(
            makeCmsField({
              label: 'Sections Column Title',
              maxLength: 60,
              getValue: function () {
                return c.footer.sectionsTitle;
              },
              setValue: function (v) {
                c.footer.sectionsTitle = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Support Column Title',
              maxLength: 60,
              getValue: function () {
                return c.footer.supportTitle;
              },
              setValue: function (v) {
                c.footer.supportTitle = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'WhatsApp Link Label',
              maxLength: 50,
              getValue: function () {
                return c.footer.whatsappLinkLabel;
              },
              setValue: function (v) {
                c.footer.whatsappLinkLabel = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Copyright Text',
              maxLength: 140,
              getValue: function () {
                return c.footer.copyrightText;
              },
              setValue: function (v) {
                c.footer.copyrightText = v;
              },
            })
          );
          grid.appendChild(
            makeCmsField({
              label: 'Payment Note (blank to hide)',
              maxLength: 140,
              fullWidth: true,
              getValue: function () {
                return c.footer.paymentNote;
              },
              setValue: function (v) {
                c.footer.paymentNote = v;
              },
            })
          );
          body.appendChild(grid);
        },
      })
    );
  }

  function renderCmsEditor() {
    if (cmsStatusBadge) {
      cmsStatusBadge.textContent = hasCustomCmsContent ? 'Custom CMS Active' : 'Default Content';
    }
    renderCmsMediaGrid();
    renderCmsSectionsEditor();
  }

  function saveAllSiteContent() {
    if (!currentSiteContent) return;
    clearMessage(globalError);
    clearMessage(globalSuccess);
    var btns = [cmsSaveTopBtn, cmsSaveBottomBtn];
    btns.forEach(function (btn) {
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Saving Content...';
      }
    });

    apiFetch('/api/admin/site-content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(currentSiteContent),
    })
      .then(function (data) {
        if (data && data.content) currentSiteContent = data.content;
        if (data && data.mediaSlots) currentMediaSlots = data.mediaSlots;
        hasCustomCmsContent = true;
        showMessage(globalSuccess, 'All website text, visibility, and content settings saved live.');
        loadSettingsData();
      })
      .catch(function (err) {
        showMessage(globalError, err.message || 'Unable to save website content.');
      })
      .finally(function () {
        btns.forEach(function (btn) {
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Save All Content & Changes';
          }
        });
      });
  }

  function initCmsEditor() {
    if (cmsSaveTopBtn) cmsSaveTopBtn.addEventListener('click', saveAllSiteContent);
    if (cmsSaveBottomBtn) cmsSaveBottomBtn.addEventListener('click', saveAllSiteContent);

    if (cmsExpandAllBtn && cmsSectionsContainer) {
      cmsExpandAllBtn.addEventListener('click', function () {
        var nodes = cmsSectionsContainer.querySelectorAll('details.cms-section-card');
        for (var i = 0; i < nodes.length; i++) nodes[i].open = true;
      });
    }

    if (cmsCollapseAllBtn && cmsSectionsContainer) {
      cmsCollapseAllBtn.addEventListener('click', function () {
        var nodes = cmsSectionsContainer.querySelectorAll('details.cms-section-card');
        for (var i = 0; i < nodes.length; i++) nodes[i].open = false;
      });
    }

    if (cmsResetAllBtn) {
      cmsResetAllBtn.addEventListener('click', function () {
        requireTwoClickConfirm(cmsResetAllBtn, 'Reset All Content Defaults', 'Confirm Full Reset?', function () {
          clearMessage(globalError);
          clearMessage(globalSuccess);
          cmsResetAllBtn.disabled = true;
          cmsResetAllBtn.textContent = 'Resetting...';
          apiFetch('/api/admin/site-content', { method: 'DELETE' })
            .then(function (data) {
              if (data && data.content) currentSiteContent = data.content;
              if (data && data.mediaSlots) currentMediaSlots = data.mediaSlots;
              hasCustomCmsContent = false;
              showMessage(globalSuccess, 'All website text and section visibility restored to defaults.');
              loadSettingsData();
            })
            .catch(function (err) {
              showMessage(globalError, err.message || 'Unable to reset website content.');
            })
            .finally(function () {
              cmsResetAllBtn.disabled = false;
              cmsResetAllBtn.textContent = 'Reset All Content Defaults';
            });
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initPasswordToggles();
    initTabs();
    initFiltersAndExports();
    initAuthForms();
    initStoreControlsForm();
    initCmsEditor();
    initSettingsForms();
    initAccountSecurityForm();
    checkSession();
  });
})();
