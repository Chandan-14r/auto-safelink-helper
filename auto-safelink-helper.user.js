// ==UserScript==
// @name         Auto Safelink Helper
// @namespace    https://github.com/Chandan-14r/auto-safelink-helper
// @version      2.15
// @description  Strict safelink-only auto-helper: cleans ad overlays, keeps timers active in background tabs, and auto-clicks safelink buttons with 1x default speed.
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
  var SPEED_KEY = '__t3x_spd_v28';
  var SITE_KEY = '__t3x_site_v215';
  var BLOCK_KEY = '__t3x_block';
  var KNOWN_HOSTS = /(^|\.)(pipefitter\.in|sarkariresultus\.com|vipshort\.(link|in|net)|viplink\.(in|net)|short\.vip|shrinkme\.io|gplinks\.co|shortzy\.net|financeyogi\.net|arolink\.in|vplink\.in)$/i;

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
      origSetTimeout.call(window, function () { allowNav = false; }, 800);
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

  // ─── DETECTION HELPERS ───────────────────────────────────────────────────────
  var SCROLL_TEXTS    = ["TAB SCROLL DOWN", "TAP SCROLL DOWN", "SCROLL DOWN AND CLICK"];
  var CONT_SAFE_TEXTS = ["CLICK HERE TO CONTINUE", "TAP HERE TO CONTINUE", "CONTINUE TO LINK"];
  var CONT_TEXTS      = ["CLICK HERE TO CONTINUE", "TAP HERE TO CONTINUE", "CONTINUE TO LINK", "CONTINUE"];
  var ROBOT_TEXTS     = ["I'M NOT ROBOT", "I AM NOT ROBOT", "IM NOT ROBOT", "NOT A ROBOT", "SAYA BUKAN ROBOT"];
  var DUAL_TEXTS      = ["DUAL TAP", "DOUBLE TAP", "DOUBLE CLICK", "TAP 2X", "2X TAP", "KLIK 2X", "KLIK 1X", "GENERATE LINK", "CLICK 2X", "CLICK 2 TIMES"];
  var DL_TEXTS        = ["LINK DOWNLOAD", "DOWNLOAD LINK"];
  var NEXT_SAFE_TEXTS = ["GO TO LINK - CLICK OPEN", "GO TO LINK", "MENUJU LINK", "BUKA LINK"];
  var NEXT_TEXTS      = ["GO TO LINK - CLICK OPEN", "GO TO LINK", "CLICK OPEN", "GET LINK", "MENUJU LINK", "BUKA LINK", "OPEN LINK", "VISIT LINK"];
  var CLOSE_TEXTS     = ["CLOSE", "CLOSE AD", "SKIP", "SKIP AD", "TUTUP", "X", "\u00D7"];
  var SAFELINK_IDS = [
    'ce-time', 'link1s-time', 'tp-time', 'ce-wait1', 'startCountdownBtn',
    'btn6', 'btn7', 'cross-snp2', 'tp-snp2',
    'generate-btn', 'generatelink', 'gotolink', 'yuidea', 'btn-robot', 'notrobot'
  ];
  var SAFELINK_SELECTORS = '.generate-img, .safelink-btn, .btn-safelink, .btn-robot, .klik2x, .get-link, a.get-link, #generate-btn, #generatelink, #gotolink, #yuidea';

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

  function isButtonEnabled(el, requireRealHrefForAnchor) {
    if (!el || !isVis(el)) return false;
    if (el.disabled || el.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
    if (getComputedStyle(el).pointerEvents === 'none') return false;
    var txt = (el.textContent || el.value || '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (/PLEASE\s*WAIT|GETTING\s*LINK|TUNGGU/.test(txt)) return false;
    if (requireRealHrefForAnchor && el.tagName === 'A' && !el.hasAttribute('onclick')) {
      return isHrefReady(el.getAttribute('href'));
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

  function isExcludedImg(img, meta) {
    if (img.closest && img.closest('#__t3x_hud, header, nav, footer, ins, [id*="div-gpt-ad"], [id^="google_ads"], [id^="aswift"]')) return true;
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
    var imgs = document.querySelectorAll('img');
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
    var els = document.querySelectorAll(selector);
    var best = null;

    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.id === '__t3x_hud' || (el.closest && el.closest('#__t3x_hud, ins, [id^="div-gpt-ad"], [id^="google_ads"], [id^="aswift"]'))) continue;
      if (skipSet && skipSet.has(el)) continue;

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

  function isBlogSafelinkEnv() {
    return !!document.querySelector('img[src*="blogger.googleusercontent.com"], img[src*="bp.blogspot.com"], link[href*="wp-content"], .post-body, .entry-content');
  }

  function pageHasSafelinkContext() {
    if (document.querySelector(SAFELINK_SELECTORS)) return true;
    for (var i = 0; i < SAFELINK_IDS.length; i++) {
      if (document.getElementById(SAFELINK_IDS[i])) return true;
    }
    if (
      findButtonByTexts(SCROLL_TEXTS, false) ||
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
      '#ce-wait1,#btn6,#btn7,#btn1,#startCountdownBtn,.get-link,a.get-link{filter:none!important;pointer-events:auto!important;opacity:1!important;}',
      '#__t3x_hud{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);padding:8px 12px;border-radius:12px;background:#0f172a;color:#f8fafc;border:1px solid #334155;box-shadow:0 10px 28px rgba(0,0,0,0.45);font:600 13px/1.3 system-ui,-apple-system,sans-serif;box-sizing:border-box;}',
      '#__t3x_status{color:#38bdf8;white-space:nowrap;}',
      '.__t3x_pills{display:inline-flex;gap:4px;align-items:center;}',
      '.__t3x_btn{appearance:none;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;padding:4px 9px;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer;transition:transform 0.12s ease-out,background-color 0.15s ease-out,border-color 0.15s ease-out;}',
      '.__t3x_btn:active{transform:scale(0.96);}',
      '.__t3x_btn:focus-visible{outline:2px solid #38bdf8;outline-offset:2px;}',
      '.__t3x_btn[aria-pressed="true"]{background:#0284c7;border-color:#38bdf8;color:#fff;}',
      '.__t3x_off{background:#334155;color:#cbd5e1;padding:4px 8px;}',
      '@media (prefers-reduced-motion:reduce){.__t3x_btn{transition:none;}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);

    var hud = document.createElement('div');
    hud.id = '__t3x_hud';
    hud.setAttribute('role', 'region');
    hud.setAttribute('aria-label', 'Safelink helper controls');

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
      btn.dataset.spd = String(spd);
      pills.appendChild(btn);
    });

    var disableBtn = document.createElement('button');
    disableBtn.type = 'button';
    disableBtn.className = '__t3x_btn __t3x_off';
    disableBtn.textContent = '\u2715';
    disableBtn.title = 'Disable helper on this site';
    disableBtn.setAttribute('aria-label', 'Disable helper on this site');
    pills.appendChild(disableBtn);

    hud.appendChild(statusEl);
    hud.appendChild(pills);
    (document.body || document.documentElement).appendChild(hud);

    function killAds() {
      try {
        var uw = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
        if (uw.googletag && uw.googletag.destroySlots) uw.googletag.destroySlots();
      } catch (e) {}

      document.querySelectorAll(AD_NODE_SELECTOR).forEach(function (el) {
        if (el.id !== '__t3x_hud') el.remove();
      });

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

    killAds();

    function hasCaptcha() {
      var sels = ['iframe[src*="recaptcha"]','iframe[src*="hcaptcha"]','iframe[src*="challenges.cloudflare.com"]','.cf-turnstile','.g-recaptcha','.h-captcha'];
      for (var i = 0; i < sels.length; i++) {
        var el = document.querySelector(sels[i]);
        if (el && isVis(el)) return true;
      }
      return false;
    }

    function setStatus(msg) {
      statusEl.textContent = msg;
      document.title = '[' + msg + '] ' + baseTitle;
    }

    function getClickTarget(el) {
      if (!el) return el;
      var wrapper = el.closest ? el.closest('a, button, [onclick], [role="button"]') : null;
      return wrapper || el;
    }

    function triggerRealClick(el, sendDblClick) {
      var target = getClickTarget(el);
      var b1 = document.getElementById('btn1');
      if (b1) b1.target = '_self';
      var anchor = target.closest ? target.closest('a') : null;
      if (anchor) anchor.target = '_self';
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

    function markClicked(el) {
      if (!el) return;
      clickedNodes.add(el);
      var t = getClickTarget(el);
      if (t) clickedNodes.add(t);
    }

    function clickOnce(el, key, label, isContinue) {
      if (!el || (key && clicked[key])) return false;
      if (key) clicked[key] = true;
      markClicked(el);
      setStatus(label);
      el.scrollIntoView({ behavior: 'auto', block: 'center' });
      if (isContinue) document.dispatchEvent(new CustomEvent('__t3x_allow_nav'));
      triggerRealClick(el, false);
      if (isContinue) {
        var anchor = el.closest ? el.closest('a') : null;
        var b1 = document.getElementById('btn1');
        var fallbackHref =
          (anchor && isHrefReady(anchor.getAttribute('href')) ? anchor.href : '') ||
          (el.id === 'btn7' && b1 && isHrefReady(b1.getAttribute('href')) ? b1.href : '');
        if (fallbackHref) setTimeout(function () { window.location.href = fallbackHref; }, 700);
      }
      return true;
    }

    function isSafeOverlayToClose(el) {
      if (!el || el === document.body || el === document.documentElement || el.id === '__t3x_hud') return false;
      if (el.contains && el.contains(hud)) return false;
      if (el.querySelector('#__t3x_hud, #startCountdownBtn, #btn6, #btn7, #btn1, #ce-time, #tp-time, #link1s-time, .get-link')) return false;
      if (el.querySelector('iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare.com"], .cf-turnstile, .g-recaptcha')) return false;
      return true;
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
      var divs = document.querySelectorAll('div, section, aside');
      for (var j = 0; j < divs.length; j++) {
        var ov = divs[j];
        if (!isVis(ov) || !isSafeOverlayToClose(ov)) continue;
        var st = getComputedStyle(ov);
        if (st.position !== 'fixed') continue;
        var z = Number(st.zIndex) || 0;
        if (z < 900) continue;
        var rect = ov.getBoundingClientRect();
        if (rect.width < vw * 0.5 || rect.height < vh * 0.45) continue;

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
            if (targetOv && isVis(targetOv)) {
              targetOv.style.setProperty('display', 'none', 'important');
              if (document.body) document.body.style.overflow = '';
              if (document.documentElement) document.documentElement.style.overflow = '';
            }
          }, isExternalTrap ? 0 : 150, ov);
          return true;
        }

        if (ov.querySelector('ins.adsbygoogle, [id^="div-gpt-ad"], [id^="aswift"], iframe[src*="doubleclick"], iframe[src*="googlesyndication"], iframe[src*="safeframe"]')) {
          ov.style.setProperty('display', 'none', 'important');
          if (document.body) document.body.style.overflow = '';
          if (document.documentElement) document.documentElement.style.overflow = '';
          return true;
        }
      }
      return false;
    }

    var shapeRobotDone = false;
    var shapeKlikDone = false;
    var klikDone = false;
    var allowShapeFallback = KNOWN_HOSTS.test(location.hostname) || isBlogSafelinkEnv();

    var iv = setInterval(function () {
      if (hasCaptcha()) {
        setStatus('CAPTCHA — solve manually');
        return;
      }

      killAds();
      closeAdOverlays();

      var scrollEl = findButtonByTexts(SCROLL_TEXTS, false, clickedNodes);
      if (scrollEl && isVis(scrollEl)) {
        markClicked(scrollEl);
        setStatus('Clicking Tab Scroll Down...');
        scrollEl.scrollIntoView({ behavior: 'auto', block: 'center' });
        triggerRealClick(scrollEl, false);
        return;
      }

      var explicitRobot =
        findButtonByTexts(ROBOT_TEXTS, false, clickedNodes) ||
        document.getElementById('btn-robot') ||
        document.getElementById('notrobot') ||
        document.querySelector('.btn-robot') ||
        findImgTarget(ROBOT_IMG_WORDS, false, clickedNodes);

      if (explicitRobot && isVis(explicitRobot) && !clickedNodes.has(explicitRobot)) {
        markClicked(explicitRobot);
        setStatus("Clicking I'M NOT ROBOT...");
        explicitRobot.scrollIntoView({ behavior: 'auto', block: 'center' });
        triggerRealClick(explicitRobot, false);
        return;
      }

      var explicitDual =
        findButtonByTexts(DUAL_TEXTS, false, clickedNodes) ||
        document.getElementById('generate-btn') ||
        document.getElementById('generatelink') ||
        document.querySelector('.generate-img, .safelink-btn, .klik2x') ||
        findImgTarget(KLIK_IMG_WORDS, false, clickedNodes);

      if (explicitDual && isVis(explicitDual) && !clickedNodes.has(explicitDual)) {
        klikDone = true;
        markClicked(explicitDual);
        setStatus('Dual-tapping button...');
        explicitDual.scrollIntoView({ behavior: 'auto', block: 'center' });
        document.dispatchEvent(new CustomEvent('__t3x_allow_nav'));
        triggerRealClick(explicitDual, true);
        return;
      }

      var dlEl =
        findButtonByTexts(DL_TEXTS, false, clickedNodes) ||
        findImgTarget(DL_IMG_WORDS, false, clickedNodes);
      if (dlEl && isVis(dlEl) && !clickedNodes.has(dlEl)) {
        clickOnce(dlEl, null, 'Clicking LINK DOWNLOAD...', true);
        return;
      }

      var adLinkEl = document.querySelector('a.get-link, button.get-link, .get-link');
      if (adLinkEl && !clickedNodes.has(adLinkEl) && isButtonEnabled(adLinkEl, true)) {
        clearInterval(iv);
        clickOnce(adLinkEl, 'get_link', 'Opening Get Link...', true);
        return;
      }

      var nextEl = findButtonByTexts(NEXT_TEXTS, false, clickedNodes, DUAL_TEXTS);
      if (nextEl && !clickedNodes.has(nextEl) && isButtonEnabled(nextEl, false)) {
        clickOnce(nextEl, null, 'Clicking Go To Link...', true);
        return;
      }

      if (allowShapeFallback && !shapeRobotDone) {
        var shapeRobot = findImgTarget(null, true, clickedNodes);
        if (shapeRobot && isVis(shapeRobot)) {
          shapeRobotDone = true;
          markClicked(shapeRobot);
          setStatus('Clicking button image...');
          shapeRobot.scrollIntoView({ behavior: 'auto', block: 'center' });
          triggerRealClick(shapeRobot, false);
          return;
        }
      }
      if (allowShapeFallback && !shapeKlikDone) {
        var shapeKlik = findImgTarget(null, true, clickedNodes);
        if (shapeKlik && isVis(shapeKlik)) {
          shapeKlikDone = true;
          klikDone = true;
          markClicked(shapeKlik);
          setStatus('Dual-tapping button image...');
          shapeKlik.scrollIntoView({ behavior: 'auto', block: 'center' });
          document.dispatchEvent(new CustomEvent('__t3x_allow_nav'));
          triggerRealClick(shapeKlik, true);
          return;
        }
      }

      var waitBox = document.getElementById('ce-wait1');
      if (waitBox && !isVis(waitBox)) waitBox.style.display = 'block';

      var sBtn = document.getElementById('startCountdownBtn');
      if (isVis(sBtn) && !sBtn.disabled && clickOnce(sBtn, 'start', 'Starting timer...', false)) return;

      var vBtn = document.getElementById('btn6');
      if (isVis(vBtn) && clickOnce(vBtn, 'btn6', 'Verify...', false)) return;

      var contIds = ['btn7', 'cross-snp2', 'tp-snp2', 'gotolink', 'showlink'];
      for (var i = 0; i < contIds.length; i++) {
        var cBtn = document.getElementById(contIds[i]);
        if (isVis(cBtn) && !clickedNodes.has(cBtn)) {
          clearInterval(iv);
          clickOnce(cBtn, contIds[i], 'Next...', true);
          return;
        }
      }

      var b1 = document.getElementById('btn1');
      if (isVis(b1) && !clickedNodes.has(b1) && isHrefReady(b1.getAttribute('href'))) {
        clearInterval(iv);
        clickOnce(b1, 'btn1', 'Next...', true);
        return;
      }

      var contBtn = findButtonByTexts(CONT_TEXTS, false, clickedNodes);
      if (contBtn && !clickedNodes.has(contBtn) && isButtonEnabled(contBtn, false)) {
        clickOnce(contBtn, null, 'Clicking Continue...', true);
        return;
      }

      if (klikDone) {
        var linkEl = document.querySelector('a[href][class*="btn"],a[href][id*="link"],a[href][class*="download"],a[href][class*="get"]');
        if (linkEl && !clickedNodes.has(linkEl) && isButtonEnabled(linkEl, true)) {
          clearInterval(iv);
          clickOnce(linkEl, 'final_link', 'Opening link...', true);
          return;
        }
      }

      var tEl =
        document.getElementById('ce-time') ||
        document.getElementById('link1s-time') ||
        document.getElementById('tp-time') ||
        document.getElementById('timer');
      if (tEl) {
        if (tEl.id === 'tp-time') tEl.style.display = 'inline-block';
        setStatus('Ads Removed | Timer: ' + tEl.textContent.trim() + 's');
      }
    }, 400);

    disableBtn.addEventListener('click', function () {
      clearInterval(iv);
      try {
        localStorage.setItem(BLOCK_KEY, '1');
        localStorage.removeItem(SITE_KEY);
      } catch (e) {}
      document.title = baseTitle;
      hud.remove();
      style.remove();
    });
  }

  function bootOnReady() {
    if (isBlockedSite()) return;
    if (isRememberedSafelink() || pageHasSafelinkContext()) {
      startHelper();
      return;
    }
    var checks = 0;
    var probe = setInterval(function () {
      checks++;
      if (isBlockedSite()) {
        clearInterval(probe);
        return;
      }
      if (pageHasSafelinkContext()) {
        clearInterval(probe);
        startHelper();
      } else if (checks >= 15) {
        clearInterval(probe);
      }
    }, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootOnReady);
  } else {
    bootOnReady();
  }
})();
