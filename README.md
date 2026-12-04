# Auto Safelink Helper

A lightweight Tampermonkey / Violentmonkey userscript that cleans ad overlays on safelink pages, keeps countdown timers active in background tabs, and auto-advances common safelink steps—with **no hidden iframes**, **no external remote scripts**, and **no DevTools traps**.

## Features

- **Strict Safelink Auto-Detection:** Only activates on pages matching known safelink patterns (including SPAs via `popstate`/`hashchange`, and open Shadow DOM components) without interfering with normal web apps.
- **Ad, Anti-AdBlock & Clickjack Cleanup:** Stubs GPT / AdSense ad slots and anti-adblock globals (`canRunAds`, `isAdBlockActive`), strips full-screen ad vignettes (`Close`), transparent clickjack shields, and `"Click Image Wait"` blurs.
- **Background-Tab Keep-Alive:** Overrides `document.hidden` / `visibilityState` and updates the browser tab title with the live countdown so timers keep running while you use other tabs.
- **Multi-Flow Support (v3.4):** Handles `Tab Scroll Down` / scroll-reveal buttons, `I'M NOT ROBOT` (Blogger/WP text & image buttons), `KLIK 2X` / `Dual Tap To "Go To Link"` / `GENERATE LINK`, `LINK DOWNLOAD`, `Click here to continue`, `GO TO LINK - CLICK OPEN`, `Get Link` (AdLinkFly), WP Safelink (`#wpsafe-generate` / `#wpsafe-link` / `newwpsafelink`), `#rtg-snp2` / `form#rtg` / `#getlink1` / `#j-next` / `form#j-next-form`, `data-url`/`data-href` attributes, automatic `"Too early"` 10s reload recovery, and VPLink/AroLink (`#ce-time` / `#link1s-time` / `#tp-time` / `#startCountdownBtn` / `#btn6` / `#btn7`) steps.
- **Mobile-Ready Touch HUD & Events:** Notch/safe-area inset spacing, single-row ellipsis layout for narrow screens, `PointerEvent` (`pointerdown`/`pointerup`) + `MouseEvent` dispatch, `38px+` touch targets (`pointer: coarse`), and tap-highlight/selection suppression.
- **CAPTCHA & Human-Check Safety:** Automatically pauses and alerts you (`CAPTCHA — solve manually`) if a real reCAPTCHA, hCaptcha, Cloudflare Turnstile, Altcha, Arkose, `#captchaShortlink`, or "Verify you are human" challenge appears.
- **Live HUD Controls:** Status indicator dot (`blue` active, `amber` paused/CAPTCHA, `green` opening destination), pause/resume (`⏸` / `▶` or `Alt+P`), and two-tap per-site disable (`✕`).

## Installation

### Desktop (Chrome / Edge / Firefox)

1. Install **Tampermonkey** (or **Violentmonkey**).
2. In Chrome/Edge, open `chrome://extensions/` → **Tampermonkey** → **Details** → enable **Allow user scripts** (required for Chrome Manifest V3).
3. Install [`auto-safelink-helper.user.js`](./auto-safelink-helper.user.js) (click **Raw** on GitHub to prompt installation, or copy-paste into a new userscript).

### Mobile (Android & iOS)

- **Android:** Install **Firefox for Android** + the **Tampermonkey** or **Violentmonkey** add-on (or **Microsoft Edge** for Android with extension support), then open the GitHub **Raw** link for [`auto-safelink-helper.user.js`](./auto-safelink-helper.user.js).
- **iOS / iPadOS:** Install the **Userscripts** Safari extension app (or **Orion Browser**) and add [`auto-safelink-helper.user.js`](./auto-safelink-helper.user.js) from its **Raw** link.

## Disclaimer

This script only interacts with client-side DOM elements and browser timers in your own browser. Server-side countdown timers and CAPTCHA challenges cannot and will not be bypassed. Provided for educational and personal usability purposes under the MIT License.
