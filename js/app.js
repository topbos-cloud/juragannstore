(function () {
  var CONFIG = window.JURAGAN_CONFIG;
  var PACKAGES = window.JURAGAN_PACKAGES;
  var QRIS = CONFIG.qris;
  var QRIS_BY_GAME = CONFIG.qrisByGame || {};
  var WA_CONFIG = CONFIG.wa;
  var WA_RESMI = CONFIG.waResmi || WA_CONFIG;
  var WA_ADMINS = CONFIG.waAdmins || {};
  var STORAGE_KEY = CONFIG.storageKey;
  var GAMES_META = CONFIG.gamesMeta;
  var PAYMENT_METHODS = CONFIG.paymentMethods;
  var PAYMENT_BANKS = CONFIG.paymentBanks || [];
  var PAYMENT_ACCOUNTS = CONFIG.paymentAccounts || {};
  var PAYMENT_ACCOUNTS_BY_GAME = CONFIG.paymentAccountsByGame || {};

  function getQrisConfig(gameKeyOrName) {
    var k = resolveGameKey(gameKeyOrName);
    if (k && QRIS_BY_GAME[k]) {
      return QRIS_BY_GAME[k];
    }
    return QRIS;
  }

  function resolvePaymentAccount(methodStr, gameKeyOrName) {
    var s = String(methodStr || "").trim();
    var upper = s.toUpperCase();
    if (upper === "QRIS" || upper.indexOf("QRIS") !== -1) return null;
    var k = resolveGameKey(gameKeyOrName);
    var gameAccounts = (k && PAYMENT_ACCOUNTS_BY_GAME[k]) ? PAYMENT_ACCOUNTS_BY_GAME[k] : null;
    var lookup = function (map) {
      if (!map) return null;
      if (map[s]) return map[s];
      var keys = Object.keys(map);
      for (var i = 0; i < keys.length; i++) {
        if (upper.indexOf(keys[i].toUpperCase()) !== -1) {
          return map[keys[i]];
        }
      }
      return null;
    };
    return lookup(gameAccounts) || lookup(PAYMENT_ACCOUNTS);
  }

  function parseAmountDigits(priceStr) {
    return String(priceStr || "").replace(/\D/g, "");
  }

  var appRoot = document.getElementById("tbAppRoot");
  var timerInterval = null;
  var bannerInterval = null;
  var activeInvoice = "";
  var activeBongkarInvoice = "";
  var lastLookup = { player_id: "", phone: "" };

  function notifyTelegram(eventType, tx) {
    if (window.JURAGAN_TELEGRAM && typeof window.JURAGAN_TELEGRAM.notify === "function") {
      window.JURAGAN_TELEGRAM.notify(eventType, tx);
    }
  }

  function resolveGameKey(gameKeyOrName) {
    var s = String(gameKeyOrName || "").toLowerCase();
    if (s.indexOf("higgs") !== -1 || s.indexOf("domino") !== -1 || s === "hd") return "higgs-domino";
    if (s.indexOf("royal") !== -1 || s.indexOf("dream") !== -1 || s === "rd") return "royal-dream";
    return "";
  }

  function getAdminConfig(gameKeyOrName) {
    var k = resolveGameKey(gameKeyOrName);
    if (k && WA_ADMINS[k]) {
      return WA_ADMINS[k];
    }
    return {
      label: "Admin Juragan Store",
      shortLabel: "Chat WA",
      number: WA_CONFIG.number,
      display: WA_CONFIG.display,
      csText: WA_CONFIG.csText,
      bongkarText: WA_CONFIG.bongkarText
    };
  }

  function getWaUrl(text, gameKeyOrName) {
    var admin = getAdminConfig(gameKeyOrName);
    return "https://wa.me/" + admin.number + "?text=" + encodeURIComponent(text || admin.csText);
  }

  function getWaResmiUrl(text) {
    return "https://wa.me/" + WA_RESMI.number + "?text=" + encodeURIComponent(text || WA_RESMI.csText);
  }

  function updateFloatingWa() {
    var floatBtn = document.getElementById("tbWaFloatBtn");
    if (!floatBtn) return;
    var labelEl = floatBtn.querySelector(".tb-wa-float-label");
    floatBtn.href = "https://wa.me/" + WA_CONFIG.number + "?text=" + encodeURIComponent(WA_CONFIG.csText);
    floatBtn.setAttribute("aria-label", "Chat WhatsApp Juragan Store (" + WA_CONFIG.display + ")");
    if (labelEl) labelEl.textContent = "Chat WhatsApp";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function chipBadgeSvg(code, isHiggs, size) {
    var s = size || 40;
    var accent = isHiggs ? "#10B981" : "#F59E0B";
    var accent2 = isHiggs ? "#34D399" : "#FDE68A";
    var shortTxt = String(code || CONFIG.brand.shortName).replace(/KARTU|Koin|Emas|-/gi, "").trim().slice(0, 5);
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex:0 0 ' + s + 'px;border-radius:12px;">' +
        '<rect width="48" height="48" rx="12" fill="#0B1120"/>' +
        '<rect x="1.5" y="1.5" width="45" height="45" rx="10.5" stroke="' + accent + '" stroke-opacity="0.45" stroke-width="1.5"/>' +
        '<circle cx="24" cy="24" r="15" fill="' + accent + '" fill-opacity="0.16" stroke="' + accent2 + '" stroke-width="1.5"/>' +
        '<text x="24" y="27.5" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="10.5" fill="' + accent2 + '">' + escapeHtml(shortTxt) + '</text>' +
      '</svg>'
    );
  }

  function gameIconHtml(gameKey, size) {
    var s = size || 52;
    var g = GAMES_META[gameKey] || GAMES_META["royal-dream"];
    if (g && g.icon) {
      return '<img src="' + escapeHtml(g.icon) + '" alt="' + escapeHtml(g.name) + '" class="tb-game-icon-img" width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px;flex:0 0 ' + s + 'px;" loading="eager" decoding="async">';
    }
    return chipBadgeSvg(gameKey === "higgs-domino" ? "HD" : "RD", gameKey === "higgs-domino", s);
  }

  function pkgIconHtml(pkg, isHiggs, size) {
    var s = size || 44;
    if (pkg && pkg.image) {
      return '<img src="' + escapeHtml(pkg.image) + '" alt="' + escapeHtml(pkg.label || pkg.code) + '" class="tb-pkg-img" width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px;flex:0 0 ' + s + 'px;" loading="lazy" decoding="async">';
    }
    return chipBadgeSvg(pkg.code, isHiggs, s);
  }

  function getBongkarTarget(gameKeyOrName) {
    var k = resolveGameKey(gameKeyOrName) || "royal-dream";
    var g = GAMES_META[k] || GAMES_META["royal-dream"];
    if (g && g.bongkarTarget && g.bongkarTarget.id) {
      return g.bongkarTarget;
    }
    return k === "higgs-domino"
      ? { id: "1072376929", name: "juragan 1" }
      : { id: "35665980", name: "juragan" };
  }

  function bongkarChipImgHtml(gameKey, amtB) {
    var k = resolveGameKey(gameKey) || "royal-dream";
    var folder = k === "higgs-domino" ? "pkg-higgs" : "pkg-royal";
    var src = "assets/images/" + folder + "/" + amtB + "B.webp";
    return '<img src="' + escapeHtml(src) + '" alt="' + amtB + 'B" class="tb-chip-thumb" loading="lazy" decoding="async">';
  }

  function copyTextToClipboard(text, label) {
    var val = String(text || "");
    if (!val) return;
    var okMsg = (label || "ID") + " berhasil disalin: " + val;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(val).then(function () {
        showToast(okMsg);
      }).catch(function () {
        fallbackCopy(val, okMsg);
      });
    } else {
      fallbackCopy(val, okMsg);
    }
  }

  function fallbackCopy(val, okMsg) {
    try {
      var ta = document.createElement("textarea");
      ta.value = val;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(okMsg);
    } catch (e) {
      showToast("Salin manual: " + val);
    }
  }

  function buildBongkarTargetBox(gameKeyOrName) {
    var k = resolveGameKey(gameKeyOrName) || "royal-dream";
    var g = GAMES_META[k] || GAMES_META["royal-dream"];
    var target = getBongkarTarget(k);
    var isRd = k === "royal-dream";
    return (
      '<div class="tb-bongkar-target-box' + (isRd ? " tb-bongkar-target-box--rd" : "") + '">' +
        '<div class="tb-bongkar-target-left">' +
          gameIconHtml(k, 48) +
          '<div>' +
            '<div class="tb-bongkar-target-label"><i class="bi bi-send-check-fill"></i> ID Pengiriman Chip ' + escapeHtml(g.name) + '</div>' +
            '<div class="tb-bongkar-target-id">' + escapeHtml(target.id) + '</div>' +
            '<div class="tb-bongkar-target-name">Atas Nama: <b>' + escapeHtml(target.name) + '</b></div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="tb-copy-btn" data-copy-target-id="' + escapeHtml(target.id) + '" data-copy-target-name="' + escapeHtml(g.name) + '">' +
          '<i class="bi bi-clipboard-check"></i> Salin ID' +
        '</button>' +
      '</div>'
    );
  }

  function showToast(msg) {
    var el = document.getElementById("tbToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(window.__tbToastTimer);
    window.__tbToastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 3200);
  }

  function formatIdr(num) {
    return "Rp " + Number(num || 0).toLocaleString("id-ID");
  }

  function getTransactions() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveTransaction(tx) {
    var list = getTransactions();
    list.unshift(tx);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
    } catch (e) {}
    updateTxBadge();
    if (window.JURAGAN_SUPABASE) {
      window.JURAGAN_SUPABASE.saveTransaction(tx);
    }
    return tx;
  }

  function getTransactionByInvoice(inv) {
    var list = getTransactions();
    for (var i = 0; i < list.length; i++) {
      if (list[i].invoice === inv) return list[i];
    }
    return list[0] || null;
  }

  function updateTransactionLocal(inv, patch) {
    var list = getTransactions();
    var updated = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].invoice === inv) {
        Object.keys(patch).forEach(function (k) {
          list[i][k] = patch[k];
        });
        updated = list[i];
      }
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
    updateTxBadge();
    return updated;
  }

  function updateTransaction(inv, patch) {
    var updated = updateTransactionLocal(inv, patch);
    if (window.JURAGAN_SUPABASE) {
      window.JURAGAN_SUPABASE.updateTransaction(inv, patch);
    }
    return updated;
  }

  function updateTxBadge() {
    var badge = document.getElementById("tbNavTxCount");
    if (!badge) return;
    var list = getTransactions();
    if (list.length > 0) {
      badge.textContent = list.length;
      badge.style.display = "inline-flex";
    } else {
      badge.style.display = "none";
    }
  }

  function buildStaticQrisCard(gameKeyOrName) {
    var activeQris = getQrisConfig(gameKeyOrName);
    return (
      '<div class="tb-qris-static-wrap">' +
        '<img src="' + escapeHtml(activeQris.image) + '" alt="QRIS Resmi ' + escapeHtml(activeQris.merchantName) + '" class="tb-qris-static-img">' +
      '</div>' +
      '<div style="font-size:12px;color:var(--tb-muted);margin-top:10px;">' +
        escapeHtml(activeQris.merchantName) + ' &bull; NMID: <b>' + escapeHtml(activeQris.nmid) + '</b>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px;">' +
        '<a href="' + escapeHtml(activeQris.image) + '" download="' + escapeHtml(activeQris.downloadName) + '" class="tb-btn tb-btn-secondary" style="padding:9px 16px;font-size:12px;">' +
          '<i class="bi bi-download"></i> Unduh Gambar QRIS' +
        '</a>' +
      '</div>'
    );
  }

  function normalizeRoute(hash) {
    var clean = String(hash || "").replace(/^#\/?/, "").toLowerCase();
    if (clean === "royal-dream" || clean === "higgs-domino" || clean === "bongkar" || clean === "transaksi" || clean === "pembayaran") {
      return clean;
    }
    return "home";
  }

  function updateNav(route) {
    var navRoute = (route === "royal-dream" || route === "higgs-domino") ? "royal-dream" : (route === "pembayaran" ? "transaksi" : route);
    document.querySelectorAll("[data-route]").forEach(function (el) {
      el.classList.toggle("is-active", el.getAttribute("data-route") === navRoute);
    });
    updateFloatingWa(route);
  }

  /* ===================== VIEW: HOME ===================== */
  function renderHome() {
    var rd = GAMES_META["royal-dream"];
    var hd = GAMES_META["higgs-domino"];
    var rdAdmin = getAdminConfig("royal-dream");
    var hdAdmin = getAdminConfig("higgs-domino");
    var banners = Array.isArray(CONFIG.banners) ? CONFIG.banners : [];

    var waResmiCsUrl = getWaResmiUrl(WA_RESMI.csText);
    var waResmiBkrUrl = getWaResmiUrl(WA_RESMI.bongkarText);

    var slidesHtml = banners.map(function (b, i) {
      var hasImg = Boolean(b.image);
      var themeClass = "tb-banner-slide--" + (b.theme || "gold");
      var bgLayer = hasImg
        ? '<img src="' + escapeHtml(b.image) + '" alt="' + escapeHtml(b.title) + '" class="tb-banner-bg" loading="' + (i === 0 ? "eager" : "lazy") + '" draggable="false">' +
          '<div class="tb-banner-overlay"></div>'
        : "";

      if (b.id === "official") {
        return (
          '<div class="tb-banner-slide ' + themeClass + (hasImg ? " has-bg" : "") + '">' +
            bgLayer +
            '<div class="tb-banner-content">' +
              '<span class="tb-banner-eyebrow"><i class="bi bi-stars"></i> ' + escapeHtml(b.eyebrow) + '</span>' +
              '<h1 class="tb-banner-title">' + escapeHtml(b.title) + '</h1>' +
              '<p class="tb-banner-desc">' + escapeHtml(b.desc) + '</p>' +
              '<div class="tb-hero-actions" style="margin-bottom:0;">' +
                '<a href="' + escapeHtml(b.primaryHref) + '" class="tb-btn tb-btn-primary" draggable="false"><i class="bi ' + escapeHtml(b.primaryIcon || "bi-gem") + '"></i> ' + escapeHtml(b.primaryLabel) + '</a>' +
                '<a href="' + escapeHtml(b.secondaryHref) + '" class="tb-btn tb-btn-secondary" draggable="false"><i class="bi ' + escapeHtml(b.secondaryIcon || "bi-lightning-charge-fill") + '" style="color:#FDE68A;"></i> ' + escapeHtml(b.secondaryLabel) + '</a>' +
              '</div>' +
            '</div>' +
            '<div class="tb-banner-visual tb-banner-visual--compact">' +
              '<span class="tb-status-dot">Layanan Online 24/7</span>' +
              '<div style="font-family:Space Grotesk,sans-serif;font-size:24px;font-weight:700;color:#FDE68A;">QRIS &amp; E-Wallet</div>' +
              '<div style="font-size:12px;color:#E2E8F0;">Notifikasi Pesanan Real-Time ke Admin</div>' +
            '</div>' +
          '</div>'
        );
      }

      if (b.id === "bongkar-chip") {
        return (
          '<div class="tb-banner-slide ' + themeClass + (hasImg ? " has-bg" : "") + '">' +
            bgLayer +
            '<div class="tb-banner-content">' +
              '<span class="tb-banner-eyebrow" style="background:rgba(16,185,129,0.16);border-color:rgba(16,185,129,0.4);color:#6EE7B7;"><i class="bi bi-lightning-charge-fill"></i> ' + escapeHtml(b.eyebrow) + '</span>' +
              '<h2 class="tb-banner-title">' + escapeHtml(b.title) + '</h2>' +
              '<p class="tb-banner-desc">' + escapeHtml(b.desc) + '</p>' +
              '<div class="tb-hero-actions" style="margin-bottom:0;">' +
                '<a href="' + escapeHtml(b.primaryHref) + '" class="tb-btn tb-btn-emerald" draggable="false"><i class="bi ' + escapeHtml(b.primaryIcon || "bi-cash-coin") + '"></i> ' + escapeHtml(b.primaryLabel) + '</a>' +
              '</div>' +
            '</div>' +
            '<div class="tb-banner-visual tb-banner-visual--compact">' +
              '<div style="font-size:12px;color:#A7F3D0;font-weight:700;">RATE BONGKAR HARI INI</div>' +
              '<div style="font-family:Space Grotesk,sans-serif;font-size:21px;font-weight:700;color:#FFFFFF;">RD: ' + formatIdr(rd.ratePerB) + ' / 1B</div>' +
              '<div style="font-family:Space Grotesk,sans-serif;font-size:21px;font-weight:700;color:#6EE7B7;">HD: ' + formatIdr(hd.ratePerB) + ' / 1B</div>' +
            '</div>' +
          '</div>'
        );
      }

      // Slide 3: Banner baru khusus Hubungi Admin Resmi (RD & HD)
      return (
        '<div class="tb-banner-slide ' + themeClass + '">' +
          '<div class="tb-banner-content">' +
            '<span class="tb-banner-eyebrow" style="background:rgba(56,189,248,0.16);border-color:rgba(56,189,248,0.4);color:#7DD3FC;"><i class="bi bi-whatsapp"></i> ' + escapeHtml(b.eyebrow) + '</span>' +
            '<h2 class="tb-banner-title">' + escapeHtml(b.title) + '</h2>' +
            '<p class="tb-banner-desc">' + escapeHtml(b.desc) + '</p>' +
            '<div class="tb-hero-actions" style="margin-bottom:0;">' +
              '<a href="' + getWaUrl(rdAdmin.csText, "royal-dream") + '" target="_blank" rel="noopener noreferrer" class="tb-btn tb-btn-primary" draggable="false"><i class="bi bi-whatsapp"></i> Admin Royal Dream</a>' +
              '<a href="' + getWaUrl(hdAdmin.csText, "higgs-domino") + '" target="_blank" rel="noopener noreferrer" class="tb-btn tb-btn-emerald" draggable="false"><i class="bi bi-whatsapp"></i> Admin Higgs Domino</a>' +
            '</div>' +
          '</div>' +
          '<div class="tb-banner-visual">' +
            '<i class="bi bi-whatsapp" style="font-size:36px;color:#25D366;"></i>' +
            '<div style="font-size:11px;color:#FDE68A;font-weight:700;">RD / Resmi: ' + escapeHtml(rdAdmin.display) + '</div>' +
            '<div style="font-size:11px;color:#6EE7B7;font-weight:700;">HD / Utama: ' + escapeHtml(hdAdmin.display) + '</div>' +
            '<div style="font-size:11px;color:#94A3B8;">Respon Cepat &bull; Resmi Juragan Store</div>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    var dotsHtml = banners.map(function (_, i) {
      return '<button type="button" class="tb-banner-dot' + (i === 0 ? " is-active" : "") + '" data-banner-dot="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
    }).join("");

    appRoot.innerHTML =
      '<section class="tb-banner-carousel" id="tbHomeBanner" aria-label="Banner Promo Juragan Store">' +
        '<div class="tb-banner-track" id="tbBannerTrack">' + slidesHtml + '</div>' +
        '<button type="button" class="tb-banner-nav tb-banner-nav--prev" id="tbBannerPrev" aria-label="Slide sebelumnya"><i class="bi bi-chevron-left"></i></button>' +
        '<button type="button" class="tb-banner-nav tb-banner-nav--next" id="tbBannerNext" aria-label="Slide berikutnya"><i class="bi bi-chevron-right"></i></button>' +
        '<div class="tb-banner-dots" id="tbBannerDots">' + dotsHtml + '</div>' +
      '</section>' +

      '<div class="tb-banner-hint"><i class="bi bi-arrows-move"></i> Geser banner ke kiri/kanan untuk melihat promo lainnya</div>' +

      '<div class="tb-section-head">' +
        '<div><h2 class="tb-section-title">Pilih Game Favorit</h2><p class="tb-section-sub">Harga transparan tanpa biaya admin apa pun</p></div>' +
        '<span class="tb-zero-admin-chip"><i class="bi bi-patch-check-fill"></i> Rp 0 Biaya Admin</span>' +
      '</div>' +
      '<div class="tb-games-grid">' +
        [rd, hd].map(function (g) {
          var count = g.key === "royal-dream" ? PACKAGES.royal_dream.length : PACKAGES.higgs_domino.length;
          var admin = getAdminConfig(g.key);
          return (
            '<a href="#' + g.key + '" class="tb-game-card-rich tb-game-card-rich--' + g.key + '">' +
              '<img src="' + escapeHtml(g.cover) + '" alt="" class="tb-game-card-bg" aria-hidden="true" loading="eager" decoding="async">' +
              '<div class="tb-game-card-shade"></div>' +
              (g.foreground ? '<img src="' + escapeHtml(g.foreground) + '" alt="" class="tb-game-card-fg" aria-hidden="true" loading="eager" decoding="async">' : "") +
              '<div class="tb-game-card-body">' +
                '<div class="tb-game-card-top">' +
                  '<img src="' + escapeHtml(g.icon) + '" alt="Ikon ' + escapeHtml(g.name) + '" class="tb-game-card-icon" loading="eager" decoding="async">' +
                  '<span class="tb-game-badge">RP 0 ADMIN &bull; ' + escapeHtml(g.sold) + '</span>' +
                '</div>' +
                '<h3 class="tb-game-name">' + escapeHtml(g.name) + '</h3>' +
                '<div class="tb-game-meta">' + count + ' paket mulai <b>' + escapeHtml(g.startPrice) + '</b> &bull; Bongkar ' + formatIdr(g.ratePerB) + '/1B</div>' +
                '<div class="tb-game-card-foot">' +
                  '<span class="tb-game-cta">Top Up Sekarang <i class="bi bi-arrow-right"></i></span>' +
                  '<span class="tb-game-admin-tag">' + escapeHtml(admin.shortLabel) + '</span>' +
                '</div>' +
              '</div>' +
            '</a>'
          );
        }).join("") +
      '</div>' +

      '<div class="tb-bongkar-banner">' +
        '<div>' +
          '<span class="tb-banner-eyebrow" style="background:rgba(16,185,129,0.16);border-color:rgba(16,185,129,0.4);color:#6EE7B7;margin-bottom:8px;"><i class="bi bi-lightning-charge-fill"></i> Rate Bongkar Terbaru</span>' +
          '<h3>Bongkar Chip Langsung &amp; Tanpa Admin</h3>' +
          '<p>Royal Dream <b>' + formatIdr(rd.ratePerB) + '/1B</b> &bull; Higgs Domino <b>' + formatIdr(hd.ratePerB) + '/1B</b>. Cair cepat ke DANA, OVO, GoPay, ShopeePay, atau rekening bank.</p>' +
        '</div>' +
        '<a href="#bongkar" class="tb-btn tb-btn-emerald" style="white-space:nowrap;"><i class="bi bi-lightning-charge-fill"></i> Mulai Bongkar Chip</a>' +
      '</div>' +

      '<div class="tb-section-head">' +
        '<div><h2 class="tb-section-title">Cara Transaksi di Juragan Store</h2><p class="tb-section-sub">Tiga langkah ringkas tanpa ribet</p></div>' +
      '</div>' +
      '<div class="tb-steps-grid">' +
        '<div class="tb-step-card"><div class="tb-step-num">1</div><h4>Masukkan ID Pengguna</h4><p>Ketik ID game tujuan Anda dengan benar dan masukkan nomor WhatsApp aktif untuk konfirmasi.</p></div>' +
        '<div class="tb-step-card"><div class="tb-step-num">2</div><h4>Pilih Paket &amp; Metode</h4><p>Pilih nominal chip tanpa biaya admin atau jumlah bongkar serta metode pembayaran / pencairan.</p></div>' +
        '<div class="tb-step-card"><div class="tb-step-num">3</div><h4>Bayar &amp; Konfirmasi Admin</h4><p>Scan QRIS resmi lalu konfirmasi ke Admin game terkait (Royal Dream atau Higgs Domino).</p></div>' +
      '</div>' +

      '<section class="tb-wa-section" aria-label="Kontak WhatsApp Juragan Store">' +
        '<div class="tb-section-head" style="margin-bottom:0;">' +
          '<div><h2 class="tb-section-title">Hubungi WhatsApp Resmi Juragan Store</h2><p class="tb-section-sub">Layanan bantuan &amp; konfirmasi cepat 24 jam</p></div>' +
        '</div>' +
        '<div class="tb-wa-grid">' +
          '<a href="' + waResmiCsUrl + '" target="_blank" rel="noopener noreferrer" class="tb-wa-card">' +
            '<div class="tb-wa-card-left">' +
              '<div class="tb-wa-icon-box"><i class="bi bi-whatsapp"></i></div>' +
              '<div><div class="tb-wa-title">CS Top Up &amp; Bantuan</div><div class="tb-wa-sub">WhatsApp: ' + escapeHtml(WA_RESMI.display) + '</div></div>' +
            '</div>' +
            '<span class="tb-wa-pill">Chat WA &rarr;</span>' +
          '</a>' +
          '<a href="' + waResmiBkrUrl + '" target="_blank" rel="noopener noreferrer" class="tb-wa-card">' +
            '<div class="tb-wa-card-left">' +
              '<div class="tb-wa-icon-box"><i class="bi bi-whatsapp"></i></div>' +
              '<div><div class="tb-wa-title">Admin Bongkar &amp; VIP</div><div class="tb-wa-sub">Konfirmasi &amp; Pencairan Cepat</div></div>' +
            '</div>' +
            '<span class="tb-wa-pill">Chat WA &rarr;</span>' +
          '</a>' +
        '</div>' +
      '</section>';

    initBannerCarousel(banners.length || 1);
  }

  function initBannerCarousel(total) {
    var banner = document.getElementById("tbHomeBanner");
    var track = document.getElementById("tbBannerTrack");
    var dots = banner ? banner.querySelectorAll("[data-banner-dot]") : [];
    var prevBtn = document.getElementById("tbBannerPrev");
    var nextBtn = document.getElementById("tbBannerNext");
    if (!banner || !track || total <= 1) return;

    var idx = 0;
    var isDragging = false;
    var startX = 0;
    var currentX = 0;
    var didDrag = false;
    var pointerId = null;

    function updateDots() {
      dots.forEach(function (d, di) {
        d.classList.toggle("is-active", di === idx);
      });
    }

    function setTrackPosition(offsetPx, animate) {
      if (animate) {
        track.classList.remove("is-dragging");
      } else {
        track.classList.add("is-dragging");
      }
      var pct = -idx * 100;
      if (offsetPx) {
        track.style.transform = "translate3d(calc(" + pct + "% + " + offsetPx + "px), 0, 0)";
      } else {
        track.style.transform = "translate3d(" + pct + "%, 0, 0)";
      }
    }

    function goTo(i) {
      idx = ((i % total) + total) % total;
      setTrackPosition(0, true);
      updateDots();
    }

    function stopAuto() {
      if (bannerInterval) {
        clearInterval(bannerInterval);
        bannerInterval = null;
      }
    }

    function startAuto() {
      stopAuto();
      bannerInterval = setInterval(function () {
        if (!isDragging) goTo(idx + 1);
      }, 5200);
    }

    // Button controls
    if (prevBtn) {
      prevBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        goTo(idx - 1);
        startAuto();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        goTo(idx + 1);
        startAuto();
      });
    }

    dots.forEach(function (d) {
      d.addEventListener("click", function (e) {
        e.preventDefault();
        goTo(parseInt(d.getAttribute("data-banner-dot") || "0", 10));
        startAuto();
      });
    });

    // Pointer swipe/drag support (mouse + touch + stylus)
    banner.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".tb-banner-nav") || e.target.closest(".tb-banner-dots")) return;
      isDragging = true;
      didDrag = false;
      pointerId = e.pointerId;
      startX = e.clientX;
      currentX = 0;
      stopAuto();
      setTrackPosition(0, false);
    });

    banner.addEventListener("pointermove", function (e) {
      if (!isDragging || (pointerId !== null && e.pointerId !== pointerId)) return;
      var dx = e.clientX - startX;
      currentX = dx;
      if (Math.abs(dx) > 8) {
        didDrag = true;
        banner.classList.add("is-dragging");
      }
      // Gentle resistance at edges
      var damped = dx;
      if ((idx === 0 && dx > 0) || (idx === total - 1 && dx < 0)) {
        damped = dx * 0.35;
      }
      setTrackPosition(damped, false);
    });

    function endDrag(e) {
      if (!isDragging) return;
      if (pointerId !== null && e.pointerId !== undefined && e.pointerId !== pointerId) return;
      isDragging = false;
      pointerId = null;
      banner.classList.remove("is-dragging");

      var width = banner.clientWidth || 320;
      var threshold = Math.min(72, Math.max(40, width * 0.14));

      if (currentX <= -threshold) {
        goTo(idx + 1);
      } else if (currentX >= threshold) {
        goTo(idx - 1);
      } else {
        setTrackPosition(0, true);
      }
      currentX = 0;
      startAuto();
      // Reset didDrag after click phase finishes
      setTimeout(function () { didDrag = false; }, 120);
    }

    banner.addEventListener("pointerup", endDrag);
    banner.addEventListener("pointercancel", endDrag);
    banner.addEventListener("pointerleave", function (e) {
      if (isDragging) endDrag(e);
      else startAuto();
    });

    // Prevent accidental navigation when user swipes over a button/link
    banner.addEventListener("click", function (e) {
      if (didDrag && e.target.closest("a")) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // Pause on hover (desktop)
    banner.addEventListener("mouseenter", stopAuto);
    banner.addEventListener("mouseleave", function () {
      if (!isDragging) startAuto();
    });

    goTo(0);
    startAuto();
  }

  /* ===================== VIEW: TOP UP ===================== */
  function renderTopUp(gameKey) {
    var game = GAMES_META[gameKey] || GAMES_META["royal-dream"];
    var admin = getAdminConfig(gameKey);
    var pkgList = gameKey === "higgs-domino" ? PACKAGES.higgs_domino : PACKAGES.royal_dream;
    var isHiggs = gameKey === "higgs-domino";

    var state = {
      playerId: lastLookup.player_id || "",
      phone: lastLookup.phone || "",
      filter: "all",
      search: "",
      selectedPkg: pkgList[0],
      paymentMethod: PAYMENT_METHODS[0].id,
      selectedBank: PAYMENT_BANKS[0] ? PAYMENT_BANKS[0].id : "BCA",
      playerCheck: null // { status: "loading"|"valid"|"invalid"|"info"|"error", message: "", nickname: "" }
    };

    function renderPlayerCheckHtml() {
      var chk = state.playerCheck;
      if (!chk || !chk.message) return "";
      var colorMap = {
        loading: "#CBD5E1",
        valid: "#6EE7B7",
        invalid: "#FCA5A5",
        info: "#93C5FD",
        error: "#FCD34D"
      };
      var iconMap = {
        loading: "bi-hourglass-split",
        valid: "bi-check-circle-fill",
        invalid: "bi-x-circle-fill",
        info: "bi-info-circle-fill",
        error: "bi-exclamation-triangle-fill"
      };
      var col = colorMap[chk.status] || "#CBD5E1";
      var ico = iconMap[chk.status] || "bi-info-circle-fill";
      return '<div style="margin-top:6px;font-size:12px;color:' + col + ';display:flex;align-items:center;gap:6px;">' +
        '<i class="bi ' + ico + '"></i><span>' + escapeHtml(chk.message) + '</span>' +
      '</div>';
    }

    function getAccountDisplay(chk) {
      if (!chk) {
        return { nickname: "-", levelVip: "-", accountStatus: "-" };
      }
      var isChecked = chk.status === "valid" || chk.status === "invalid" || chk.status === "info" || chk.status === "error";
      var nickText = chk.nickname ? chk.nickname : (isChecked ? "Tidak tersedia" : "-");
      var parts = [];
      if (chk.level !== null && chk.level !== undefined && chk.level !== "") parts.push("Lv. " + chk.level);
      if (chk.vip !== null && chk.vip !== undefined && chk.vip !== "") parts.push("VIP " + chk.vip);
      var levelVipText = parts.length ? parts.join(" • ") : (isChecked ? "Tidak tersedia" : "-");
      var statusText = chk.accountStatus || (chk.status === "valid" ? "Terverifikasi" : (chk.status === "invalid" ? "Tidak Valid" : (chk.status === "loading" ? "Mengecek..." : (isChecked ? "Belum dicek" : "-"))));
      return {
        nickname: nickText,
        levelVip: levelVipText,
        accountStatus: statusText
      };
    }

    function getDisplayPaymentMethod() {
      if (state.paymentMethod === "BANK") {
        var bk = PAYMENT_BANKS.find(function (b) { return b.id === state.selectedBank; });
        return "Transfer Bank - " + (bk ? bk.shortName : state.selectedBank);
      }
      return state.paymentMethod;
    }

    function getFilteredPackages() {
      return pkgList.filter(function (p) {
        var q = state.search.trim().toLowerCase();
        var matchSearch = !q || p.label.toLowerCase().indexOf(q) !== -1 || p.code.toLowerCase().indexOf(q) !== -1;
        var isLarge = /B$/i.test(p.code) || /B\b/i.test(p.baseLabel);
        var matchFilter = state.filter === "all" || (state.filter === "large" ? isLarge : !isLarge);
        return matchSearch && matchFilter;
      });
    }

    function renderPkgCard(p) {
      var isSel = state.selectedPkg && state.selectedPkg.code === p.code;
      return (
        '<button type="button" class="tb-pkg-card' + (isSel ? " is-selected" : "") + (p.popular ? " is-popular" : "") + '" data-pkg-code="' + escapeHtml(p.code) + '">' +
          (p.popular ? '<span class="tb-pkg-tag">BEST</span>' : "") +
          pkgIconHtml(p, isHiggs, 44) +
          '<div class="tb-pkg-info">' +
            '<div class="tb-pkg-title">' + escapeHtml(p.baseLabel) + '</div>' +
            '<div class="tb-pkg-price">' + escapeHtml(p.total) + '</div>' +
            '<div class="tb-pkg-noadmin">Rp 0 Admin</div>' +
          '</div>' +
        '</button>'
      );
    }

    function renderView() {
      var filtered = getFilteredPackages();
      appRoot.innerHTML =
        '<div class="tb-page-header">' +
          '<a href="#home" class="tb-back-link"><i class="bi bi-arrow-left"></i> Kembali ke Beranda</a>' +
          '<div class="tb-game-switcher">' +
            '<a href="#royal-dream" class="tb-game-switch-btn' + (gameKey === "royal-dream" ? " is-active" : "") + '">Royal Dream</a>' +
            '<a href="#higgs-domino" class="tb-game-switch-btn' + (gameKey === "higgs-domino" ? " is-active" : "") + '">Higgs Domino</a>' +
          '</div>' +
        '</div>' +

        '<div class="tb-topup-layout">' +
          '<div class="tb-topup-main">' +
            '<div class="tb-card tb-game-hero-card tb-game-hero-card--' + gameKey + '">' +
              '<img src="' + escapeHtml(game.cover) + '" alt="" class="tb-game-hero-bg" aria-hidden="true">' +
              '<div class="tb-game-hero-shade"></div>' +
              '<div class="tb-game-hero-inner">' +
                gameIconHtml(gameKey, 60) +
                '<div style="flex:1;min-width:0;">' +
                  '<div class="tb-game-hero-badges">' +
                    '<span class="tb-zero-admin-chip"><i class="bi bi-patch-check-fill"></i> Tanpa Biaya Admin</span>' +
                    '<span class="tb-game-admin-tag">' + escapeHtml(admin.label) + '</span>' +
                  '</div>' +
                  '<h1 style="margin:6px 0 2px;font-family:\'Space Grotesk\',sans-serif;font-size:24px;">Top Up ' + escapeHtml(game.name) + '</h1>' +
                  '<div style="font-size:13px;color:#CBD5E1;">' + escapeHtml(game.subtitle) + ' &bull; Bongkar ' + formatIdr(game.ratePerB) + '/1B</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="tb-card">' +
              '<div class="tb-step-header"><span class="tb-step-badge">1</span><h2 class="tb-step-title">Data Akun &amp; Kontak</h2></div>' +
              '<div class="tb-form-grid">' +
                '<div class="tb-field">' +
                  '<label class="tb-label" for="tbPlayerId">ID Pengguna ' + escapeHtml(game.name) + '</label>' +
                  '<div style="display:flex;gap:8px;align-items:stretch;">' +
                    '<input type="text" id="tbPlayerId" class="tb-input" inputmode="numeric" placeholder="Masukkan ID Pengguna" value="' + escapeHtml(state.playerId) + '" style="flex:1;min-width:0;">' +
                    '<button type="button" id="tbCheckIdBtn" class="tb-btn tb-btn-secondary" style="white-space:nowrap;padding:0 14px;font-size:13px;"><i class="bi bi-search"></i> Cek ID</button>' +
                  '</div>' +
                  '<div id="tbPlayerCheckStatus">' + renderPlayerCheckHtml() + '</div>' +
                '</div>' +
                '<div class="tb-field">' +
                  '<label class="tb-label" for="tbPhone">Nomor WhatsApp</label>' +
                  '<input type="tel" id="tbPhone" class="tb-input" placeholder="08xxxxxxxxxx" value="' + escapeHtml(state.phone) + '">' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="tb-card">' +
              '<div class="tb-step-header"><span class="tb-step-badge">2</span><h2 class="tb-step-title">Pilih Nominal Chip</h2></div>' +
              '<div class="tb-pkg-toolbar">' +
                '<div class="tb-filter-pills">' +
                  '<button type="button" class="tb-filter-pill' + (state.filter === "all" ? " is-active" : "") + '" data-pkg-filter="all">Semua (' + pkgList.length + ')</button>' +
                  '<button type="button" class="tb-filter-pill' + (state.filter === "small" ? " is-active" : "") + '" data-pkg-filter="small">Paket M</button>' +
                  '<button type="button" class="tb-filter-pill' + (state.filter === "large" ? " is-active" : "") + '" data-pkg-filter="large">Paket B</button>' +
                '</div>' +
                '<input type="search" id="tbPkgSearch" class="tb-pkg-search" placeholder="Cari nominal..." value="' + escapeHtml(state.search) + '">' +
              '</div>' +
              '<div class="tb-pkg-grid" id="tbPkgGrid">' +
                filtered.map(renderPkgCard).join("") +
              '</div>' +
            '</div>' +

            '<div class="tb-card">' +
              '<div class="tb-step-header"><span class="tb-step-badge">3</span><h2 class="tb-step-title">Metode Pembayaran</h2></div>' +
              '<div class="tb-pay-methods">' +
                PAYMENT_METHODS.map(function (m) {
                  return (
                    '<button type="button" class="tb-pay-method' + (state.paymentMethod === m.id ? " is-selected" : "") + '" data-pay-method="' + escapeHtml(m.id) + '">' +
                      '<span class="tb-pay-method-name">' + escapeHtml(m.name) + '</span>' +
                      '<span class="tb-pay-method-sub">' + escapeHtml(m.sub) + '</span>' +
                    '</button>'
                  );
                }).join("") +
              '</div>' +
              '<div class="tb-bank-selector" id="tbBankSelector" style="display:' + (state.paymentMethod === "BANK" ? "block" : "none") + ';">' +
                '<div class="tb-bank-selector-title"><i class="bi bi-bank"></i> Pilih Bank Tujuan Transfer</div>' +
                '<div class="tb-bank-grid">' +
                  PAYMENT_BANKS.map(function (bk) {
                    var isBkSel = state.selectedBank === bk.id;
                    return (
                      '<button type="button" class="tb-bank-option' + (isBkSel ? " is-selected" : "") + '" data-bank-id="' + escapeHtml(bk.id) + '">' +
                        '<div>' +
                          '<div class="tb-bank-option-name">' + escapeHtml(bk.name) + '</div>' +
                          '<div class="tb-bank-option-sub">' + escapeHtml(bk.sub) + '</div>' +
                        '</div>' +
                        '<i class="bi ' + (isBkSel ? "bi-check-circle-fill" : "bi-circle") + '" style="color:' + (isBkSel ? "#FDE68A" : "#64748B") + ';font-size:16px;"></i>' +
                      '</button>'
                    );
                  }).join("") +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<aside class="tb-topup-sidebar">' +
            '<div class="tb-card">' +
              '<h3 style="margin:0 0 4px;font-family:\'Space Grotesk\',sans-serif;font-size:18px;">Ringkasan Pesanan</h3>' +
              '<div style="font-size:12px;color:var(--tb-muted);">Harga final tanpa biaya admin</div>' +
              '<div class="tb-summary-list">' +
                '<div class="tb-summary-row"><span>Game</span><strong>' + escapeHtml(game.name) + '</strong></div>' +
                '<div class="tb-summary-row"><span>ID Pengguna</span><strong id="tbSumPid">' + (escapeHtml(state.playerId) || "-") + '</strong></div>' +
                '<div class="tb-summary-row"><span>Nama / Nickname</span><strong id="tbSumNick">' + escapeHtml(getAccountDisplay(state.playerCheck).nickname) + '</strong></div>' +
                '<div class="tb-summary-row"><span>Level &amp; Status VIP</span><strong id="tbSumLevelVip">' + escapeHtml(getAccountDisplay(state.playerCheck).levelVip) + '</strong></div>' +
                '<div class="tb-summary-row"><span>Status Akun</span><strong id="tbSumAccStatus">' + escapeHtml(getAccountDisplay(state.playerCheck).accountStatus) + '</strong></div>' +
                '<div class="tb-summary-row"><span>Paket</span><strong id="tbSumPkg">' + (state.selectedPkg ? escapeHtml(state.selectedPkg.label) : "-") + '</strong></div>' +
                '<div class="tb-summary-row"><span>Harga Paket</span><strong id="tbSumPrice">' + (state.selectedPkg ? escapeHtml(state.selectedPkg.price) : "-") + '</strong></div>' +
                '<div class="tb-summary-row"><span>Biaya Admin</span><strong style="color:#6EE7B7;" id="tbSumFee">Rp 0 (Gratis)</strong></div>' +
                '<div class="tb-summary-row"><span>Pembayaran</span><strong id="tbSumMethod">' + escapeHtml(getDisplayPaymentMethod()) + '</strong></div>' +
                '<div class="tb-summary-row"><span>Admin Tujuan</span><strong>' + escapeHtml(admin.label) + '</strong></div>' +
              '</div>' +
              '<div class="tb-summary-total"><span>Total Bayar</span><strong id="tbSumTotal">' + (state.selectedPkg ? escapeHtml(state.selectedPkg.total) : "-") + '</strong></div>' +
              '<div id="tbTurnstileWrap" style="margin-bottom:10px;display:flex;justify-content:center;"></div>' +
              '<button type="button" id="tbCheckoutBtn" class="tb-btn tb-btn-primary" style="width:100%;margin-bottom:10px;"><i class="bi bi-shield-check"></i> Lanjutkan Pembayaran</button>' +
              '<a href="' + getWaUrl(admin.csText, gameKey) + '" target="_blank" rel="noopener noreferrer" class="tb-btn tb-btn-secondary" style="width:100%;font-size:13px;"><i class="bi bi-whatsapp" style="color:#25D366;"></i> Tanya ' + escapeHtml(admin.label) + '</a>' +
            '</div>' +
          '</aside>' +
        '</div>';

      bindTopUpEvents();
    }

    function bindTopUpEvents() {
      var tsSiteKey = (CONFIG.turnstile && String(CONFIG.turnstile.siteKey || "").trim()) || "";
      var tsWrap = document.getElementById("tbTurnstileWrap");
      if (tsSiteKey && tsWrap) {
        var renderTs = function (triesLeft) {
          if (!document.body.contains(tsWrap) || tsWrap.dataset.rendered === "1") return;
          if (window.turnstile && typeof window.turnstile.render === "function") {
            tsWrap.dataset.rendered = "1";
            window.turnstile.render(tsWrap, { sitekey: tsSiteKey, theme: "dark" });
          } else if (triesLeft > 0) {
            setTimeout(function () { renderTs(triesLeft - 1); }, 300);
          }
        };
        renderTs(15);
      }

      var pidEl = document.getElementById("tbPlayerId");
      var checkIdBtn = document.getElementById("tbCheckIdBtn");
      var phoneEl = document.getElementById("tbPhone");
      var searchEl = document.getElementById("tbPkgSearch");

      function updateCheckStatusDom() {
        var el = document.getElementById("tbPlayerCheckStatus");
        if (el) el.innerHTML = renderPlayerCheckHtml();
        var info = getAccountDisplay(state.playerCheck);
        var sumNick = document.getElementById("tbSumNick");
        var sumLvl = document.getElementById("tbSumLevelVip");
        var sumAcc = document.getElementById("tbSumAccStatus");
        if (sumNick) sumNick.textContent = info.nickname;
        if (sumLvl) sumLvl.textContent = info.levelVip;
        if (sumAcc) sumAcc.textContent = info.accountStatus;
      }

      pidEl.addEventListener("input", function () {
        state.playerId = pidEl.value.trim();
        state.playerCheck = null;
        updateCheckStatusDom();
        var sumPid = document.getElementById("tbSumPid");
        if (sumPid) sumPid.textContent = state.playerId || "-";
      });

      if (checkIdBtn) {
        checkIdBtn.addEventListener("click", function () {
          var uid = pidEl.value.trim();
          state.playerId = uid;
          if (!/^[0-9]{1,20}$/.test(uid)) {
            state.playerCheck = { status: "invalid", message: "ID harus berupa angka (minimal 1 digit).", nickname: "", level: null, vip: null, accountStatus: "Tidak Valid" };
            updateCheckStatusDom();
            return;
          }

          var requestedUid = uid;
          state.playerCheck = { status: "loading", message: "Mengecek ID " + uid + "...", nickname: "", level: null, vip: null, accountStatus: "Mengecek..." };
          updateCheckStatusDom();
          checkIdBtn.disabled = true;

          var endpoint = "/api/check-account?game=" + encodeURIComponent(gameKey) + "&userId=" + encodeURIComponent(uid);
          fetch(endpoint, { method: "GET", headers: { Accept: "application/json" } })
            .then(function (res) {
              return res.json().catch(function () { return {}; }).then(function (data) {
                return { status: res.status, ok: res.ok, data: data };
              });
            })
            .then(function (result) {
              if (state.playerId !== requestedUid) return;
              var d = result.data || {};
              if (result.status === 501) {
                state.playerCheck = {
                  status: "info",
                  message: "Cek ID otomatis belum aktif untuk " + game.name + " — pastikan ID sudah benar sebelum bayar.",
                  nickname: "",
                  level: null,
                  vip: null,
                  accountStatus: "Belum terverifikasi"
                };
              } else if (result.ok && d.ok && d.valid === true) {
                var nick = d.nickname || "";
                var nickMsg = nick ? " — Nickname: " + nick : " (nickname tidak dikirim server)";
                state.playerCheck = {
                  status: "valid",
                  message: "ID terverifikasi" + nickMsg,
                  nickname: nick,
                  level: d.level !== undefined ? d.level : null,
                  vip: d.vip !== undefined ? d.vip : null,
                  accountStatus: d.accountStatus || (d.banned === true ? "Diblokir / Banned" : (d.banned === false ? "Aktif" : "Terverifikasi"))
                };
              } else if (result.ok && d.ok && d.valid === false) {
                state.playerCheck = {
                  status: "invalid",
                  message: d.message || "ID tidak ditemukan atau tidak valid.",
                  nickname: "",
                  level: null,
                  vip: null,
                  accountStatus: "Tidak Valid"
                };
              } else {
                state.playerCheck = {
                  status: "error",
                  message: d.error || "Gagal mengecek ID saat ini. Anda tetap bisa lanjut transaksi.",
                  nickname: "",
                  level: null,
                  vip: null,
                  accountStatus: "Belum terverifikasi"
                };
              }
              updateCheckStatusDom();
            })
            .catch(function () {
              if (state.playerId !== requestedUid) return;
              state.playerCheck = {
                status: "error",
                message: "Tidak dapat menghubungi server cek ID. Pastikan ID sudah benar.",
                nickname: "",
                level: null,
                vip: null,
                accountStatus: "Belum terverifikasi"
              };
              updateCheckStatusDom();
            })
            .finally(function () {
              checkIdBtn.disabled = false;
            });
        });
      }

      phoneEl.addEventListener("input", function () {
        state.phone = phoneEl.value.trim();
      });

      appRoot.querySelectorAll("[data-pkg-filter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.filter = btn.getAttribute("data-pkg-filter");
          renderView();
        });
      });

      searchEl.addEventListener("input", function () {
        state.search = searchEl.value;
        var grid = document.getElementById("tbPkgGrid");
        var filtered = getFilteredPackages();
        grid.innerHTML = filtered.length
          ? filtered.map(renderPkgCard).join("")
          : '<div style="grid-column:1/-1;text-align:center;color:var(--tb-muted);padding:20px;font-size:13px;">Nominal tidak ditemukan.</div>';
        bindPkgClicks();
      });

      function bindPkgClicks() {
        appRoot.querySelectorAll("[data-pkg-code]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var code = btn.getAttribute("data-pkg-code");
            var found = pkgList.find(function (x) { return x.code === code; });
            if (found) {
              state.selectedPkg = found;
              appRoot.querySelectorAll("[data-pkg-code]").forEach(function (b) {
                b.classList.toggle("is-selected", b.getAttribute("data-pkg-code") === code);
              });
              document.getElementById("tbSumPkg").textContent = found.label;
              document.getElementById("tbSumPrice").textContent = found.price;
              document.getElementById("tbSumFee").textContent = "Rp 0 (Gratis)";
              document.getElementById("tbSumTotal").textContent = found.total;
            }
          });
        });
      }
      bindPkgClicks();

      appRoot.querySelectorAll("[data-pay-method]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.paymentMethod = btn.getAttribute("data-pay-method");
          appRoot.querySelectorAll("[data-pay-method]").forEach(function (b) {
            b.classList.toggle("is-selected", b.getAttribute("data-pay-method") === state.paymentMethod);
          });
          var bankBox = document.getElementById("tbBankSelector");
          if (bankBox) bankBox.style.display = state.paymentMethod === "BANK" ? "block" : "none";
          document.getElementById("tbSumMethod").textContent = getDisplayPaymentMethod();
        });
      });

      appRoot.querySelectorAll("[data-bank-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.selectedBank = btn.getAttribute("data-bank-id");
          appRoot.querySelectorAll("[data-bank-id]").forEach(function (b) {
            var isSel = b.getAttribute("data-bank-id") === state.selectedBank;
            b.classList.toggle("is-selected", isSel);
            var ic = b.querySelector("i");
            if (ic) {
              ic.className = "bi " + (isSel ? "bi-check-circle-fill" : "bi-circle");
              ic.style.color = isSel ? "#FDE68A" : "#64748B";
            }
          });
          document.getElementById("tbSumMethod").textContent = getDisplayPaymentMethod();
        });
      });

      document.getElementById("tbCheckoutBtn").addEventListener("click", function () {
        if (!state.playerId || state.playerId.length < 4) {
          showToast("Masukkan minimal 4 digit ID Pengguna.");
          pidEl.focus();
          return;
        }
        if (!state.phone || state.phone.length < 8) {
          showToast("Masukkan nomor WhatsApp yang valid.");
          phoneEl.focus();
          return;
        }
        openConfirmModal({
          game: game,
          admin: admin,
          playerId: state.playerId,
          phone: state.phone,
          pkg: state.selectedPkg,
          paymentMethod: getDisplayPaymentMethod(),
          playerCheck: state.playerCheck,
          accountInfo: getAccountDisplay(state.playerCheck)
        });
      });
    }

    renderView();
  }

  function openConfirmModal(data) {
    var modal = document.getElementById("tbConfirmModal");
    var body = document.getElementById("tbConfirmBody");
    var submitBtn = document.getElementById("tbConfirmSubmitBtn");
    var closeBtn = document.getElementById("tbCloseModalBtn");
    var cancelBtn = document.getElementById("tbCancelModalBtn");

    var isQris = String(data.paymentMethod || "").toUpperCase().indexOf("QRIS") !== -1;
    submitBtn.innerHTML = isQris
      ? '<i class="bi bi-qr-code-scan"></i> Buat Pesanan &amp; Tampilkan QR'
      : '<i class="bi bi-credit-card-2-front"></i> Lanjut Bayar via ' + escapeHtml(data.paymentMethod);

    var acc = data.accountInfo || { nickname: "-", levelVip: "-", accountStatus: "-" };

    body.innerHTML =
      '<div class="tb-summary-row"><span>Game</span><strong>' + escapeHtml(data.game.name) + '</strong></div>' +
      '<div class="tb-summary-row"><span>Admin Tujuan</span><strong>' + escapeHtml(data.admin.label) + '</strong></div>' +
      '<div class="tb-summary-row"><span>ID Pengguna</span><strong>' + escapeHtml(data.playerId) + '</strong></div>' +
      '<div class="tb-summary-row"><span>Nama / Nickname</span><strong>' + escapeHtml(acc.nickname) + '</strong></div>' +
      '<div class="tb-summary-row"><span>Level &amp; Status VIP</span><strong>' + escapeHtml(acc.levelVip) + '</strong></div>' +
      '<div class="tb-summary-row"><span>Status Akun</span><strong>' + escapeHtml(acc.accountStatus) + '</strong></div>' +
      '<div class="tb-summary-row"><span>WhatsApp</span><strong>' + escapeHtml(data.phone) + '</strong></div>' +
      '<div class="tb-summary-row"><span>Nominal</span><strong>' + escapeHtml(data.pkg.label) + '</strong></div>' +
      '<div class="tb-summary-row"><span>Biaya Admin</span><strong style="color:#6EE7B7;">Rp 0 (Gratis)</strong></div>' +
      '<div class="tb-summary-row"><span>Metode</span><strong>' + escapeHtml(data.paymentMethod) + '</strong></div>' +
      '<div class="tb-summary-row"><span>Total Bayar</span><strong style="color:#FDE68A;font-size:16px;">' + escapeHtml(data.pkg.total) + '</strong></div>';

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    function close() {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }

    closeBtn.onclick = close;
    cancelBtn.onclick = close;
    modal.onclick = function (e) { if (e.target === modal) close(); };

    submitBtn.onclick = function () {
      var inv = "INV-JS-" + Date.now().toString().slice(-6);
      var nowStr = new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
      var chk = data.playerCheck || {};
      var tx = saveTransaction({
        type: "topup",
        invoice: inv,
        game: data.game.name,
        sourceRoute: data.game.key,
        player_id: data.playerId,
        nickname: chk.nickname || "",
        accountLevelVip: acc.levelVip || "-",
        accountStatus: acc.accountStatus || "-",
        phone: data.phone,
        package_name: data.pkg.label,
        price: data.pkg.price,
        admin_fee: "Rp 0",
        total_price: data.pkg.total,
        payment_method: data.paymentMethod,
        paymentStarted: false,
        created_at: nowStr,
        expires_at: Date.now() + 15 * 60 * 1000,
        status: "Menunggu Pembayaran",
        statusClass: "is-warning",
        proofName: "",
        proofDataUrl: ""
      });
      notifyTelegram("topup_created", tx);
      activeInvoice = tx.invoice;
      lastLookup = { player_id: tx.player_id, phone: tx.phone };
      close();
      window.location.hash = "#pembayaran";
    };
  }

  /* ===================== VIEW: BONGKAR CHIP ===================== */
  function renderBongkar() {
    var CHIP_PRESETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 35, 40, 45, 50, 75, 100];
    var PAYOUT_METHODS = ["DANA", "OVO", "GoPay", "ShopeePay", "BCA", "BRI", "Mandiri", "BNI"];

    var initialTicket = null;
    if (activeBongkarInvoice) {
      var foundTk = getTransactions().find(function (x) {
        return x.invoice === activeBongkarInvoice && x.type === "bongkar";
      });
      if (foundTk) initialTicket = foundTk;
    }

    var state = {
      gameKey: initialTicket ? (resolveGameKey(initialTicket.game) || "royal-dream") : "royal-dream",
      playerId: lastLookup.player_id || "",
      chipB: 1,
      payoutMethod: "DANA",
      payoutNumber: "",
      payoutHolder: "",
      activeTicket: initialTicket
    };

    function bindCopyButtons() {
      appRoot.querySelectorAll("[data-copy-target-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-copy-target-id");
          var gName = btn.getAttribute("data-copy-target-name") || "Game";
          copyTextToClipboard(id, "ID " + gName);
        });
      });
    }

    function renderProofPreviewHtml(tk, localPreviewUrl) {
      var imgSrc = tk.proofUrl || localPreviewUrl || "";
      if (!tk.proofName && !imgSrc) {
        return '<div style="font-size:12px;color:var(--tb-muted);">Belum ada bukti pengiriman chip diunggah.</div>';
      }
      return (
        '<div class="tb-proof-thumb-wrap">' +
          (imgSrc ? '<img src="' + escapeHtml(imgSrc) + '" alt="Bukti pengiriman chip" class="tb-proof-thumb">' : '<div class="tb-proof-thumb" style="display:flex;align-items:center;justify-content:center;color:#6EE7B7;"><i class="bi bi-image" style="font-size:22px;"></i></div>') +
          '<div style="min-width:0;flex:1;">' +
            '<div style="font-size:12px;font-weight:700;color:#6EE7B7;word-break:break-word;">Bukti terlampir: ' + escapeHtml(tk.proofName || "Screenshot Bukti") + '</div>' +
            (tk.proofUrl ? '<a href="' + escapeHtml(tk.proofUrl) + '" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:#FDE68A;text-decoration:underline;">Lihat Gambar Bukti</a>' : '<div style="font-size:11px;color:var(--tb-muted);">Jangan lupa lampirkan juga di chat WhatsApp admin jika perlu.</div>') +
          '</div>' +
        '</div>'
      );
    }

    function renderBongkarView() {
      var game = GAMES_META[state.gameKey];
      var admin = getAdminConfig(state.gameKey);
      var target = getBongkarTarget(state.gameKey);
      var totalPayout = Math.round((Number(state.chipB) || 0) * game.ratePerB);

      if (state.activeTicket) {
        var tk = state.activeTicket;
        var tkAdmin = getAdminConfig(tk.game);
        var tkTarget = {
          id: tk.targetId || getBongkarTarget(tk.game).id,
          name: tk.targetName || getBongkarTarget(tk.game).name
        };

        function buildWaSentUrl(currentTk) {
          var proofLine = currentTk.proofUrl
            ? "\nBukti Pengiriman: " + currentTk.proofUrl
            : (currentTk.proofName ? "\nBukti File: " + currentTk.proofName : "");
          return getWaUrl(
            "Halo " + tkAdmin.label + " Juragan Store, saya SUDAH MENGIRIM CHIP untuk tiket Bongkar berikut:\n" +
            "Invoice: " + currentTk.invoice + "\n" +
            "Game: " + currentTk.game + "\n" +
            "ID Pengirim: " + currentTk.player_id + "\n" +
            "ID Tujuan Kirim: " + tkTarget.id + " (" + tkTarget.name + ")\n" +
            "Jumlah: " + currentTk.chipB + "B\n" +
            "Pencairan: " + currentTk.payoutMethod + " - " + currentTk.payoutNumber + " (" + currentTk.payoutHolder + ")\n" +
            "Total Cair: " + currentTk.total_price +
            proofLine +
            "\nMohon dicek dan diproses pencairannya.",
            currentTk.game
          );
        }

        appRoot.innerHTML =
          '<div class="tb-bongkar-wrap">' +
            '<div class="tb-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">' +
                '<div>' +
                  '<span class="tb-status-pill ' + (tk.statusClass || "is-warning") + '" id="tbBkrStatus">' + escapeHtml(tk.status) + '</span>' +
                  '<h2 style="margin:8px 0 2px;font-family:\'Space Grotesk\',sans-serif;font-size:22px;">Tiket Bongkar ' + escapeHtml(tk.invoice) + '</h2>' +
                  '<div style="font-size:13px;color:var(--tb-muted);">Silakan kirim chip ke ID tujuan di bawah, upload bukti pengiriman, lalu klik tombol konfirmasi.</div>' +
                '</div>' +
                '<div class="tb-timer-badge"><i class="bi bi-clock"></i> <span id="tbBongkarTimer">15:00</span></div>' +
              '</div>' +

              '<div style="margin-bottom:14px;">' + buildBongkarTargetBox(tk.game) + '</div>' +

              '<div class="tb-summary-list">' +
                '<div class="tb-summary-row"><span>Game</span><strong>' + escapeHtml(tk.game) + '</strong></div>' +
                '<div class="tb-summary-row"><span>Admin Tujuan</span><strong>' + escapeHtml(tkAdmin.label) + ' (' + escapeHtml(tkAdmin.display) + ')</strong></div>' +
                '<div class="tb-summary-row"><span>ID Pengirim</span><strong>' + escapeHtml(tk.player_id) + '</strong></div>' +
                '<div class="tb-summary-row"><span>ID Tujuan Kirim</span><strong>' + escapeHtml(tkTarget.id) + ' (' + escapeHtml(tkTarget.name) + ')</strong></div>' +
                '<div class="tb-summary-row"><span>Jumlah Chip</span><strong>' + tk.chipB + 'B ' + escapeHtml(tk.game) + '</strong></div>' +
                '<div class="tb-summary-row"><span>Tujuan Pencairan</span><strong>' + escapeHtml(tk.payoutMethod) + ' &bull; ' + escapeHtml(tk.payoutNumber) + ' (' + escapeHtml(tk.payoutHolder) + ')</strong></div>' +
                '<div class="tb-summary-row"><span>Biaya Admin</span><strong style="color:#6EE7B7;">Rp 0 (Gratis)</strong></div>' +
                '<div class="tb-summary-row"><span>Total Dana Diterima</span><strong style="color:#6EE7B7;font-size:16px;">' + escapeHtml(tk.total_price) + '</strong></div>' +
              '</div>' +

              '<div class="tb-proof-box" style="margin-bottom:14px;">' +
                '<div class="tb-proof-box-head">' +
                  '<label class="tb-label" for="tbBkrProofInput" style="margin:0;color:#FDE68A;"><i class="bi bi-cloud-arrow-up-fill"></i> Upload Bukti Pengiriman Chip</label>' +
                  '<span style="font-size:11px;color:var(--tb-muted);">Screenshot riwayat kirim chip</span>' +
                '</div>' +
                '<input type="file" id="tbBkrProofInput" accept="image/*" class="tb-input" style="padding:9px 12px;font-size:12px;">' +
                '<div id="tbBkrProofPreview">' + renderProofPreviewHtml(tk, "") + '</div>' +
              '</div>' +

              '<div id="tbBongkarVerifyBox" style="display:grid;gap:10px;">' +
                '<button type="button" id="tbBongkarConfirmBtn" class="tb-btn tb-btn-emerald" style="width:100%;"><i class="bi bi-check-circle-fill"></i> Saya Sudah Kirim Chip &mdash; Konfirmasi ke ' + escapeHtml(tkAdmin.label) + '</button>' +
                '<button type="button" id="tbBongkarNewBtn" class="tb-btn tb-btn-secondary" style="width:100%;">Buat Transaksi Bongkar Baru</button>' +
              '</div>' +
            '</div>' +
          '</div>';

        bindCopyButtons();

        document.getElementById("tbBongkarNewBtn").addEventListener("click", function () {
          activeBongkarInvoice = "";
          state.activeTicket = null;
          renderBongkarView();
        });

        var bkrProofIn = document.getElementById("tbBkrProofInput");
        bkrProofIn.addEventListener("change", function () {
          var file = bkrProofIn.files && bkrProofIn.files[0];
          if (!file) return;
          var previewEl = document.getElementById("tbBkrProofPreview");
          var st = document.getElementById("tbBkrStatus");
          var localUrl = "";
          try {
            localUrl = URL.createObjectURL(file);
          } catch (e) {}

          var applyProof = function (proofName, proofUrl) {
            var patch = { proofName: proofName, status: "Menunggu Verifikasi & Pencairan Admin", statusClass: "is-info" };
            if (proofUrl) patch.proofUrl = proofUrl;
            var updated = updateTransaction(tk.invoice, patch);
            if (updated) {
              tk = updated;
              state.activeTicket = updated;
            } else {
              tk.proofName = proofName;
              if (proofUrl) tk.proofUrl = proofUrl;
            }
            if (previewEl) previewEl.innerHTML = renderProofPreviewHtml(tk, localUrl);
            if (st) {
              st.textContent = "Menunggu Verifikasi & Pencairan Admin";
              st.className = "tb-status-pill is-info";
            }
            notifyTelegram("bongkar_proof_uploaded", tk);
            showToast("Bukti pengiriman chip berhasil diunggah!");
          };

          if (window.JURAGAN_SUPABASE && window.JURAGAN_SUPABASE.isEnabled()) {
            if (previewEl) previewEl.innerHTML = '<div style="font-size:12px;color:#7DD3FC;"><i class="bi bi-arrow-repeat"></i> Mengunggah bukti pengiriman chip...</div>';
            window.JURAGAN_SUPABASE.uploadProof(tk.invoice, file).then(function (res) {
              if (res && res.proofUrl) applyProof(res.proofName, res.proofUrl);
              else applyProof(file.name, "");
            });
          } else {
            applyProof(file.name, "");
          }
        });

        document.getElementById("tbBongkarConfirmBtn").addEventListener("click", function () {
          var updated = updateTransaction(tk.invoice, {
            status: "Menunggu Verifikasi & Pencairan Admin",
            statusClass: "is-info"
          });
          if (updated) {
            tk = updated;
            state.activeTicket = updated;
          }
          var st = document.getElementById("tbBkrStatus");
          if (st) {
            st.textContent = "Menunggu Verifikasi & Pencairan Admin";
            st.className = "tb-status-pill is-info";
          }
          notifyTelegram("bongkar_chip_sent_claimed", tk);
          showToast("Status diperbarui! Mengarahkan ke " + tkAdmin.label + "...");
          window.open(buildWaSentUrl(tk), "_blank", "noopener,noreferrer");
        });

        if (window.JURAGAN_SUPABASE) {
          window.JURAGAN_SUPABASE.subscribeTransactions(tk.invoice, function (remoteTx) {
            if (!remoteTx) return;
            updateTransactionLocal(tk.invoice, {
              status: remoteTx.status,
              statusClass: remoteTx.statusClass,
              proofName: remoteTx.proofName || tk.proofName,
              proofUrl: remoteTx.proofUrl || tk.proofUrl
            });
            tk = remoteTx;
            state.activeTicket = remoteTx;
            var st = document.getElementById("tbBkrStatus");
            if (st) {
              st.textContent = remoteTx.status;
              st.className = "tb-status-pill " + (remoteTx.statusClass || "is-warning");
            }
            var pv = document.getElementById("tbBkrProofPreview");
            if (pv && (remoteTx.proofUrl || remoteTx.proofName)) {
              pv.innerHTML = renderProofPreviewHtml(remoteTx, "");
            }
            showToast("Status tiket diperbarui: " + remoteTx.status);
          });
        }

        if (timerInterval) clearInterval(timerInterval);
        var tick = function () {
          var el = document.getElementById("tbBongkarTimer");
          if (!el) return;
          var diff = Math.max(0, Math.floor(((tk.expires_at || Date.now()) - Date.now()) / 1000));
          el.textContent = String(Math.floor(diff / 60)).padStart(2, "0") + ":" + String(diff % 60).padStart(2, "0");
        };
        tick();
        timerInterval = setInterval(tick, 1000);
        return;
      }

      appRoot.innerHTML =
        '<div class="tb-bongkar-wrap">' +
          '<div class="tb-page-header" style="margin-bottom:0;">' +
            '<a href="#home" class="tb-back-link"><i class="bi bi-arrow-left"></i> Kembali ke Beranda</a>' +
            '<span class="tb-zero-admin-chip"><i class="bi bi-patch-check-fill"></i> Tanpa Potongan Admin</span>' +
          '</div>' +
          '<div style="text-align:center;padding:8px 0;">' +
            '<h1 style="margin:0 0 8px;font-family:\'Space Grotesk\',sans-serif;font-size:clamp(24px,4vw,34px);">Bongkar Chip Langsung &amp; Aman</h1>' +
            '<p style="margin:0 auto;max-width:580px;font-size:14px;color:var(--tb-muted);">Royal Dream <b>' + formatIdr(GAMES_META["royal-dream"].ratePerB) + '/1B</b> &bull; Higgs Domino <b>' + formatIdr(GAMES_META["higgs-domino"].ratePerB) + '/1B</b>. Kirim chip langsung ke ID resmi di bawah tanpa perlu tanya ID ke admin.</p>' +
          '</div>' +

          '<div class="tb-card">' +
            '<div class="tb-step-header"><span class="tb-step-badge">1</span><h2 class="tb-step-title">Pilih Game &amp; ID Pengiriman Chip</h2></div>' +
            '<div class="tb-bongkar-games" style="margin-bottom:14px;">' +
              Object.keys(GAMES_META).map(function (k) {
                var g = GAMES_META[k];
                var a = getAdminConfig(k);
                var t = getBongkarTarget(k);
                return (
                  '<button type="button" class="tb-bongkar-game-btn' + (k === state.gameKey ? " is-active" : "") + '" data-bkr-game="' + k + '">' +
                    gameIconHtml(k, 46) +
                    '<div><div style="font-weight:800;font-size:15px;">' + escapeHtml(g.name) + '</div><div style="font-size:12px;color:#FDE68A;font-weight:700;">Rate: ' + formatIdr(g.ratePerB) + ' / 1B</div><div style="font-size:11px;color:var(--tb-muted);">ID: ' + escapeHtml(t.id) + ' (' + escapeHtml(t.name) + ') &bull; ' + escapeHtml(a.shortLabel) + '</div></div>' +
                  '</button>'
                );
              }).join("") +
            '</div>' +
            buildBongkarTargetBox(state.gameKey) +
          '</div>' +

          '<div class="tb-card">' +
            '<div class="tb-step-header"><span class="tb-step-badge">2</span><h2 class="tb-step-title">ID Pengguna Game (ID Pengirim)</h2></div>' +
            '<input type="text" id="bkrPid" class="tb-input" placeholder="Masukkan ID Game pengirim Anda" value="' + escapeHtml(state.playerId) + '">' +
          '</div>' +

          '<div class="tb-card">' +
            '<div class="tb-step-header"><span class="tb-step-badge">3</span><h2 class="tb-step-title">Jumlah Chip Bongkar (1B &ndash; 100B)</h2></div>' +
            '<div class="tb-bongkar-chips tb-bongkar-chips--dense">' +
              CHIP_PRESETS.map(function (amt) {
                return (
                  '<button type="button" class="tb-chip-btn' + (Number(state.chipB) === amt ? " is-active" : "") + '" data-bkr-chip="' + amt + '">' +
                    bongkarChipImgHtml(state.gameKey, amt) +
                    '<span class="tb-chip-amt">' + amt + 'B</span>' +
                    '<span class="tb-chip-idr">' + formatIdr(amt * game.ratePerB) + '</span>' +
                  '</button>'
                );
              }).join("") +
            '</div>' +
            '<input type="number" step="0.5" min="1" id="bkrCustomChip" class="tb-input" placeholder="Atau ketik jumlah chip custom (misal: 12)" value="' + state.chipB + '">' +
          '</div>' +

          '<div class="tb-card">' +
            '<div class="tb-step-header"><span class="tb-step-badge">4</span><h2 class="tb-step-title">Rekening / E-Wallet Pencairan</h2></div>' +
            '<div class="tb-filter-pills" style="margin-bottom:14px;">' +
              PAYOUT_METHODS.map(function (pm) {
                return '<button type="button" class="tb-filter-pill' + (pm === state.payoutMethod ? " is-active" : "") + '" data-bkr-method="' + pm + '">' + pm + '</button>';
              }).join("") +
            '</div>' +
            '<div class="tb-form-grid" style="margin-bottom:16px;">' +
              '<input type="text" id="bkrPayNum" class="tb-input" placeholder="Nomor ' + escapeHtml(state.payoutMethod) + ' / Rekening" value="' + escapeHtml(state.payoutNumber) + '">' +
              '<input type="text" id="bkrPayHolder" class="tb-input" placeholder="Nama Pemilik Rekening" value="' + escapeHtml(state.payoutHolder) + '">' +
            '</div>' +
            '<div class="tb-summary-list">' +
              '<div class="tb-summary-row"><span>Game &amp; Rate</span><strong>' + escapeHtml(game.name) + ' (' + formatIdr(game.ratePerB) + '/B)</strong></div>' +
              '<div class="tb-summary-row"><span>ID Tujuan Kirim</span><strong>' + escapeHtml(target.id) + ' (' + escapeHtml(target.name) + ')</strong></div>' +
              '<div class="tb-summary-row"><span>Admin Tujuan</span><strong>' + escapeHtml(admin.label) + '</strong></div>' +
              '<div class="tb-summary-row"><span>Nominal Bongkar</span><strong id="bkrSumChip">' + state.chipB + 'B Chip</strong></div>' +
              '<div class="tb-summary-row"><span>Biaya Admin</span><strong style="color:#6EE7B7;">Rp 0 (Gratis)</strong></div>' +
            '</div>' +
            '<div class="tb-summary-total"><span>Total Dana Diterima</span><strong id="bkrSumTotal">' + formatIdr(totalPayout) + '</strong></div>' +
            '<button type="button" id="bkrSubmitBtn" class="tb-btn tb-btn-primary" style="width:100%;"><i class="bi bi-ticket-detailed"></i> Buat Tiket Bongkar &amp; Upload Bukti</button>' +
          '</div>' +
        '</div>';

      bindCopyButtons();

      appRoot.querySelectorAll("[data-bkr-game]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.gameKey = btn.getAttribute("data-bkr-game");
          updateFloatingWa(state.gameKey);
          renderBongkarView();
        });
      });

      var pidEl = document.getElementById("bkrPid");
      pidEl.addEventListener("input", function () {
        state.playerId = pidEl.value.trim();
      });

      appRoot.querySelectorAll("[data-bkr-chip]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.chipB = Number(btn.getAttribute("data-bkr-chip")) || 1;
          renderBongkarView();
        });
      });

      var customEl = document.getElementById("bkrCustomChip");
      customEl.addEventListener("input", function () {
        var val = parseFloat(customEl.value);
        state.chipB = isNaN(val) || val <= 0 ? 0 : val;
        document.getElementById("bkrSumChip").textContent = state.chipB + "B Chip";
        document.getElementById("bkrSumTotal").textContent = formatIdr(state.chipB * GAMES_META[state.gameKey].ratePerB);
      });

      appRoot.querySelectorAll("[data-bkr-method]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.payoutMethod = btn.getAttribute("data-bkr-method");
          renderBongkarView();
        });
      });

      var numEl = document.getElementById("bkrPayNum");
      var holderEl = document.getElementById("bkrPayHolder");
      numEl.addEventListener("input", function () { state.payoutNumber = numEl.value.trim(); });
      holderEl.addEventListener("input", function () { state.payoutHolder = holderEl.value.trim(); });

      document.getElementById("bkrSubmitBtn").addEventListener("click", function () {
        if (!state.playerId || state.playerId.length < 4) {
          showToast("Masukkan minimal 4 digit ID Pengguna.");
          pidEl.focus();
          return;
        }
        if (!state.chipB || state.chipB < 1) {
          showToast("Minimal bongkar chip adalah 1B.");
          return;
        }
        if (!state.payoutNumber) {
          showToast("Masukkan nomor rekening atau e-wallet tujuan.");
          numEl.focus();
          return;
        }

        var g = GAMES_META[state.gameKey];
        var t = getBongkarTarget(state.gameKey);
        var totalStr = formatIdr(state.chipB * g.ratePerB);
        var inv = "BKR-JS-" + Date.now().toString().slice(-6);
        var nowStr = new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
        var ticket = saveTransaction({
          type: "bongkar",
          invoice: inv,
          game: g.name,
          sourceRoute: g.key,
          player_id: state.playerId,
          targetId: t.id,
          targetName: t.name,
          phone: state.payoutNumber,
          package_name: "Bongkar " + state.chipB + "B Chip",
          price: totalStr,
          admin_fee: "Rp 0",
          total_price: totalStr,
          payment_method: state.payoutMethod + " (" + state.payoutNumber + ")",
          payoutMethod: state.payoutMethod,
          payoutNumber: state.payoutNumber,
          payoutHolder: state.payoutHolder || "Pemilik Rekening",
          chipB: state.chipB,
          created_at: nowStr,
          expires_at: Date.now() + 15 * 60 * 1000,
          status: "Menunggu Kirim Chip",
          statusClass: "is-warning",
          proofName: "",
          proofUrl: ""
        });
        notifyTelegram("bongkar_created", ticket);
        lastLookup = { player_id: state.playerId, phone: state.payoutNumber };
        activeBongkarInvoice = ticket.invoice;
        state.activeTicket = ticket;
        renderBongkarView();
        showToast("Tiket Bongkar berhasil dibuat! Silakan kirim chip ke ID " + t.id + " (" + t.name + ").");
      });
    }

    renderBongkarView();
  }

  /* ===================== VIEW: PEMBAYARAN ===================== */
  function renderPembayaran() {
    var tx = getTransactionByInvoice(activeInvoice);
    if (!tx) {
      appRoot.innerHTML =
        '<div class="tb-card" style="max-width:560px;margin:0 auto;text-align:center;">' +
          '<i class="bi bi-receipt" style="font-size:36px;color:var(--tb-gold-light);"></i>' +
          '<h2 style="font-family:\'Space Grotesk\',sans-serif;">Belum Ada Tagihan Aktif</h2>' +
          '<p style="color:var(--tb-muted);font-size:14px;">Silakan lakukan pesanan Top Up terlebih dahulu.</p>' +
          '<a href="#royal-dream" class="tb-btn tb-btn-primary">Mulai Top Up Chip</a>' +
        '</div>';
      return;
    }

    var txAdmin = getAdminConfig(tx.game);
    var txGameKey = resolveGameKey(tx.game);
    updateFloatingWa(txGameKey);
    var payAccount = resolvePaymentAccount(tx.payment_method, tx.game);
    var amountDigits = parseAmountDigits(tx.total_price || tx.price);
    var isWaitingFirstPrompt = tx.paymentStarted === false && tx.status === "Menunggu Pembayaran";

    function startPayTimer() {
      if (timerInterval) clearInterval(timerInterval);
      var tick = function () {
        var el = document.getElementById("tbPayTimer");
        if (!el) return;
        var diff = Math.max(0, Math.floor(((tx.expires_at || Date.now()) - Date.now()) / 1000));
        el.textContent = String(Math.floor(diff / 60)).padStart(2, "0") + ":" + String(diff % 60).padStart(2, "0");
      };
      tick();
      timerInterval = setInterval(tick, 1000);
    }

    if (isWaitingFirstPrompt) {
      var isPlaceholder = payAccount && String(payAccount.number || "").indexOf("ISI-") === 0;
      var bodyPromptHtml = "";

      if (payAccount) {
        bodyPromptHtml =
          '<div class="tb-pay-account-box" style="border-color:' + escapeHtml(payAccount.color || "#F59E0B") + ';">' +
            '<div class="tb-pay-account-row">' +
              '<div>' +
                '<div style="font-size:11px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:#94A3B8;">' + (payAccount.type === "bank" ? "Nomor Rekening Tujuan" : "Nomor " + escapeHtml(payAccount.label) + " Tujuan") + '</div>' +
                '<div class="tb-pay-account-num">' + escapeHtml(payAccount.number) + '</div>' +
                '<div class="tb-pay-account-holder">Atas Nama: <b>' + escapeHtml(payAccount.holder) + '</b></div>' +
              '</div>' +
              (!isPlaceholder
                ? '<button type="button" class="tb-copy-btn" id="tbCopyPayNumBtn"><i class="bi bi-clipboard-check"></i> Salin Nomor</button>'
                : '') +
            '</div>' +
            (isPlaceholder
              ? '<div class="tb-pay-placeholder-warn"><i class="bi bi-exclamation-triangle-fill"></i> Nomor rekening <b>' + escapeHtml(payAccount.label) + '</b> belum diisi di <code>js/config.js</code> (<code>paymentAccountsByGame.' + escapeHtml(txGameKey || "royal-dream") + '.' + escapeHtml(payAccount.label.replace(/^Bank\s+/i, "")) + '.number</code>). Silakan hubungi Admin atau bayar via QRIS.</div>'
              : '') +
            '<div class="tb-pay-amount-box">' +
              '<div>' +
                '<div style="font-size:11px;color:var(--tb-muted);font-weight:700;">TOTAL BAYAR PAS</div>' +
                '<div class="tb-pay-amount-val">' + escapeHtml(tx.total_price || tx.price) + '</div>' +
              '</div>' +
              '<button type="button" class="tb-copy-btn" id="tbCopyPayAmtBtn"><i class="bi bi-copy"></i> Salin Nominal</button>' +
            '</div>' +
          '</div>' +
          '<div class="tb-pay-note"><i class="bi bi-info-circle-fill" style="color:#7DD3FC;"></i> ' + escapeHtml(payAccount.note || "Silakan transfer sesuai nominal di atas, lalu klik tombol di bawah untuk melanjutkan ke halaman upload bukti & konfirmasi admin.") + '</div>';
      } else {
        bodyPromptHtml =
          '<div style="display:flex;flex-direction:column;align-items:center;text-align:center;margin-bottom:16px;">' +
            '<div class="tb-pay-amount-box" style="width:100%;margin-bottom:14px;">' +
              '<div style="text-align:left;">' +
                '<div style="font-size:11px;color:var(--tb-muted);font-weight:700;">TOTAL BAYAR PAS</div>' +
                '<div class="tb-pay-amount-val">' + escapeHtml(tx.total_price || tx.price) + '</div>' +
              '</div>' +
              '<button type="button" class="tb-copy-btn" id="tbCopyPayAmtBtn"><i class="bi bi-copy"></i> Salin Nominal</button>' +
            '</div>' +
            buildStaticQrisCard(tx.game) +
          '</div>';
      }

      appRoot.innerHTML =
        '<div class="tb-pay-auto-wrap">' +
          '<a href="#' + escapeHtml(txGameKey || "royal-dream") + '" class="tb-back-link" style="justify-self:start;"><i class="bi bi-arrow-left"></i> Kembali ke Menu Top Up</a>' +
          '<div class="tb-card">' +
            '<div class="tb-pay-auto-head">' +
              '<div>' +
                '<span class="tb-status-pill is-warning"><i class="bi bi-wallet2"></i> Langkah 1 dari 2 &bull; Selesaikan Pembayaran</span>' +
                '<h2 style="margin:8px 0 3px;font-family:\'Space Grotesk\',sans-serif;font-size:22px;">Bayar via ' + escapeHtml(tx.payment_method) + '</h2>' +
                '<div style="font-size:12px;color:var(--tb-muted);">Invoice: <b>' + escapeHtml(tx.invoice) + '</b> &bull; ' + escapeHtml(tx.game) + ' (' + escapeHtml(tx.package_name) + ')</div>' +
              '</div>' +
              '<div class="tb-timer-badge"><i class="bi bi-clock"></i> <span id="tbPayTimer">15:00</span></div>' +
            '</div>' +
            bodyPromptHtml +
            '<div style="display:grid;gap:10px;">' +
              '<button type="button" id="tbAutoPaidNextBtn" class="tb-btn tb-btn-emerald" style="width:100%;"><i class="bi bi-check-circle-fill"></i> Saya Sudah Membayar &mdash; Lanjut Konfirmasi</button>' +
              '<button type="button" id="tbShowQrisAltBtn" class="tb-btn tb-btn-secondary" style="width:100%;font-size:13px;"><i class="bi bi-qr-code"></i> ' + (payAccount ? "Bayar Pakai QRIS Saja" : "Lihat Detail Pesanan") + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      var copyNumBtn = document.getElementById("tbCopyPayNumBtn");
      if (copyNumBtn && payAccount) {
        copyNumBtn.addEventListener("click", function () {
          copyTextToClipboard(String(payAccount.number).replace(/[^0-9A-Za-z]/g, ""), "Nomor " + payAccount.label);
        });
      }
      var copyAmtBtn = document.getElementById("tbCopyPayAmtBtn");
      if (copyAmtBtn) {
        copyAmtBtn.addEventListener("click", function () {
          copyTextToClipboard(amountDigits || (tx.total_price || tx.price), "Nominal");
        });
      }
      document.getElementById("tbAutoPaidNextBtn").addEventListener("click", function () {
        updateTransactionLocal(tx.invoice, { paymentStarted: true });
        showToast("Silakan upload bukti & konfirmasi ke " + txAdmin.label + ".");
        renderPembayaran();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      document.getElementById("tbShowQrisAltBtn").addEventListener("click", function () {
        if (payAccount) {
          updateTransactionLocal(tx.invoice, { payment_method: "QRIS", paymentStarted: false });
        } else {
          updateTransactionLocal(tx.invoice, { paymentStarted: true });
        }
        renderPembayaran();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      startPayTimer();
      return;
    }

    var canReopenPay = tx.status === "Menunggu Pembayaran";

    appRoot.innerHTML =
      '<div style="max-width:560px;margin:0 auto 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<a href="#transaksi" class="tb-back-link"><i class="bi bi-arrow-left"></i> Lihat Riwayat Transaksi</a>' +
        (canReopenPay
          ? '<button type="button" id="tbReopenPayPromptBtn" class="tb-back-link" style="cursor:pointer;"><i class="bi bi-credit-card"></i> Lihat Ulang Instruksi Pembayaran</button>'
          : '') +
      '</div>' +
      '<div style="max-width:560px;margin:0 auto;">' +
        '<div class="tb-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">' +
            '<div>' +
              '<span class="tb-status-pill ' + (tx.statusClass || "is-warning") + '" id="tbPayStatus">' + escapeHtml(tx.status) + '</span>' +
              '<h2 style="margin:8px 0 2px;font-family:\'Space Grotesk\',sans-serif;font-size:21px;">' + escapeHtml(tx.invoice) + '</h2>' +
              '<div style="font-size:12px;color:var(--tb-muted);">' + escapeHtml(tx.created_at) + '</div>' +
            '</div>' +
            '<div class="tb-timer-badge"><i class="bi bi-clock"></i> <span id="tbPayTimer">15:00</span></div>' +
          '</div>' +
          '<div class="tb-summary-list">' +
            '<div class="tb-summary-row"><span>Game</span><strong>' + escapeHtml(tx.game) + '</strong></div>' +
            '<div class="tb-summary-row"><span>Admin Tujuan</span><strong>' + escapeHtml(txAdmin.label) + ' (' + escapeHtml(txAdmin.display) + ')</strong></div>' +
            '<div class="tb-summary-row"><span>ID Pengguna</span><strong>' + escapeHtml(tx.player_id) + '</strong></div>' +
            '<div class="tb-summary-row"><span>Nama / Nickname</span><strong>' + escapeHtml(tx.nickname || "-") + '</strong></div>' +
            '<div class="tb-summary-row"><span>Paket</span><strong>' + escapeHtml(tx.package_name) + '</strong></div>' +
            '<div class="tb-summary-row"><span>Biaya Admin</span><strong style="color:#6EE7B7;">Rp 0 (Gratis)</strong></div>' +
            '<div class="tb-summary-row"><span>Metode</span><strong>' + escapeHtml(tx.payment_method) + '</strong></div>' +
            '<div class="tb-summary-row"><span>Total Pembayaran</span><strong style="color:#FDE68A;font-size:16px;">' + escapeHtml(tx.total_price || tx.price) + '</strong></div>' +
          '</div>' +
          '<div style="display:grid;gap:10px;">' +
            '<label class="tb-label" for="tbProofInput">Upload Bukti Transfer (Opsional)</label>' +
            '<input type="file" id="tbProofInput" accept="image/*" class="tb-input" style="padding:9px 12px;font-size:12px;">' +
            '<div id="tbProofPreview" style="font-size:12px;color:#6EE7B7;">' + (tx.proofName ? "Bukti terlampir: " + escapeHtml(tx.proofName) : "") + '</div>' +
            '<button type="button" id="tbPayDoneBtn" class="tb-btn tb-btn-emerald" style="width:100%;"><i class="bi bi-whatsapp"></i> Saya Sudah Bayar &mdash; Konfirmasi ke ' + escapeHtml(txAdmin.label) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var reopenBtn = document.getElementById("tbReopenPayPromptBtn");
    if (reopenBtn) {
      reopenBtn.addEventListener("click", function () {
        updateTransactionLocal(tx.invoice, { paymentStarted: false, status: "Menunggu Pembayaran", statusClass: "is-warning" });
        renderPembayaran();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    var proofIn = document.getElementById("tbProofInput");
    proofIn.addEventListener("change", function () {
      var file = proofIn.files && proofIn.files[0];
      if (!file) return;
      var previewEl = document.getElementById("tbProofPreview");
      var st = document.getElementById("tbPayStatus");

      var applyProof = function (proofName, proofUrl) {
        var patch = { proofName: proofName, status: "Menunggu Verifikasi Admin", statusClass: "is-info" };
        if (proofUrl) patch.proofUrl = proofUrl;
        var updated = updateTransaction(tx.invoice, patch);
        if (updated) tx = updated;
        previewEl.innerHTML = "Bukti terlampir: " + escapeHtml(proofName) +
          (proofUrl ? ' &bull; <a href="' + escapeHtml(proofUrl) + '" target="_blank" rel="noopener noreferrer" style="color:#FDE68A;text-decoration:underline;">Lihat Bukti</a>' : "");
        st.textContent = "Menunggu Verifikasi Admin";
        st.className = "tb-status-pill is-info";
        notifyTelegram("topup_proof_uploaded", tx);
        showToast("Bukti transfer berhasil dilampirkan. Silakan konfirmasi ke " + txAdmin.label + ".");
      };

      if (window.JURAGAN_SUPABASE && window.JURAGAN_SUPABASE.isEnabled()) {
        previewEl.textContent = "Mengunggah bukti ke server...";
        window.JURAGAN_SUPABASE.uploadProof(tx.invoice, file).then(function (res) {
          if (res && res.proofUrl) applyProof(res.proofName, res.proofUrl);
          else applyProof(file.name, "");
        });
      } else {
        applyProof(file.name, "");
      }
    });

    document.getElementById("tbPayDoneBtn").addEventListener("click", function () {
      var updated = updateTransaction(tx.invoice, { status: "Menunggu Konfirmasi Admin", statusClass: "is-info" });
      if (updated) tx = updated;
      var st = document.getElementById("tbPayStatus");
      st.textContent = "Menunggu Konfirmasi Admin";
      st.className = "tb-status-pill is-info";
      var reopenEl = document.getElementById("tbReopenPayPromptBtn");
      if (reopenEl) reopenEl.remove();
      notifyTelegram("topup_payment_claimed", tx);

      var waConfirmUrl = getWaUrl(
        "Halo " + txAdmin.label + " Juragan Store, saya SUDAH BAYAR pesanan Top Up berikut:\n" +
        "Invoice: " + tx.invoice + "\n" +
        "Game: " + tx.game + "\n" +
        "ID Pengguna: " + tx.player_id + "\n" +
        "Paket: " + tx.package_name + "\n" +
        "Metode: " + tx.payment_method + "\n" +
        "Total Bayar: " + (tx.total_price || tx.price) +
        (tx.proofUrl ? "\nBukti Transfer: " + tx.proofUrl : (tx.proofName ? "\nBukti File: " + tx.proofName : "")) +
        "\nMohon dicek pembayarannya dan diproses chipnya.",
        tx.game
      );

      showToast("Status diperbarui! Mengarahkan ke " + txAdmin.label + "...");
      window.open(waConfirmUrl, "_blank", "noopener,noreferrer");
    });

    if (window.JURAGAN_SUPABASE) {
      window.JURAGAN_SUPABASE.subscribeTransactions(tx.invoice, function (remoteTx) {
        if (!remoteTx) return;
        updateTransactionLocal(tx.invoice, {
          status: remoteTx.status,
          statusClass: remoteTx.statusClass,
          proofName: remoteTx.proofName || tx.proofName,
          proofUrl: remoteTx.proofUrl || tx.proofUrl
        });
        tx = remoteTx;
        var st = document.getElementById("tbPayStatus");
        if (st) {
          st.textContent = remoteTx.status;
          st.className = "tb-status-pill " + (remoteTx.statusClass || "is-warning");
        }
        showToast("Status pesanan diperbarui: " + remoteTx.status);
      });
    }

    if (timerInterval) clearInterval(timerInterval);
    var tick = function () {
      var el = document.getElementById("tbPayTimer");
      if (!el) return;
      var diff = Math.max(0, Math.floor(((tx.expires_at || Date.now()) - Date.now()) / 1000));
      el.textContent = String(Math.floor(diff / 60)).padStart(2, "0") + ":" + String(diff % 60).padStart(2, "0");
    };
    tick();
    timerInterval = setInterval(tick, 1000);
  }

  /* ===================== VIEW: TRANSAKSI ===================== */
  function renderTransaksi() {
    var filterType = "all";
    var qId = lastLookup.player_id || "";
    var qPhone = lastLookup.phone || "";

    appRoot.innerHTML =
      '<div style="max-width:860px;margin:0 auto;">' +
        '<div class="tb-page-header">' +
          '<a href="#home" class="tb-back-link"><i class="bi bi-arrow-left"></i> Kembali ke Beranda</a>' +
        '</div>' +
        '<div class="tb-card" style="margin-bottom:18px;">' +
          '<h1 style="margin:0 0 6px;font-family:\'Space Grotesk\',sans-serif;font-size:24px;">Cek &amp; Riwayat Transaksi</h1>' +
          '<p style="margin:0 0 16px;font-size:13px;color:var(--tb-muted);">Cari transaksi berdasarkan ID Pengguna, nomor WhatsApp, atau Invoice.</p>' +
          '<div class="tb-form-grid" style="margin-bottom:14px;">' +
            '<input type="text" id="tbTxSearchId" class="tb-input" placeholder="ID Pengguna / Invoice..." value="' + escapeHtml(qId) + '">' +
            '<input type="text" id="tbTxSearchPhone" class="tb-input" placeholder="Nomor WhatsApp / Rekening..." value="' + escapeHtml(qPhone) + '">' +
          '</div>' +
          '<div class="tb-filter-pills">' +
            '<button type="button" class="tb-filter-pill is-active" data-tx-type="all">Semua</button>' +
            '<button type="button" class="tb-filter-pill" data-tx-type="topup">Top Up Chip</button>' +
            '<button type="button" class="tb-filter-pill" data-tx-type="bongkar">Bongkar Chip</button>' +
          '</div>' +
        '</div>' +
        '<div id="tbTxResults" class="tb-tx-list"></div>' +
      '</div>';

    var idIn = document.getElementById("tbTxSearchId");
    var phIn = document.getElementById("tbTxSearchPhone");
    var resultsEl = document.getElementById("tbTxResults");

    function renderList() {
      var all = getTransactions();
      var sId = idIn.value.trim().toLowerCase();
      var sPh = phIn.value.replace(/\D/g, "");
      var filtered = all.filter(function (tx) {
        var t = tx.type || "topup";
        var mType = filterType === "all" || t === filterType;
        var mId = !sId || (tx.player_id || "").toLowerCase().indexOf(sId) !== -1 || (tx.invoice || "").toLowerCase().indexOf(sId) !== -1;
        var mPh = !sPh || String(tx.phone || "").replace(/\D/g, "").indexOf(sPh) !== -1;
        return mType && mId && mPh;
      });

      if (all.length === 0) {
        resultsEl.innerHTML = '<div class="tb-card" style="text-align:center;color:var(--tb-muted);padding:36px 20px;"><i class="bi bi-receipt" style="font-size:32px;display:block;margin-bottom:8px;"></i>Belum ada transaksi tersimpan. Silakan lakukan Top Up atau Bongkar Chip terlebih dahulu.</div>';
        return;
      }
      if (filtered.length === 0) {
        resultsEl.innerHTML = '<div class="tb-card" style="text-align:center;color:var(--tb-muted);padding:32px 20px;">Tidak ditemukan transaksi yang sesuai filter.</div>';
        return;
      }

      resultsEl.innerHTML = filtered.map(function (tx) {
        var isBkr = tx.type === "bongkar";
        var txAdmin = getAdminConfig(tx.game);
        return (
          '<div class="tb-tx-item">' +
            '<div class="tb-tx-head">' +
              '<div>' +
                '<div style="font-weight:800;font-size:15px;">' + (isBkr ? "[BONGKAR] " : "[TOP UP] ") + escapeHtml(tx.game) + ' &mdash; ' + escapeHtml(tx.package_name) + '</div>' +
                '<div style="font-size:12px;color:var(--tb-muted);margin-top:3px;">Invoice: <b>' + escapeHtml(tx.invoice) + '</b> &bull; ' + escapeHtml(tx.created_at) + '</div>' +
              '</div>' +
              '<span class="tb-status-pill ' + (tx.statusClass || "is-warning") + '">' + escapeHtml(tx.status) + '</span>' +
            '</div>' +
            '<div class="tb-tx-metrics">' +
              '<div class="tb-tx-metric"><div class="tb-tx-metric-lbl">ID Pengguna</div><div class="tb-tx-metric-val">' + escapeHtml(tx.player_id) + '</div></div>' +
              '<div class="tb-tx-metric"><div class="tb-tx-metric-lbl">Metode</div><div class="tb-tx-metric-val">' + escapeHtml(tx.payment_method) + '</div></div>' +
              '<div class="tb-tx-metric"><div class="tb-tx-metric-lbl">' + (isBkr ? "Dana Cair" : "Total Bayar") + '</div><div class="tb-tx-metric-val" style="color:#FDE68A;">' + escapeHtml(tx.total_price || tx.price) + '</div></div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              (!isBkr
                ? '<button type="button" class="tb-btn tb-btn-primary" style="padding:9px 16px;font-size:12px;" data-open-pay="' + escapeHtml(tx.invoice) + '"><i class="bi bi-qr-code"></i> ' + (tx.status === "Menunggu Pembayaran" ? "Lanjutkan Pembayaran &amp; QRIS" : "Lihat Detail &amp; QRIS") + '</button>'
                : '<button type="button" class="tb-btn tb-btn-emerald" style="padding:9px 16px;font-size:12px;" data-open-bkr="' + escapeHtml(tx.invoice) + '"><i class="bi bi-cloud-arrow-up"></i> ' + (tx.proofName ? "Lihat Tiket &amp; Bukti" : "Lihat ID &amp; Upload Bukti") + '</button>') +
              '<a href="' + getWaUrl("Halo " + txAdmin.label + ", saya ingin cek status transaksi " + tx.invoice + " (" + tx.game + ").", tx.game) + '" target="_blank" rel="noopener noreferrer" class="tb-btn tb-btn-secondary" style="padding:9px 14px;font-size:12px;"><i class="bi bi-whatsapp" style="color:#25D366;"></i> Hubungi ' + escapeHtml(txAdmin.shortLabel) + '</a>' +
            '</div>' +
          '</div>'
        );
      }).join("");

      resultsEl.querySelectorAll("[data-open-pay]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeInvoice = btn.getAttribute("data-open-pay");
          window.location.hash = "#pembayaran";
        });
      });

      resultsEl.querySelectorAll("[data-open-bkr]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeBongkarInvoice = btn.getAttribute("data-open-bkr");
          window.location.hash = "#bongkar";
        });
      });
    }

    idIn.addEventListener("input", renderList);
    phIn.addEventListener("input", renderList);
    appRoot.querySelectorAll("[data-tx-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterType = btn.getAttribute("data-tx-type");
        appRoot.querySelectorAll("[data-tx-type]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-tx-type") === filterType);
        });
        renderList();
      });
    });

    renderList();

    if (window.JURAGAN_SUPABASE && window.JURAGAN_SUPABASE.isEnabled()) {
      window.JURAGAN_SUPABASE.fetchTransactions().then(function (remoteList) {
        if (!remoteList) return;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteList));
        } catch (e) {}
        updateTxBadge();
        renderList();
      });

      window.JURAGAN_SUPABASE.subscribeTransactions(null, function (remoteTx) {
        if (!remoteTx) return;
        var existing = getTransactionByInvoice(remoteTx.invoice);
        if (existing && existing.invoice === remoteTx.invoice) {
          updateTransactionLocal(remoteTx.invoice, remoteTx);
        } else {
          var list = getTransactions();
          list.unshift(remoteTx);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
          } catch (e) {}
          updateTxBadge();
        }
        renderList();
      });
    }
  }

  function mount(route) {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    if (bannerInterval) { clearInterval(bannerInterval); bannerInterval = null; }
    if (window.JURAGAN_SUPABASE) window.JURAGAN_SUPABASE.unsubscribe();
    updateNav(route);
    if (route === "royal-dream" || route === "higgs-domino") renderTopUp(route);
    else if (route === "bongkar") renderBongkar();
    else if (route === "pembayaran") renderPembayaran();
    else if (route === "transaksi") renderTransaksi();
    else renderHome();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  window.addEventListener("hashchange", function () {
    mount(normalizeRoute(window.location.hash));
  });

  updateTxBadge();
  if (!window.location.hash) history.replaceState(null, "", "#home");
  mount(normalizeRoute(window.location.hash));
})();
