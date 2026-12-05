# Agentic review: exact prompt and complete report

- Date: 5 December 2026
- Tool: Claude Code (VS Code extension), sub-agent of type `general-purpose`, started by the main session
- Model: Claude Opus 5.5 (`claude-opus-5-5`), same model as the main session
- Mode: read-only (the agent was told not to change files or run git)
- What it reviewed: the state after the first iteration-2 test run (129 tests passing)

## Prompt sent to the review agent (exact text)

```
You are reviewing a small static personal website project for a university software engineering assignment. Project root: c:\Users\timka\Desktop\SWE2026\tsis (Windows; use the Bash tool with POSIX syntax or the Read/Grep/Glob tools). Do NOT modify any files. Do NOT run git commands. Read-only review.

Read first: AGENTS.md, docs/01-requirements.md (FR/NFR/US/AC IDs), docs/03-design.md, docs/04-testing.md. Then review the source: tools/*.mjs (build, encrypt, check, serve), src/templates/*.mjs, src/scripts/*.js, src/styles/*.css, src/static/.htaccess, content/*.json, tests/*.mjs, playwright.config.mjs.

Context: a Node build script generates static HTML in kk/ru/en into dist/. A private "Academic progress" page holds GPA data encrypted at build time with AES-256-GCM (PBKDF2-SHA256, 600000 iterations) and decrypted in the browser with WebCrypto after the visitor enters a password. Contact form validates client-side then opens mailto. Hosting will be InfinityFree (Apache, .htaccess). Placeholders like ⟦NAME⟧ are intentional until the owner supplies real data; do not report them. Fake example GPA data and the dev password 'demo-password-2026' are intentional for development; do not report them unless they could leak into a release build.

You may run: `node tools/build.mjs`, `node tools/check.mjs --allow-placeholders`, and read files under dist/. Do not run the Playwright suite (it is slow) unless needed to confirm a specific finding.

Review against four lenses:
1. Requirements: does the implementation actually satisfy each AC in docs/01-requirements.md? Any AC that tests claim to cover but do not really verify?
2. Security: crypto usage (encrypt.mjs and progress.js), secret handling, CSP/headers in .htaccess and serve.mjs, path traversal in serve.mjs, XSS, mailto injection, information leaks.
3. Accessibility: semantics, ARIA, focus management, contrast tokens, reduced motion, language attributes.
4. Maintainability: duplication, unclear code, fragile tests, build robustness.

Output: a numbered list of at most 12 concrete findings, most important first. For each: ID (R-1, R-2...), lens, file:line, the problem, a concrete failure scenario or evidence, and a specific suggested change (show a short code snippet where useful). Only report things you have checked in the code; mark anything uncertain as "uncertain". No praise, no general advice.
```

## Complete report returned by the agent (exact text)

## Review findings (read-only; no project files changed)

What I ran: `node tools/build.mjs` (passes, GPA source: example) and `node tools/check.mjs --allow-placeholders` (all passed). I also ran one short headless-Chrome measurement script, kept in the scratchpad, against `tools/serve.mjs` on port 8282. **That dev server is still running.** I tried to stop it and the permission system refused. Please stop the node process running `tools/serve.mjs` on port 8282 yourself.

Note on line numbers: references in tools/*.mjs and tests/*.mjs are line numbers inside each file.

---

**R-1 — Security — tools/encrypt.mjs:57-60 (with :9 and tests/helpers.mjs:23)**
- **Problem:** Real data is accepted with the public dev password. The only rule for real data is `password.length >= 16`, and `demo-password-2026` is 18 characters. That password is written in encrypt.mjs, tests/helpers.mjs and the docs.
- **Evidence:** The tests push the owner towards it. `PASSWORD` in tests/helpers.mjs reads only `process.env` and falls back to the demo password. So if the owner puts the real password in `.env`, TC-13, TC-12 and the screenshot tests fail unless they set `GPA_PASSWORD=demo-password-2026`. check.mjs would then pass, because `source === 'real'`, and the real GPA would be deployed under a publicly known password.
- **Fix:** In encrypt.mjs:
  ```js
  if (isReal && (password.length < 16 || password === DEV_PASSWORD)) throw new Error('...');
  ```
  Also have check.mjs try to decrypt `progress.enc.json` with DEV_PASSWORD and fail if that works while `source === 'real'`.

**R-2 — Security / privacy — tests/screenshots.spec.mjs:19-23, tests/helpers.mjs:20-23, tests/progress.spec.mjs:74**
- **Problem:** Real GPA values can end up in git through the evidence files. helpers.mjs loads `private/gpa.json` whenever it exists. The screenshot test saves the unlocked page to `evidence/screenshots/` (not git-ignored, and committed by design). Failing assertions such as TC-13 `toContainText(v)` and TC-21 print the values into `evidence/test-logs`. That breaks the rule "GPA values must never appear in dist/ or in git".
- **Also:** TC-14 reads the secret with `/GPA_PASSWORD=(.+)/`. `readDotEnv` also accepts `GPA_PASSWORD = "x"`, which this regex does not match, so the check is silently skipped. TC-14 also prefers `.env`, while encrypt.mjs prefers `process.env`.
- **Fix:**
  - Make tests always run on fake data. Add a `GPA_FORCE_EXAMPLE=1` switch to `buildEncryptedProgress`.
  - In `playwright.config.mjs`, set `webServer.env: { PORT, GPA_FORCE_EXAMPLE: '1', GPA_PASSWORD: '' }`.
  - Make helpers.mjs read only `gpa.example.json`.
  - Export `readDotEnv` from encrypt.mjs and use it in TC-14.

**R-3 — Requirements / test gap (AC-18) — tests/a11y.spec.mjs:36**
- **Problem:** The test meant to cover "root and 404" loops over `['/kk/', '/nope/']`. `/kk/` is the Kazakh Home page, which is already scanned. The root language chooser (`dist/index.html`) is never scanned by axe, yet docs/04 TC-09 says it is. It cannot be scanned in a JS context, because `lang-memory.js` redirects `/` straight away.
- **Fix:** Scan `/` in a `browser.newContext({ javaScriptEnabled: false })` context with the same `withTags([...])` as the other scans.

**R-4 — Accessibility / AC-16 — src/styles/components.css:81 (`.lang-switch a`), ~172 (`.footer-links a`); tests/responsive.spec.mjs:42-46**
- **Problem:** AC-16 requires targets of 44 × 44 px, but some are narrower.
- **Evidence:** Measured at 375 px: the language links are 41 / 43 / 42 px wide and the first footer link is 43 px wide. All are 44 px high. The AC-16 test checks only `box.height`, so it passes.
- **Fix:**
  ```css
  .lang-switch a, .footer-links a { min-width: var(--tap); justify-content: center; }
  ```
  Also add `expect(box.width, sel).toBeGreaterThanOrEqual(44)` to the test.

**R-5 — Accessibility (WCAG 2.5.3 Label in Name, level A) — src/templates/layout.mjs:20**
- **Problem:** On the language links the visible text "KK", "RU", "EN" is `aria-hidden`, so the accessible names are only "Қазақша", "Русский", "English". A voice-control user who says "click RU" gets no match.
- **Fix:** Keep the visible text inside the name:
  ```js
  `<span>${short}</span><span class="visually-hidden"> ${langName}</span>`
  ```
  (remove `aria-hidden` from the first span).

**R-6 — Security / NFR-10 — src/scripts/progress.js:7, 57-60**
- **Problem:** `if (!window.crypto || !window.crypto.subtle) return;` exits silently. `crypto.subtle` exists only in secure contexts. Over `http://` the form stays `hidden` and `<noscript>` does not show, because JS is on. This can happen on InfinityFree before SSL is issued (risk R-04), or if the rewrite does not run. The visitor then sees "Enter the password" with no field and no message, which breaks NFR-10.
- **Also:** `isValidBlob` accepts any `iterations >= 100000` with no upper limit. check.mjs requires 600000. A changed blob can lower the cost or freeze the tab.
- **Fix:**
  - Before returning, show a translated message: `status.textContent = d.msgUnsupported` (new key in all three JSON files).
  - Change the bound to `b.iterations >= 600000 && b.iterations <= 5000000`.

**R-7 — Accessibility — src/styles/components.css:327; src/scripts/progress.js:174-176**
- **Problem:** The rule `.vault-status:empty { display: none; }` takes the `role="status"` live region out of the accessibility tree until text is added. Many screen reader and browser pairs do not announce a region that is shown and filled at the same moment (uncertain; depends on the screen reader).
- **Also:** On a wrong password the script only calls `input.select()`. The error is not linked to the field (no `aria-invalid` and no `aria-describedby`), unlike the contact form. A screen reader user may hear nothing after "Unlock" (AC-14).
- **Fix:**
  - Drop the `:empty` rule, or hide the region visually instead of with `display: none`.
  - Give the status an id. On error, run `input.setAttribute('aria-invalid','true'); input.setAttribute('aria-describedby', status.id)`. Clear both on success or Lock.

**R-8 — Maintainability / deployment — src/static/.htaccess:29-37; src/templates/layout.mjs:93-95; src/templates/standalone.mjs:18-21**
- **Problem:** CSS and JS are cached for 7 days, but their URLs never change (`/assets/js/progress.js`, `/assets/css/site.css`). After a redeploy, returning visitors can run old scripts against new HTML for up to a week. For example, a renamed `data-msg-*` attribute would show `undefined` messages, and a changed selector would break the vault.
- **Also (uncertain):** Line 34 targets `application/javascript`. Newer Apache `mime.types` serve `.js` as `text/javascript`, so that rule may never apply.
- **Fix:** In build.mjs, hash each asset and emit `/assets/js/progress.js?v=${sha256(content).slice(0,8)}`. Add `ExpiresByType text/javascript` as well.

**R-9 — Security (dev server) — tools/serve.mjs:22-27, 33, 37**
- **Problem 1, open redirect (confirmed):** The redirect for a folder without a trailing slash puts the decoded path straight into `Location`. `curl http://localhost:8282/%2Fen` returned 301 with `Location: //en/`, a protocol-relative redirect to the host "en".
- **Problem 2, path check (uncertain):** `file.startsWith(DIST)` has no path separator, so `/../dist-old/x` would get through if a sibling folder named `dist*` existed.
- **Problem 3, headers:** docs/04 says the server sends "the same security headers as .htaccess", but `X-Frame-Options` and `Permissions-Policy` are missing.
- **Fix:**
  ```js
  if (file !== DIST && !file.startsWith(DIST + path.sep)) return null;
  if (!decoded.endsWith('/')) return { redirect: '/' + encodeURI(decoded.replace(/^\/+/, '')) + '/' };
  ```
  Add the two missing headers to `HEADERS`.

**R-10 — Requirements / tests that check less than they claim — tests/navigation.spec.mjs:23; tests/form.spec.mjs:51; tests/a11y.spec.mjs:67-72**
- **AC-01:** The test checks `h1`, `.headline` and `.site-header`, but never the introduction. I measured that the intro does fit today (bottom at 545 px of 812, and 540 of 900), but nothing would catch a regression. Add `#about-title + p` to the selector list.
- **AC-11:** The test only asserts `^mailto:` and never checks the recipient. Add `expect(href.split('?')[0]).toBe('mailto:' + profile.email)`.
- **AC-17:** Reachability is measured with `reached.size >= total`, where keys are `outerHTML.slice(0,80)`. The set also includes the `<body` entry, which pads the count by one, so one unreachable control still passes. Elements with the same first 80 characters are counted once. Fix: tag the elements with an index (`el.dataset.k = i`) and compare the sets of reached indexes, excluding body.

**R-11 — Maintainability (duplication and dead code) — tools/build.mjs:21-34, tools/check.mjs:10, tests/helpers.mjs:6-15; layout.mjs:5-6, serve.mjs:22-27, .htaccess:22; layout.mjs:17, 70, 90**
- **Duplication:** `LANGS`, `PAGES` and `url` are defined three times. The CSP is defined three times and has already drifted: serve.mjs and .htaccess carry different header sets.
- **Dead code:** layout.mjs has `pageId === 'notFound'` branches, but the 404 page is rendered by standalone.mjs and never reaches `layout()`.
- **Fix:** Create one `src/site-config.mjs` exporting `LANGS`, `PAGES`, `url`, `CSP` and `SECURITY_HEADERS`. Import it in build, check, serve and tests. Have build.mjs write the CSP line of `.htaccess` from it (or check that it matches). Delete the `notFound` branches.

**R-12 — Accessibility (WCAG 2.4.3 focus order) — src/styles/components.css:115-117**
- **Problem:** Below 960 px, CSS `order` shows brand, language/theme tools, menu button, nav. The DOM order (layout.mjs:23-42) is brand, menu button, nav, tools.
- **Scenario:** A keyboard user on a phone or tablet goes from the brand to the menu button (visually the rightmost item), into the opened nav below, then jumps back up to the language links at the top.
- **Fix:** In `header()`, move `<div class="header-tools">` before the toggle in the DOM. Then drop the `order` rules for mobile, or apply `order` only at `min-width: 960px` to put the nav back between brand and tools on desktop.
