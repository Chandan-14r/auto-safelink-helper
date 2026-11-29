# Auto Safelink Helper

A lightweight Tampermonkey / Violentmonkey userscript that cleans ad overlays on safelink pages, keeps countdown timers active in background tabs, and auto-advances common safelink steps—with **no hidden iframes**, **no external remote scripts**, and **no DevTools traps**.

## Features

- **Strict Safelink Auto-Detection:** Only activates on pages matching known safelink patterns (won't interfere with normal web apps).
- **Ad & Overlay Cleanup:** Stubs GPT / AdSense ad slots, removes popup redirects, dismisses full-screen ad vignettes (`Close`), and clears `"Click Image Wait"` blurs.
- **Background-Tab Keep-Alive:** Overrides `document.hidden` / `visibilityState` and updates the browser tab title with the live countdown so timers keep running while you use other tabs.
- **Multi-Flow Support (v3.0):** Handles `Tab Scroll Down` / scroll-reveal buttons, `I'M NOT ROBOT` (Blogger/WP text & image buttons), `KLIK 2X` / `Dual Tap To "Go To Link"` / `GENERATE LINK`, `LINK DOWNLOAD`, `Click here to continue`, `GO TO LINK - CLICK OPEN`, `Get Link` (AdLinkFly), WP Safelink (`#wpsafe-generate` / `#wpsafe-link`), and VPLink/AroLink (`#ce-time` / `#link1s-time` / `#tp-time` / `#startCountdownBtn` / `#btn6` / `#btn7`) steps.
- **CAPTCHA & Human-Check Safety:** Automatically pauses and alerts you (`CAPTCHA — solve manually`) if a real reCAPTCHA, hCaptcha, Cloudflare Turnstile, Altcha, Arkose, or "Verify you are human" challenge appears.
- **Live HUD Controls:** Switch speed (`1x` default, `1.5x`, `2x`, `3x`), pause/resume auto-clicking (`⏸` / `▶`), or click `✕` to permanently disable the helper on any site.

## Installation (Chrome / Edge with Tampermonkey)

1. Install **Tampermonkey** (or **Violentmonkey**).
2. In Chrome/Edge, open `chrome://extensions/` → **Tampermonkey** → **Details** → enable **Allow user scripts** (required for Chrome Manifest V3).
3. Install [`auto-safelink-helper.user.js`](./auto-safelink-helper.user.js) (click **Raw** on GitHub to prompt Tampermonkey installation, or copy-paste into a new userscript).

## Disclaimer

This script only interacts with client-side DOM elements and browser timers in your own browser. Server-side countdown timers and CAPTCHA challenges cannot and will not be bypassed. Provided for educational and personal usability purposes under the MIT License.
