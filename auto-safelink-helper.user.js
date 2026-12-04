// ==UserScript==
// @name         Auto Safelink Helper
// @namespace    https://github.com/Chandan-14r/auto-safelink-helper
// @version      3.2
// @description  Comprehensive safelink auto-helper: cleans ad & clickjack overlays, neutralizes anti-adblock traps, traverses Shadow DOM, keeps timers active in background tabs, and pauses on CAPTCHAs.
// @author       Chandan-14r
// @license      MIT
// @match        *://*/*
// @noframes
// @run-at       document-start
// @grant        unsafeWindow
// ==/UserScript==

(function () {
  'use strict';

  var DEFAULT_SPEED = 1;
  var SPEED_KEY = '__t3x_spd_v30';
  var SITE_KEY = '__t3x_site_v30';
  var BLOCK_KEY = '__t3x_block';
  var KNOWN_HOSTS = /(^|\.)(pipefitter\.in|sarkariresultus\.com|portalresult\.in|24jobkhabar\.in|mytpguide\.com|gadinow\.in|zaikahub\.com|gadgetsaurgadiyan\.com|strictstrategies\.com|jobvira\.in|jobskiki\.in|entiredust\.in|targetssc\.com|sarkarijobcorner\.com|jobsarkar\.in|reportage\.media|vipshort\.(link|in|net)|viplink\.(in|net)|vplinks?\.(in|com)|arlinks\.in|arolinks\.com|shortxlinks\.com|mahitimantra\.com|adrinolinks\.in|short\.vip|shrinkme\.(io|click)|shrinkearn\.com|earnlinks?\.in|earn4link\.in|short4cash\.com|tipsguru\.in|tpi\.li|financeehelp\.com|gplinks\.co|shortzy\.net|financeyogi\.net|arolink\.in)$/i;

  function isBlockedSite() {
    try {
      return localStorage.getItem(BLOCK_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  if (isBlockedSite()) return;

  function isRememberedSafelink() {
    if (KNOWN_HOSTS.test(location.hostname)) return true;
    try {
      return localStorage.getItem(SITE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  // ─── MAIN WORLD ENGINE ───────────────────────────────────────────────────────
  function installMainEngine(initialSpeed, speedKey) {
    if (window.__t3xMain) return;
    window.__t3xMain = true;

    var saved = Number(initialSpeed) || 1;
    try {
      var raw = localStorage.getItem(speedKey);
      if (raw && Number(raw) >= 1) saved = Number(raw);
    } catch (e) {}

    var speed = saved;
    var allowNav = false;
    var origSetTimeout = window.setTimeout;
    var origSetInterval = window.setInterval;
    var origClearInterval = window.clearInterval;
    var trackedIntervals = [];

    if (document.documentElement) document.documentElement.dataset.t3xSpeed = String(speed);

    try {
      Object.defineProperty(document, 'hidden', { get: function () { return false; }, configurable: true });
      Object.defineProperty(document, 'visibilityState', { get: function () { return 'visible'; }, configurable: true });
    } catch (e) {}
    document.hasFocus = function () { return true; };

    function stopVis(e) { e.stopImmediatePropagation(); }
    window.addEventListener('visibilitychange', stopVis, true);
    document.addEventListener('visibilitychange', stopVis, true);
    document.addEventListener('webkitvisibilitychange', stopVis, true);

    window.__t3xSetSpeed = function (n) {
      var num = Number(n);
      if (!(num >= 1)) return;
      speed = num;
      try { localStorage.setItem(speedKey, String(speed)); } catch (e) {}
      if (document.documentElement) document.documentElement.dataset.t3xSpeed = String(speed);

      var alive = [];
      trackedIntervals.forEach(function (item) {
        try { origClearInterval.call(window, item.id); } catch (e) {}
        try {
          var newScaled = Math.max(16, Math.round(item.origDelay / speed));
          item.id = origSetInterval.apply(window, [item.fn, newScaled].concat(item.args));
          alive.push(item);
        } catch (e) {}
      });
      trackedIntervals = alive;
    };

    document.addEventListener('__t3x_set_speed', function (e) {
      if (e && e.detail) window.__t3xSetSpeed(e.detail);
    });
    document.addEventListener('__t3x_allow_nav', function () {
      allowNav = true;
      origSetTimeout.call(window, function () { allowNav = false; }, 900);
    });

    window.setInterval = function (fn, delay) {
      var d = Number(delay) || 0;
      var scaled = speed > 1 && d >= 900 ? Math.max(16, Math.round(d / speed)) : d;
      var args = Array.prototype.slice.call(arguments, 2);
      var id = origSetInterval.apply(window, [fn, scaled].concat(args));
      if (d >= 900 && typeof fn === 'function') {
        trackedIntervals.push({ id: id, fn: fn, origDelay: d, args: args });
      }
      return id;
    };

    window.setTimeout = function (fn, delay) {
      var d = Number(delay) || 0;
      var scaled = speed > 1 && d >= 900 ? Math.max(16, Math.round(d / speed)) : d;
      var args = Array.prototype.slice.call(arguments, 2);
      return origSetTimeout.apply(window, [fn, scaled].concat(args));
    };

    window.clearInterval = function (id) {
      trackedIntervals = trackedIntervals.filter(function (item) { return item.id !== id; });
      return origClearInterval.call(window, id);
    };

    window.open = function (url) {
      if (allowNav && url && typeof url === 'string' && url !== 'about:blank' && !url.startsWith('javascript:')) {
        window.location.href = url;
      }
      return window;
    };
    window.alert = function () {};
    window.sendAdData = function () {};
    window.canRunAds = true;
    window.isAdBlockActive = false;
    window.adBlockDetected = false;
    window.adblock = false;

    try {
      if (window.googletag && window.googletag.destroySlots) window.googletag.destroySlots();
    } catch (e) {}
    window.googletag = {
      cmd: { push: function () {} },
      defineOutOfPageSlot: function () { return null; },
      defineSlot: function () { return { addService: function () { return this; } }; },
      display: function () {},
      destroySlots: function () {},
      pubads: function () {
        return {
          enableSingleRequest: function () {},
          collapseEmptyDivs: function () {},
          addEventListener: function () {}
        };
      },
      enableServices: function () {},
      enums: { OutOfPageFormat: { REWARDED: 1 } }
    };
    window.adsbygoogle = { loaded: true, push: function () {} };
  }

  function injectMainEngine(speed, speedKey) {
    var payload = '(' + installMainEngine.toString() + ')(' + JSON.stringify(speed) + ',' + JSON.stringify(speedKey) + ');';
    try {
      var target = document.head || document.documentElement;
      if (target) {
        var s = document.createElement('script');
        s.textContent = payload;
        target.prepend(s);
        s.remove();
        if (document.documentElement && document.documentElement.dataset.t3xSpeed) return;
      }
    } catch (e) {}
    try {
      if (typeof unsafeWindow !== 'undefined') unsafeWindow.eval(payload);
    } catch (e) {}
  }

  if (isRememberedSafelink()) {
    injectMainEngine(DEFAULT_SPEED, SPEED_KEY);
  }

  // ─── DETECTION PATTERNS ──────────────────────────────────────────────────────
  var SCROLL_SAFE_TEXTS = [
    "TAB SCROLL DOWN", "TAP SCROLL DOWN", "SCROLL DOWN AND CLICK CONTINUE",
    "SCROLL DOWN AND CLICK", "SCROLL DOWN TO GET LINK", "SCROLL DOWN TO CONTINUE",
    "CLICK TO SCROLL", "TAP TO SCROLL", "SCROLL TO LINK", "SCROLL FOR LINK"
  ];
  var SCROLL_TEXTS = SCROLL_SAFE_TEXTS.concat(["SCROLL DOWN"]);

  var CONT_SAFE_TEXTS = [
    "CLICK HERE TO CONTINUE", "TAP HERE TO CONTINUE", "CONTINUE TO LINK",
    "CONTINUE TO DESTINATION", "PROCEED TO LINK", "CLICK TO CONTINUE",
    "TAP TO CONTINUE", "CLICK TO PROCEED", "PROCEED NOW"
  ];
  var CONT_TEXTS = CONT_SAFE_TEXTS.concat(["NEXT STEP", "NEXT PAGE", "PROCEED", "LANJUTKAN", "LANJUT", "CONTINUAR", "CONTINUE"]);

  // Non-CAPTCHA Blogger/WP template button labels (real CAPTCHAs are paused by hasCaptcha)
  var ROBOT_TEXTS = ["I'M NOT ROBOT", "I AM NOT ROBOT", "IM NOT ROBOT", "NOT A ROBOT", "SAYA BUKAN ROBOT"];

  var DUAL_TEXTS = [
    "DUAL TAP", "DOUBLE TAP", "DOUBLE CLICK", "TAP 2X", "2X TAP", "TAP 2 TIMES",
    "KLIK 2X", "KLIK 2X UNTUK MELANJUTKAN", "KLIK 1X", "CLICK 2X TO CONTINUE",
    "CLICK 2X", "CLICK 2 TIMES", "2X CLICK", "TAP TWICE", "CLICK TWICE",
    "GENERATE DOWNLOAD LINK", "CREATE DOWNLOAD LINK", "GENERATE FINAL LINK", "GENERATE LINK"
  ];

  var DL_TEXTS = ["LINK DOWNLOAD", "DOWNLOAD LINK", "GET DOWNLOAD LINK", "DIRECT DOWNLOAD", "FAST DOWNLOAD", "DOWNLOAD FILE", "DOWNLOAD NOW"];

  var NEXT_SAFE_TEXTS = [
    "GO TO LINK - CLICK OPEN", "GO TO LINK", "GO TO DESTINATION",
    "MENUJU LINK", "BUKA LINK", "TAKE ME THERE", "UNLOCK LINK",
    "OBTENER ENLACE", "IR AL ENLACE", "IR AL LINK", "VER ENLACE"
  ];
  var NEXT_TEXTS = NEXT_SAFE_TEXTS.concat(["CLICK OPEN", "GET LINK", "OPEN LINK", "VISIT LINK", "GET URL"]);

  var CLOSE_TEXTS = ["CLOSE", "CLOSE AD", "SKIP", "SKIP AD", "TUTUP", "X", "\u00D7"];

  var SAFELINK_IDS = [
    'ce-time', 'link1s-time', 'tp-time', 'ce-wait1', 'startCountdownBtn',
    'btn6', 'btn7', 'cross-snp2', 'tp-snp2', 'rtg-snp2', 'rtg',
    'generate-btn', 'generatelink', 'gotolink', 'yuidea', 'btn-robot', 'notrobot',
    'wpsafe-generate', 'wpsafe-link', 'wpsafe-second-post-data',
    'go-link', 'getlink', 'getlink1', 'get-link', 'final-link', 'j-next', 'j-next-form'
  ];
  var SAFELINK_SELECTORS = [
    '.generate-img', '.generate-link', '.safelink-btn', '.btn-safelink',
    '.btn-robot', '.klik2x', '.get-link', 'a.get-link', '.wpsafe-link',
    '#generate-btn', '#generatelink', '#gotolink', '#yuidea',
    '#wpsafe-generate', '#wpsafe-link', '#wpsafe-second-post-data', 'input[name="newwpsafelink"]',
    '#rtg-snp2', 'form#rtg', '#getlink1', '#j-next', 'form#j-next-form',
    '#go-link', '#getlink', '#get-link', '#final-link'
  ].join(', ');

  var VERIFY_STEP_IDS = ['startCountdownBtn', 'btn6', 'verifyBtn', 'btn-verify', 'verify'];
  var CONTINUE_STEP_IDS = [
    'btn7', 'cross-snp2', 'tp-snp2', 'rtg-snp2', 'gotolink', 'showlink',
    'go-link', 'getlink1', 'j-next', 'btn-continue', 'continueBtn', 'skip-btn', 'skip_btn'
  ];
  var STEP_FORM_IDS = ['rtg', 'j-next-form'];
  var FINAL_LINK_SELECTORS = [
    'a.get-link', 'button.get-link', '.get-link a', 'a#getlink', 'a#getlink1', 'a#get-link', 'a#get_link', 'a.getlink',
    '#wpsafe-link a', '#wpsafe-link button', '.wpsafe-link a', 'a.wpsafe-link',
    'a#final-link', 'a#go-link', 'button#final-link', 'button#go-link'
  ].join(', ');

  // Multi-word safelink image patterns (avoids false positives on normal web app assets)
  var ROBOT_IMG_WORDS = ['im-not-robot', 'im_not_robot', 'imnotrobot', 'not-a-robot', 'not_a_robot', 'not-robot', 'not_robot', 'notrobot', 'bukan-robot', 'bukan_robot'];
  var KLIK_IMG_WORDS  = ['klik-2x', 'klik_2x', 'klik2x', 'click-2x', 'click_2x', 'generate-link', 'generate_link', 'generatelink', 'dual-tap', 'dual_tap', 'gotolink'];
  var DL_IMG_WORDS    = ['link-download', 'link_download', 'linkdownload', 'download-link', 'download_link', 'btn-download'];
  var EXCLUDE_WORDS   = ['logo', 'avatar', 'icon', 'social', 'share', 'thumb', 'badge', 'adsense', 'doubleclick', 'googlesyndication'];

  var AD_NODE_SELECTOR = [
    '[id^="div-gpt-ad"]', '[id^="google_ads"]', '[id^="aswift"]',
    '#adOverlay', '#blocks-code', '#gcont', '#ggd-container', '#gads', '#overcn', '#block-cont-1', '#loading-container',
    'ins.adsbygoogle', '.adsbygoogle', '[data-ad-slot]', '[data-ad-client]',
    'iframe[id^="google_ads"]', 'iframe[name^="google_ads"]', 'iframe[id^="aswift"]',
    'iframe[src*="doubleclick"]', 'iframe[src*="googlesyndication"]', 'iframe[src*="safeframe"]',
    'div[id^="google_rewarded"]'
  ].join(',');

  var CAPTCHA_SELECTORS = [
    'iframe[src*="recaptcha"]', 'iframe[src*="hcaptcha"]',
    'iframe[src*="challenges.cloudflare.com"]', 'iframe[src*="arkoselabs"]',
    'iframe[src*="funcaptcha"]', 'iframe[title*="challenge" i]',
    '.cf-turnstile', '.g-recaptcha', '.h-captcha', 'altcha-widget',
    '#challenge-form', '#cf-please-wait', '#captchaShortlink', '[data-sitekey]'
  ].join(',');

  var OVERLAY_HINT_SELECTOR = 'body > div, body > section, body > aside, body > a, [id*="overlay" i], [class*="overlay" i], [id*="modal" i], [class*="modal" i], [id*="popup" i], [class*="popup" i], [id*="vignette" i], [class*="vignette" i], [id*="adblock" i], [class*="adblock" i]';

  var cachedShadowRoots = [];
  var lastShadowScanAt = 0;

  function refreshShadowRoots(force) {
    var now = Date.now();
    if (!force && now - lastShadowScanAt < 2000) return cachedShadowRoots;
    lastShadowScanAt = now;
    var roots = [];
    try {
      var all = document.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        if (all[i].shadowRoot) roots.push(all[i].shadowRoot);
      }
    } catch (e) {}
    cachedShadowRoots = roots;
    return roots;
  }

  function queryAllDeep(selector) {
    var res = Array.prototype.slice.call(document.querySelectorAll(selector));
    var roots = refreshShadowRoots(false);
    for (var i = 0; i < roots.length; i++) {
      try {
        var sub = roots[i].querySelectorAll(selector);
        for (var j = 0; j < sub.length; j++) res.push(sub[j]);
      } catch (e) {}
    }
    return res;
  }

  function matchesAny(str, words) {
    var s = (str || '').toLowerCase();
    for (var i = 0; i < words.length; i++) {
      if (s.indexOf(words[i]) !== -1) return true;
    }
    return false;
  }

  function isVis(el) {
    if (!el) return false;
    var st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function isHrefReady(hrefAttr) {
    if (!hrefAttr) return false;
    var h = String(hrefAttr).trim().toLowerCase();
    return !!h && h !== '#' && h.indexOf('javascript:') !== 0;
  }

  function getDataHref(el) {
    if (!el || !el.getAttribute) return '';
    var attrs = ['data-href', 'data-url', 'data-link'];
    for (var i = 0; i < attrs.length; i++) {
      var v = el.getAttribute(attrs[i]);
      if (isHrefReady(v) && /^https?:\/\//i.test(v.trim())) return v.trim();
    }
    return '';
  }

  function isButtonEnabled(el, requireRealHrefForAnchor) {
    if (!el || !isVis(el)) return false;
    if (el.disabled || el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
    if (getComputedStyle(el).pointerEvents === 'none') return false;
    var txt = (el.textContent || el.value || '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (/PLEASE\s*WAIT|GETTING\s*LINK|TUNGGU|GENERATING/.test(txt)) return false;
    if (requireRealHrefForAnchor && el.tagName === 'A' && !el.hasAttribute('onclick')) {
      return isHrefReady(el.getAttribute('href')) || !!getDataHref(el);
    }
    return true;
  }

  function getImgMeta(img) {
    var p = img.parentElement;
    var gp = p ? p.parentElement : null;
    return [
      img.src, img.alt, img.title, img.id, img.className,
      p ? p.id : '', p ? p.className : '', p ? p.getAttribute('href') : '', p ? p.getAttribute('onclick') : '',
      gp ? gp.id : '', gp ? gp.className : ''
    ].join(' ');
  }

  function isExcludedNode(el) {
    return !!(el.closest && el.closest('#__t3x_hud, header, nav, footer, ins, [id^="div-gpt-ad"], [id^="google_ads"], [id^="aswift"]'));
  }

  function isExcludedImg(img, meta) {
    if (isExcludedNode(img)) return true;
    return matchesAny(meta, EXCLUDE_WORDS);
  }

  function isButtonShapedClickableImg(img) {
    if (!isVis(img)) return false;
    var r = img.getBoundingClientRect();
    if (r.width < 110 || r.width > 450 || r.height < 22 || r.height > 85) return false;
    if (r.width / r.height < 2.3) return false;
    var p = img.parentElement;
    var curImg = getComputedStyle(img).cursor;
    var curParent = p ? getComputedStyle(p).cursor : '';
    var clickableWrapper = !!(img.closest && img.closest('a, button, [onclick], [role="button"]'));
    return clickableWrapper || curImg === 'pointer' || curParent === 'pointer' || img.hasAttribute('onclick');
  }

  function findImgTarget(words, allowShapeFallback, skipSet) {
    var imgs = queryAllDeep('img');
    var shapeCandidate = null;
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (!isVis(img)) continue;
      if (skipSet && skipSet.has(img)) continue;
      var meta = getImgMeta(img);
      if (isExcludedImg(img, meta)) continue;

      if (words && matchesAny(meta, words)) {
        return img;
      }
      if (allowShapeFallback && !shapeCandidate && isButtonShapedClickableImg(img)) {
        shapeCandidate = img;
      }
    }
    return shapeCandidate;
  }

  function findButtonByTexts(textList, requireInteractive, skipSet, excludeTexts) {
    var selector = requireInteractive
      ? 'button,a,input[type="button"],input[type="submit"],[role="button"],[onclick]'
      : 'button,a,input[type="button"],input[type="submit"],[role="button"],[onclick],div,span,p,label,img';
    var els = queryAllDeep(selector);
    var best = null;

    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.id === '__t3x_hud' || isExcludedNode(el)) continue;
      if (skipSet && skipSet.has(el)) continue;
      if (el.children && el.children.length > 4) continue;

      var raw = el.tagName === 'IMG' ? (el.alt || el.title || '') : (el.value || el.textContent || '');
      var txt = raw.toUpperCase().replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 60) continue;

      if (excludeTexts) {
        var blocked = false;
        for (var x = 0; x < excludeTexts.length; x++) {
          if (txt.indexOf(excludeTexts[x]) !== -1) { blocked = true; break; }
        }
        if (blocked) continue;
      }

      var matched = false;
      for (var j = 0; j < textList.length; j++) {
        if (txt.indexOf(textList[j]) !== -1) {
          matched = true;
          break;
        }
      }
      if (!matched || !isVis(el)) continue;

      if (!best) {
        best = el;
      } else {
        var isInteractive = /^(BUTTON|A|INPUT)$/.test(el.tagName) || el.hasAttribute('onclick') || el.getAttribute('role') === 'button';
        var bestInteractive = /^(BUTTON|A|INPUT)$/.test(best.tagName) || best.hasAttribute('onclick') || best.getAttribute('role') === 'button';
        if ((isInteractive && !bestInteractive) || (best.contains && best.contains(el))) {
          best = el;
        }
      }
    }
    return best;
  }

  function findFirstVisibleById(ids, skipSet, requireEnabled) {
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el || (skipSet && skipSet.has(el))) continue;
      if (requireEnabled ? isButtonEnabled(el, false) : isVis(el)) {
        return { el: el, id: ids[i] };
      }
    }
    return null;
  }

  function isBlogSafelinkEnv() {
    return !!document.querySelector('img[src*="blogger.googleusercontent.com"], img[src*="bp.blogspot.com"], link[href*="wp-content"], .post-body, .entry-content');
  }

  function pageHasSafelinkContext() {
    if (document.querySelector(SAFELINK_SELECTORS)) return true;
    for (var i = 0; i < SAFELINK_IDS.length; i++) {
      if (document.getElementById(SAFELINK_IDS[i])) return true;
    }
    if (
      findButtonByTexts(SCROLL_SAFE_TEXTS, false) ||
      findButtonByTexts(CONT_SAFE_TEXTS, false) ||
      findButtonByTexts(ROBOT_TEXTS, false) ||
      findButtonByTexts(DUAL_TEXTS, false) ||
      findButtonByTexts(DL_TEXTS, false) ||
      findButtonByTexts(NEXT_SAFE_TEXTS, false) ||
      findButtonByTexts(['YOUR LINK IS ALMOST READY', 'CLICK IMAGE WAIT'], false)
    ) {
      return true;
    }
    if (
      findImgTarget(ROBOT_IMG_WORDS, false) ||
      findImgTarget(KLIK_IMG_WORDS, false) ||
      findImgTarget(DL_IMG_WORDS, false)
    ) {
      return true;
    }

    var bodySnippet = document.body ? document.body.innerHTML.slice(0, 60000) : '';
    if (isBlogSafelinkEnv() && /safelink|vipshort|dual\s*tap|go\s*to\s*link|klik\s*2x|not\s*robot|tab\s*scroll\s*down|link\s*download/i.test(bodySnippet)) {
      if (findImgTarget(null, true)) return true;
    }

    return false;
  }

  // ─── UI + AUTO-HELPER ────────────────────────────────────────────────────────
  function startHelper() {
    if (document.getElementById('__t3x_hud') || isBlockedSite()) return;

    try { localStorage.setItem(SITE_KEY, '1'); } catch (e) {}
    injectMainEngine(DEFAULT_SPEED, SPEED_KEY);

    var baseTitle = document.title || 'Safelink';
    var activeSpeed = DEFAULT_SPEED;
    try {
      var raw = localStorage.getItem(SPEED_KEY);
      if (raw && Number(raw) >= 1) activeSpeed = Number(raw);
    } catch (e) {}

    try { document.cookie = 'adcadg=1;path=/;max-age=3600'; } catch (e) {}

    var style = document.createElement('style');
    style.textContent = [
      '#gcont,#adOverlay,#ggd-container,#gads,#overcn,#block-cont-1,#loading-container,#blocks-code,#blockcont,#contntblock,#continue1,#bottmtxt,.ad-container,.code-block-2,.gAd,.gCn,[id^="div-gpt-ad"],[id^="google_ads"],[id^="aswift"],ins.adsbygoogle,.adsbygoogle,[data-ad-slot],[data-ad-client],iframe[id^="google_ads"],iframe[name^="google_ads"],iframe[id^="aswift"],iframe[src*="doubleclick"],iframe[src*="googlesyndication"],iframe[src*="safeframe"],div[id^="google_rewarded"]{display:none!important;visibility:hidden!important;height:0!important;min-height:0!important;pointer-events:none!important;}',
      '#ce-wait1,#btn6,#btn7,#btn1,#startCountdownBtn,.get-link,a.get-link,#wpsafe-link{filter:none!important;pointer-events:auto!important;opacity:1!important;}',
      '#__t3x_hud{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);padding:8px 12px;border-radius:12px;background:#0f172a;color:#f8fafc;border:1px solid #334155;box-shadow:0 10px 28px rgba(0,0,0,0.45);font:600 13px/1.3 system-ui,-apple-system,sans-serif;box-sizing:border-box;}',
      '#__t3x_dot{width:8px;height:8px;border-radius:999px;background:#38bdf8;flex-shrink:0;transition:background-color 0.2s ease-out;}',
      '#__t3x_hud[data-tone="warn"] #__t3x_dot{background:#f59e0b;}',
      '#__t3x_hud[data-tone="ok"] #__t3x_dot{background:#10b981;}',
      '#__t3x_status{color:#38bdf8;white-space:nowrap;}',
      '#__t3x_hud[data-tone="warn"] #__t3x_status{color:#fbbf24;}',
      '#__t3x_hud[data-tone="ok"] #__t3x_status{color:#34d399;}',
      '.__t3x_pills{display:inline-flex;gap:4px;align-items:center;}',
      '.__t3x_btn{appearance:none;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;padding:4px 9px;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;transition:transform 0.12s ease-out,background-color 0.15s ease-out,border-color 0.15s ease-out;}',
      '.__t3x_btn:active{transform:scale(0.96);}',
      '.__t3x_btn:focus-visible{outline:2px solid #38bdf8;outline-offset:2px;}',
      '.__t3x_btn[aria-pressed="true"]{background:#0284c7;border-color:#38bdf8;color:#fff;}',
      '.__t3x_ctrl{background:#334155;color:#cbd5e1;padding:4px 8px;}',
      '@media (prefers-reduced-motion:reduce){.__t3x_btn,#__t3x_dot{transition:none;}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);

    var hud = document.createElement('div');
    hud.id = '__t3x_hud';
    hud.dataset.tone = 'info';
    hud.setAttribute('role', 'region');
    hud.setAttribute('aria-label', 'Safelink helper controls');

    var dotEl = document.createElement('span');
    dotEl.id = '__t3x_dot';
    dotEl.setAttribute('aria-hidden', 'true');

    var statusEl = document.createElement('span');
    statusEl.id = '__t3x_status';
    statusEl.textContent = 'Helper Ready';

    var pills = document.createElement('span');
    pills.className = '__t3x_pills';

    [1, 1.5, 2, 3].forEach(function (spd) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = '__t3x_btn';
      btn.textContent = spd + 'x';
      btn.dataset.spd = String(spd);
      btn.setAttribute('aria-pressed', spd === activeSpeed ? 'true' : 'false');
      btn.addEventListener('click', function () {
        try {
          var uw = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
          if (typeof uw.__t3xSetSpeed === 'function') {
            uw.__t3xSetSpeed(spd);
          } else {
            uw.document.dispatchEvent(new uw.CustomEvent('__t3x_set_speed', { detail: spd }));
          }
        } catch (e) {
          document.dispatchEvent(new CustomEvent('__t3x_set_speed', { detail: spd }));
        }
        pills.querySelectorAll('button[data-spd]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
      });
      pills.appendChild(btn);
    });

    var paused = false;
    var pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = '__t3x_btn __t3x_ctrl';
    pauseBtn.textContent = '\u23F8';
    pauseBtn.title = 'Pause/Resume auto-clicking (Alt+P)';
    pauseBtn.setAttribute('aria-label', 'Pause or resume auto-clicking');
    pauseBtn.setAttribute('aria-pressed', 'false');
    function togglePause() {
      paused = !paused;
      pauseBtn.textContent = paused ? '\u25B6' : '\u23F8';
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      setStatus(paused ? 'Paused (Alt+P)' : 'Resumed', paused ? 'warn' : 'info');
    }
    pauseBtn.addEventListener('click', togglePause);
    pills.appendChild(pauseBtn);

    function onHotKey(e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && String(e.key).toLowerCase() === 'p') {
        e.preventDefault();
        togglePause();
      }
    }
    document.addEventListener('keydown', onHotKey, true);

    var disableBtn = document.createElement('button');
    disableBtn.type = 'button';
    disableBtn.className = '__t3x_btn __t3x_ctrl';
    disableBtn.textContent = '\u2715';
    disableBtn.title = 'Disable helper on this site';
    disableBtn.setAttribute('aria-label', 'Disable helper on this site');
    pills.appendChild(disableBtn);

    hud.appendChild(dotEl);
    hud.appendChild(statusEl);
    hud.appendChild(pills);
    (document.body || document.documentElement).appendChild(hud);

    function setStatus(msg, tone) {
      statusEl.textContent = msg;
      hud.dataset.tone = tone || 'info';
      document.title = '[' + msg + '] ' + baseTitle;
    }

    function killAds(scanPrompts) {
      try {
        var uw = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
        if (uw.googletag && uw.googletag.destroySlots) uw.googletag.destroySlots();
      } catch (e) {}

      document.querySelectorAll(AD_NODE_SELECTOR).forEach(function (el) {
        if (el.id !== '__t3x_hud') el.remove();
      });

      if (!scanPrompts) return;
      var promptEls = document.querySelectorAll('div, span, p, b, strong, font, h1, h2, h3, h4');
      for (var i = 0; i < promptEls.length; i++) {
        var pe = promptEls[i];
        if (pe.id === '__t3x_hud' || (pe.closest && pe.closest('#__t3x_hud'))) continue;
        var t = (pe.textContent || '').replace(/\s+/g, ' ').trim();
        if (t.length > 0 && t.length <= 80 && /CLICK\s*(THE\s*)?IMAGE.*WAIT|WAIT\s*\d+\s*SECOND.*BACK/i.test(t)) {
          if (!pe.querySelector('#ce-wait1, #btn6, #btn7, #btn1, #startCountdownBtn, .get-link')) {
            pe.style.setProperty('display', 'none', 'important');
          }
        }
      }
    }

    killAds(true);

    // Pause automation immediately when real CAPTCHA / anti-bot challenges appear
    function hasCaptcha() {
      var els = queryAllDeep(CAPTCHA_SELECTORS);
      for (var i = 0; i < els.length; i++) {
        if (isVis(els[i])) return true;
      }
      var humanChallenge = findButtonByTexts(['VERIFY YOU ARE HUMAN', 'VERIFY THAT YOU ARE A HUMAN'], false);
      return !!(humanChallenge && isVis(humanChallenge));
    }

    function getClickTarget(el) {
      if (!el) return el;
      var wrapper = el.closest ? el.closest('a, button, [onclick], [role="button"]') : null;
      if (wrapper) return wrapper;
      if (/^(DIV|SPAN|P|LABEL)$/.test(el.tagName)) {
        var inner = el.querySelector('a, button, input[type="button"], input[type="submit"]');
        if (inner) return inner;
      }
      return el;
    }

    function triggerRealClick(el, sendDblClick) {
      var target = getClickTarget(el);
      var b1 = document.getElementById('btn1');
      if (b1) b1.target = '_self';

      var anchor = target.closest ? target.closest('a') : null;
      if (anchor) anchor.target = '_self';
      var form = target.closest ? target.closest('form') : null;
      if (form) form.target = '_self';
      target.removeAttribute('target');

      ['mousedown', 'mouseup', 'click'].forEach(function (type) {
        try {
          target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
        } catch (e) {}
      });
      try { target.click(); } catch (e) {}

      if (sendDblClick) {
        setTimeout(function () {
          ['mousedown', 'mouseup', 'click'].forEach(function (type) {
            try {
              target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
            } catch (e) {}
          });
          try { target.click(); } catch (e) {}
          try {
            target.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, view: window }));
          } catch (e) {}
        }, 120);

        setTimeout(function () {
          if (document.body && document.body.contains(target) && isVis(target)) {
            try { target.click(); } catch (e) {}
          }
        }, 900);
      }
    }

    var clicked = Object.create(null);
    var clickedNodes = new WeakSet();
    var lastActionAt = 0;

    function markClicked(el) {
      if (!el) return;
      clickedNodes.add(el);
      var t = getClickTarget(el);
      if (t) clickedNodes.add(t);
    }

    function triggerStep(el, opts) {
      opts = opts || {};
      if (!el || (opts.key && clicked[opts.key])) return false;
      if (clickedNodes.has(el)) return false;

      if (opts.key) clicked[opts.key] = true;
      markClicked(el);
      lastActionAt = Date.now();
      setStatus(opts.label || 'Clicking...', opts.allowNav ? 'ok' : 'info');
      el.scrollIntoView({ behavior: 'auto', block: 'center' });

      if (opts.allowNav) document.dispatchEvent(new CustomEvent('__t3x_allow_nav'));
      triggerRealClick(el, !!opts.dblClick);

      if (opts.allowNav && !opts.dblClick) {
        var anchor = el.closest ? el.closest('a') : null;
        var b1 = document.getElementById('btn1');
        var fallbackHref =
          (anchor && isHrefReady(anchor.getAttribute('href')) ? anchor.href : '') ||
          getDataHref(el) ||
          getDataHref(anchor) ||
          (el.id === 'btn7' && b1 && isHrefReady(b1.getAttribute('href')) ? b1.href : '');
        if (fallbackHref) setTimeout(function () { window.location.href = fallbackHref; }, 700);
      }
      return true;
    }

    function isSafeOverlayToClose(el) {
      if (!el || el === document.body || el === document.documentElement || el.id === '__t3x_hud') return false;
      if (el.contains && el.contains(hud)) return false;
      if (el.querySelector('#__t3x_hud, #startCountdownBtn, #btn6, #btn7, #btn1, #ce-time, #tp-time, #link1s-time, .get-link, #wpsafe-link')) return false;
      if (el.querySelector(CAPTCHA_SELECTORS)) return false;
      return true;
    }

    function neutralizeOverlayNode(ov) {
      ov.style.setProperty('display', 'none', 'important');
      ov.style.setProperty('pointer-events', 'none', 'important');
      if (document.body) document.body.style.overflow = '';
      if (document.documentElement) document.documentElement.style.overflow = '';
    }

    function closeAdOverlays() {
      var explicit = document.querySelectorAll('#dismiss-button, [id*="dismiss-button"], [aria-label="Close ad" i]');
      for (var i = 0; i < explicit.length; i++) {
        var btn = explicit[i];
        if (isVis(btn) && !clickedNodes.has(btn)) {
          markClicked(btn);
          triggerRealClick(btn, false);
          return true;
        }
      }

      var vw = window.innerWidth || 1000;
      var vh = window.innerHeight || 700;
      var candidates = document.querySelectorAll(OVERLAY_HINT_SELECTOR);
      for (var j = 0; j < candidates.length; j++) {
        var ov = candidates[j];
        if (!ov || !isSafeOverlayToClose(ov)) continue;
        var st = getComputedStyle(ov);
        if (st.display === 'none' || st.visibility === 'hidden' || st.pointerEvents === 'none') continue;
        if (st.position !== 'fixed') continue;
        var z = Number(st.zIndex) || 0;
        if (z < 500) continue;
        var rect = ov.getBoundingClientRect();
        if (rect.width < vw * 0.5 || rect.height < vh * 0.45) continue;

        // Neutralize transparent / opacity:0 full-screen clickjacking popunder shields
        var isTransparentClickjack =
          rect.width >= vw * 0.65 &&
          rect.height >= vh * 0.65 &&
          (st.opacity === '0' || st.backgroundColor === 'rgba(0, 0, 0, 0)' || st.backgroundColor === 'transparent') &&
          (ov.textContent || '').trim().length === 0;
        if (isTransparentClickjack) {
          neutralizeOverlayNode(ov);
          return true;
        }

        if (st.opacity === '0' || z < 900) continue;

        // Dismiss anti-adblock overlays
        var ovMeta = (ov.id + ' ' + ov.className).toLowerCase();
        if (/adblock/.test(ovMeta) || /adblock\s*detect|disable\s*adblock/i.test((ov.textContent || '').slice(0, 200))) {
          neutralizeOverlayNode(ov);
          return true;
        }

        var inner = ov.querySelectorAll('button, a, span, div, [role="button"]');
        for (var k = 0; k < inner.length; k++) {
          var c = inner[k];
          if (!isVis(c)) continue;
          var txt = (c.textContent || c.getAttribute('aria-label') || '').toUpperCase().replace(/\s+/g, ' ').trim();
          if (!txt || txt.length > 12 || CLOSE_TEXTS.indexOf(txt) === -1) continue;

          var isExternalTrap = c.tagName === 'A' && isHrefReady(c.getAttribute('href'));
          if (!isExternalTrap && !clickedNodes.has(c)) {
            markClicked(c);
            triggerRealClick(c, false);
          }
          setTimeout(function (targetOv) {
            if (targetOv && isVis(targetOv)) neutralizeOverlayNode(targetOv);
          }, isExternalTrap ? 0 : 150, ov);
          return true;
        }

        if (ov.querySelector('ins.adsbygoogle, [id^="div-gpt-ad"], [id^="aswift"], iframe[src*="doubleclick"], iframe[src*="googlesyndication"], iframe[src*="safeframe"]')) {
          neutralizeOverlayNode(ov);
          return true;
        }
      }
      return false;
    }

    function readTimerText() {
      var tEl =
        document.getElementById('ce-time') ||
        document.getElementById('link1s-time') ||
        document.getElementById('tp-time') ||
        document.getElementById('timer') ||
        document.getElementById('countdown');
      if (!tEl) {
        var cd = document.querySelector('[id*="countdown"], [class*="countdown"], .timer span');
        if (cd && (!cd.children || cd.children.length <= 1)) tEl = cd;
      }
      if (!tEl) return null;
      if (tEl.id === 'tp-time') tEl.style.display = 'inline-block';
      var raw = (tEl.textContent || '').replace(/\s+/g, ' ').trim();
      if (!raw || raw.length > 20 || !/\d/.test(raw)) return null;
      return raw;
    }

    var shapeRobotDone = false;
    var shapeKlikDone = false;
    var klikDone = false;
    var tooEarlyRetryTimer = null;
    var allowShapeFallback = KNOWN_HOSTS.test(location.hostname) || isBlogSafelinkEnv();
    var tickCount = 0;

    var iv = setInterval(function () {
      tickCount++;
      var doHeavyScan = tickCount % 3 === 1;

      killAds(doHeavyScan);
      if (doHeavyScan) closeAdOverlays();

      if (paused) return;

      if (hasCaptcha()) {
        setStatus('CAPTCHA — solve manually', 'warn');
        return;
      }

      // Recover cleanly on "Too early" pages with a standard 10s reload (only once)
      if (!tooEarlyRetryTimer && /too early/i.test(document.title || '')) {
        var secsLeft = 10;
        setStatus('Too early — reloading in ' + secsLeft + 's', 'warn');
        tooEarlyRetryTimer = setInterval(function () {
          if (paused) return;
          secsLeft--;
          if (secsLeft <= 0) {
            clearInterval(tooEarlyRetryTimer);
            location.reload();
          } else {
            setStatus('Too early — reloading in ' + secsLeft + 's', 'warn');
          }
        }, 1000);
        return;
      }
      if (tooEarlyRetryTimer) return;

      var waitBox = document.getElementById('ce-wait1');
      if (waitBox && !isVis(waitBox)) waitBox.style.display = 'block';

      if (Date.now() - lastActionAt < 500) return;

      // 0. Scroll / Reveal buttons (bare "SCROLL DOWN" requires an actual interactive button/link)
      var scrollEl =
        findButtonByTexts(SCROLL_SAFE_TEXTS, false, clickedNodes) ||
        findButtonByTexts(SCROLL_TEXTS, true, clickedNodes);
      if (scrollEl && isVis(scrollEl) && triggerStep(scrollEl, { label: 'Clicking Scroll Down...' })) return;

      // 1. Non-CAPTCHA Blogger/WP template robot button
      var explicitRobot =
        findButtonByTexts(ROBOT_TEXTS, false, clickedNodes) ||
        document.getElementById('btn-robot') ||
        document.getElementById('notrobot') ||
        document.getElementById('human-btn') ||
        document.querySelector('.btn-robot') ||
        findImgTarget(ROBOT_IMG_WORDS, false, clickedNodes);
      if (explicitRobot && isVis(explicitRobot) && triggerStep(explicitRobot, { label: "Clicking I'M NOT ROBOT..." })) return;

      // 2. Dual Tap / Klik 2x / Generate Link (checked BEFORE Go To Link)
      var explicitDual =
        findButtonByTexts(DUAL_TEXTS, false, clickedNodes) ||
        document.getElementById('generate-btn') ||
        document.getElementById('generatelink') ||
        document.getElementById('btn-generate') ||
        document.getElementById('wpsafe-generate') ||
        document.querySelector('.generate-img, .generate-link, .safelink-btn, .klik2x') ||
        findImgTarget(KLIK_IMG_WORDS, false, clickedNodes);
      if (explicitDual && isButtonEnabled(explicitDual, false)) {
        klikDone = true;
        if (triggerStep(explicitDual, { label: 'Dual-tapping button...', allowNav: true, dblClick: true })) return;
      }

      // 3. Explicit Download Link buttons (text or img)
      var dlEl =
        findButtonByTexts(DL_TEXTS, false, clickedNodes) ||
        findImgTarget(DL_IMG_WORDS, false, clickedNodes);
      if (dlEl && isButtonEnabled(dlEl, false) && triggerStep(dlEl, { label: 'Clicking Download Link...', allowNav: true })) return;

      // 4. Final destination selectors (AdLinkFly .get-link / WP Safelink #wpsafe-link a / #getlink)
      var finalMatches = queryAllDeep(FINAL_LINK_SELECTORS);
      for (var fi = 0; fi < finalMatches.length; fi++) {
        var finalEl = finalMatches[fi];
        if (!clickedNodes.has(finalEl) && isButtonEnabled(finalEl, true)) {
          triggerStep(finalEl, { key: 'final_selector_' + fi, label: 'Opening Get Link...', allowNav: true });
          return;
        }
      }

      // 5. Explicit "GO TO LINK - CLICK OPEN" / "GO TO LINK" / "OPEN LINK"
      var nextEl =
        findButtonByTexts(NEXT_SAFE_TEXTS, false, clickedNodes, DUAL_TEXTS) ||
        findButtonByTexts(NEXT_TEXTS, true, clickedNodes, DUAL_TEXTS);
      if (nextEl && isButtonEnabled(nextEl, false) && triggerStep(nextEl, { label: 'Clicking Go To Link...', allowNav: true })) return;

      // 6. Standard named Verify & Continue IDs (pipefitter.in / VPLink / AroLink / WP Safelink)
      var verifyHit = findFirstVisibleById(VERIFY_STEP_IDS, clickedNodes, true);
      if (verifyHit && triggerStep(verifyHit.el, { key: verifyHit.id, label: 'Verifying...' })) return;

      var contHit = findFirstVisibleById(CONTINUE_STEP_IDS, clickedNodes, true);
      if (contHit) {
        triggerStep(contHit.el, { key: contHit.id, label: 'Next...', allowNav: true });
        return;
      }

      var b1 = document.getElementById('btn1');
      if (b1 && !clickedNodes.has(b1) && isButtonEnabled(b1, true)) {
        triggerStep(b1, { key: 'btn1', label: 'Next...', allowNav: true });
        return;
      }

      // 6b. Named step forms (e.g., sarkariresultus #rtg / shrinkme #j-next-form) when no CAPTCHA inside
      for (var sfi = 0; sfi < STEP_FORM_IDS.length; sfi++) {
        var sf = document.getElementById(STEP_FORM_IDS[sfi]);
        if (sf && sf.tagName === 'FORM' && !clickedNodes.has(sf) && !sf.querySelector(CAPTCHA_SELECTORS)) {
          clickedNodes.add(sf);
          lastActionAt = Date.now();
          sf.target = '_self';
          setStatus('Submitting step form...', 'ok');
          document.dispatchEvent(new CustomEvent('__t3x_allow_nav'));
          try {
            sf.submit();
          } catch (e) {}
          return;
        }
      }

      // 7. Generic "Click here to continue" / "Continue" (bare "Continue" requires interactive button/link)
      var contBtn =
        findButtonByTexts(CONT_SAFE_TEXTS, false, clickedNodes) ||
        findButtonByTexts(CONT_TEXTS, true, clickedNodes);
      if (contBtn && isButtonEnabled(contBtn, false) && triggerStep(contBtn, { label: 'Clicking Continue...', allowNav: true })) return;

      // 8. Fallback for textless button-shaped <img>s on blog/known safelink pages
      if (allowShapeFallback && !shapeRobotDone) {
        var shapeRobot = findImgTarget(null, true, clickedNodes);
        if (shapeRobot && isVis(shapeRobot)) {
          shapeRobotDone = true;
          if (triggerStep(shapeRobot, { label: 'Clicking button image...' })) return;
        }
      }
      if (allowShapeFallback && !shapeKlikDone) {
        var shapeKlik = findImgTarget(null, true, clickedNodes);
        if (shapeKlik && isVis(shapeKlik)) {
          shapeKlikDone = true;
          klikDone = true;
          if (triggerStep(shapeKlik, { label: 'Dual-tapping button image...', allowNav: true, dblClick: true })) return;
        }
      }

      // 9. Post-dual-tap unlocked anchor fallback
      if (klikDone) {
        var linkEl = document.querySelector('a[href][class*="btn"],a[href][id*="link"],a[href][class*="download"],a[href][class*="get"],a[href][class*="go"]');
        if (linkEl && !clickedNodes.has(linkEl) && isButtonEnabled(linkEl, true)) {
          triggerStep(linkEl, { key: 'final_link', label: 'Opening link...', allowNav: true });
          return;
        }
      }

      // 10. Live countdown readout
      var secs = readTimerText();
      if (secs !== null) {
        setStatus('Ads Removed | Timer: ' + secs + (/s$/i.test(secs) ? '' : 's'));
      }
    }, 400);

    disableBtn.addEventListener('click', function () {
      clearInterval(iv);
      if (tooEarlyRetryTimer) clearInterval(tooEarlyRetryTimer);
      document.removeEventListener('keydown', onHotKey, true);
      try {
        localStorage.setItem(BLOCK_KEY, '1');
        localStorage.removeItem(SITE_KEY);
      } catch (e) {}
      document.title = baseTitle;
      hud.remove();
      style.remove();
    });
  }

  var activeProbe = null;

  function bootOnReady() {
    if (isBlockedSite() || document.getElementById('__t3x_hud')) return;
    if (isRememberedSafelink() || pageHasSafelinkContext()) {
      if (activeProbe) {
        clearTimeout(activeProbe);
        activeProbe = null;
      }
      startHelper();
      return;
    }
    if (activeProbe) return;
    var checks = 0;
    function scheduleProbe() {
      var delay = checks < 6 ? 500 : 1000;
      activeProbe = setTimeout(function () {
        activeProbe = null;
        checks++;
        if (isBlockedSite() || document.getElementById('__t3x_hud')) return;
        if (pageHasSafelinkContext()) {
          startHelper();
        } else if (checks < 18) {
          scheduleProbe();
        }
      }, delay);
    }
    scheduleProbe();
  }

  window.addEventListener('popstate', bootOnReady);
  window.addEventListener('hashchange', bootOnReady);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootOnReady);
  } else {
    bootOnReady();
  }
})();
