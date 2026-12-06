# 04. Testing, traceability and security review

This document covers Task 6. Every acceptance criterion in `docs/01-requirements.md` is linked to at
least one test case, and every test case is linked to a recorded result. Automated tests live in
`tests/`. The run before the agentic review is saved in `evidence/test-logs/iteration-2-run.txt`, and the run
after the review fixes in `evidence/test-logs/iteration-2-review-run.txt`.

## 1. Test approach

| Level | Tool | What it covers |
|---|---|---|
| Static checks | `tools/check.mjs` (Node, no dependencies) | Translation key parity, empty values, placeholders, forbidden files, internal links and anchors, `lang`/charset/title, inline scripts and handlers, GPA leaks, encrypted file validity |
| End-to-end | Playwright 1.65.2 | Navigation, language switching, form, encrypted page, responsive layout, keyboard, 404, theme, content pages |
| Accessibility | @axe-core/playwright 4.14.1 (WCAG 2.0/2.1 A and AA rules) | Every page, each language, light and dark theme, plus unlocked and error states |
| Cross-browser | Playwright projects `chrome` (installed Google Chrome 158), `firefox`, `webkit` | Tests tagged `@cross` run in all three engines |
| Phone emulation | Playwright project `iphone` (built-in iPhone 17 profile: WebKit, 402 x 874 screen, touch, mobile user agent) | Tests tagged `@iphone` (TC-26). This is emulation, not a real device and not a person |
| Manual | Another person, scenario in section 5 | Real use of the site by someone who did not build it |
| Live | Manual checks on the public URL (section 6) | HTTPS, redirect, headers, encoding and mobile layout on InfinityFree |

Test environment for automated runs: Windows 11, Node 24.13.1, local server `tools/serve.mjs` on
port 8181 that sends the same security headers as `.htaccess`. The build uses the fake example GPA
data and the development password, so no real data appears in test logs or screenshots.

How to run:

```
npm test                                  # build, start the server, run all projects
npx playwright test --project=chrome      # one browser only
npx playwright test --project=iphone      # emulated iPhone 17 (TC-26)
npm run screenshots                       # only the screenshot set
npm run check -- --allow-placeholders     # static checks during development
npm run check                             # release checks (no placeholders, real encrypted data)
```

## 2. Test cases and results

Result of the latest run (iteration 3, after the redesign, 6 December 2026): **149 passed,
0 failed** (Chrome 88, Firefox 25, WebKit 25, screenshot generation 7, emulated iPhone 17 4). Log:
`evidence/test-logs/iteration-3-run.txt`. Static checks: passed in release mode after rebuilding with the real data.

| TC | Description | Type | Spec / tool | Browsers | Result |
|---|---|---|---|---|---|
| TC-01 | Every menu item opens its page in each language; Home shows name, headline, intro and navigation above the fold; plans and section links present | Auto | `navigation.spec.mjs` | C, F, W | Pass |
| TC-02 | Language switcher keeps the current page (6 pages x 3 languages) | Auto | `i18n.spec.mjs` | C, F, W | Pass |
| TC-03 | `lang`, translated `<title>` and description, four `hreflang` links, UTF-8; Kazakh letters rendered as text; root language detection (browser `ru` to `/ru/`, unsupported to `/kk/`, stored choice wins, no-JS root shows three buttons) | Auto | `i18n.spec.mjs` | C | Pass |
| TC-04 | No missing translation keys or empty values; placeholders reported | Auto | `check.mjs` (run inside TC-14) | n/a | Pass (dev mode); release mode fails until real data is added, as designed |
| TC-05 | No horizontal scrolling at 375, 768 and 1440 px on all 18 pages | Auto | `responsive.spec.mjs` | C, F, W | Pass |
| TC-06 | Every internal link and asset returns 200 | Auto | `navigation.spec.mjs` | C | Pass |
| TC-07 | Empty form, invalid e-mail and short message give field errors in the page language; focus moves to the first invalid field; error clears after correction | Auto | `form.spec.mjs` | C, F, W | Pass |
| TC-08 | Valid form builds a `mailto:` link with recipient, translated subject and message | Auto | `form.spec.mjs` | C | Pass |
| TC-09 | axe-core: no serious or critical violations on every page, 3 languages x 2 themes, plus unlocked page, form errors, root language chooser and 404 | Auto | `a11y.spec.mjs` | C | Pass |
| TC-10 | First Tab stop is the skip link and Enter moves to main content; every control reachable by Tab with a visible outline of at least 2 px | Auto | `a11y.spec.mjs` | C, F, W (see note 1) | Pass |
| TC-11 | Without the password no GPA value is in the page, scripts or network responses | Auto | `progress.spec.mjs` | C | Pass |
| TC-12 | Wrong password gives a generic error in the page language; empty password asks for input | Auto | `progress.spec.mjs` | C, F, W | Pass |
| TC-13 | Correct password shows the chart and the table; Lock and reload hide the data again; password field is cleared | Auto | `progress.spec.mjs` | C, F, W | Pass |
| TC-14 | Raw GPA files and the password never reach `dist/`; `check.mjs` passes | Auto | `progress.spec.mjs` | n/a | Pass |
| TC-15 | Tampered ciphertext is rejected (AES-GCM integrity); salt, IV and ciphertext differ on every encryption; 600 000 PBKDF2 iterations | Auto | `progress.spec.mjs` | C | Pass |
| TC-16 | Unknown URL returns status 404 and a page in three languages with links to each Home page | Auto | `navigation.spec.mjs` | C, F, W | Pass |
| TC-17 | Cross-browser run of all `@cross` tests | Auto | Playwright projects | C, F, W | Pass |
| TC-18 | Live site: HTTPS, HTTP redirect, security headers, encoding, mobile layout, automated suite on the public URL | Manual + auto | Section 6 | C, owner's phone | Pass, with host limitations L-1 to L-4 |
| TC-19 | Manual test with another person (five tasks) | Manual | Section 5 | Tester's iPhone 17 | Pass (all five tasks, about 7 minutes, no problems reported) |
| TC-20 | Education timeline and subjects per semester with descriptions and credits; full curriculum of every semester with credit totals (240 in four years); project cards with technologies and safe external links; three labelled activity sections | Auto | `content.spec.mjs` | C | Pass |
| TC-21 | No GPA value appears on any public page | Auto | `content.spec.mjs` | C | Pass |
| TC-22 | No Content-Security-Policy violations or script errors on any page | Auto | `a11y.spec.mjs` | C | Pass |
| TC-23 | Public pages and navigation work with JavaScript disabled; missing encrypted file shows a load error; without WebCrypto (plain HTTP) the progress page explains why | Auto | `responsive.spec.mjs`, `progress.spec.mjs` | C | Pass |
| TC-24 | Study-path building: floor buttons and drawing select a semester and stay in sync; one panel shown at a time; arrow keys move between floors; with JavaScript the 3D model is shown and dragging turns it without selecting a floor; statuses match the plan (built, scaffolding, outline); without JavaScript the flat drawing is shown instead of the 3D model and all panels are listed | Auto | `content.spec.mjs` | C, F, W | Pass |
| TC-25 | Projects: each card opens an architecture drawing with the right number of components and connections, the owner's part marked, and a text alternative; opened drawings pass axe; phones get a tall version of each drawing, wider screens the wide one. Activities: milestones in time order with their status | Auto | `content.spec.mjs` | C, F, W | Pass |
| TC-26 | Emulated iPhone 17: every page in every language shows its heading, has no horizontal scroll and loads all assets; a scripted run of the five TC-19 tasks with taps (menu, education with schools and the 3D model, a floor's curriculum, language switch to Projects, each architecture drawing in its tall phone version without sideways scrolling, a hobby and an achievement, form with a wrong and then a correct e-mail, privacy link in the footer). Screenshots in `evidence/screenshots/iphone17-emulated-local/` | Auto (emulation) | `iphone.spec.mjs` | iPhone 17 profile (WebKit) | Pass after DEF-20 and DEF-21 |

C = Chrome, F = Firefox, W = WebKit.

Note 1. WebKit, like Safari with default settings, does not move focus to links with the Tab key.
In WebKit the test focuses the skip link directly and then checks that it becomes visible and that
Enter moves to the main content. Buttons and form fields are still reached by Tab in WebKit.

## 3. Traceability: requirement to acceptance criterion to test to result

| FR / NFR | AC | Test cases | Result |
|---|---|---|---|
| FR-01 | AC-01, AC-02 | TC-01 | Pass |
| FR-02 | AC-03 | TC-02, TC-03 | Pass |
| FR-03 | AC-04, AC-05 | TC-03 (root detection) | Pass |
| FR-04 | AC-06 | TC-20, TC-24 | Pass |
| FR-05 | AC-07 | TC-20, TC-21 | Pass |
| FR-06 | AC-08 | TC-20, TC-25, TC-06 | Pass (link targets are placeholders until real project URLs are added; re-check in TC-18) |
| FR-07 | AC-09 | TC-20, TC-25 | Pass |
| FR-09 | AC-10, AC-11 | TC-07, TC-08 | Pass |
| FR-10 | AC-12 | `form.spec.mjs` AC-12 test, TC-26, TC-19 | Pass (auto and manual) |
| FR-11 | AC-13, AC-14, AC-15 | TC-11, TC-12, TC-13, TC-15 | Pass |
| FR-12 | AC-20 | `responsive.spec.mjs` AC-20 test | Pass |
| FR-13 | AC-19 | TC-16 | Pass |
| FR-14 | AC-16, AC-17 | TC-05, AC-16 mobile test, TC-10 | Pass |
| NFR-01 (responsive) | AC-16 | TC-05, TC-18, TC-26 | Pass (real phone: owner, section 6) |
| NFR-03 (accessibility) | AC-17, AC-18 | TC-09, TC-10 | Pass |
| NFR-05 (security, privacy) | AC-13, AC-14 | TC-11, TC-14, TC-15, TC-21, TC-22 | Pass |
| NFR-10 (graceful degradation) | none | TC-23 | Pass locally; on the live host JavaScript is required by InfinityFree (L-1) |
| Translation completeness | AC-03 | TC-04 | Pass (dev mode) |
| Deployment | none | TC-18 | Pass (limitations L-1 to L-4) |

The AC-16 mobile test also checks that the header stays on one row and that the menu button,
theme toggle, language links, navigation links, buttons and footer links are at least 44 px high.

## 4. Defects found and corrected

| ID | Found by | Defect | Correction | Verified by |
|---|---|---|---|---|
| DEF-01 | Visual check of the first AI version | Chart value label "2.87" overlapped the "3.0" axis label | Points are inset by 32 px from the axis (`progress.js`) | Screenshot `mobile-kk-progress-unlocked.png`, TC-13 |
| DEF-02 | Visual check of the first AI version at 375 px | Menu button wrapped to a second header row | Icon-only menu button below 600 px with a visually hidden label; order of header tools changed (`layout.mjs`, `components.css`) | AC-16 mobile test (single row) |
| DEF-03 | Full-page screenshots | Cards with the reveal animation were invisible in full-page screenshots | Tests and screenshots use `prefers-reduced-motion: reduce`, which the CSS already respects; no change to the site | Screenshot set |
| DEF-04 | Writing TC-08 | After a valid submit there was no visible way to open the message if the mail app did not start | Status message now includes a "write by e-mail" link with the same `mailto:` URL | TC-08 |
| DEF-05 | TC-12 (first run) | Empty password showed the browser's untranslated bubble because of `required`; the translated message was never shown | Script sets `noValidate` on the vault form, as the contact form already did | TC-12 |
| DEF-06 | TC-16 and TC-10 (first run) | Test defects, not site defects: an ambiguous `[lang] h1` locator matched the whole document; WebKit Tab behaviour | Locator scoped to `.nf-block`; WebKit branch described in note 1 | TC-16, TC-10 |
| DEF-07 to DEF-18 | Agentic review | Twelve findings R-1 to R-12, for example: real data accepted with the public development password, tests able to copy real GPA into screenshots, touch targets narrower than 44 px, language links without their visible text in the accessible name, silent failure on plain HTTP | See `docs/05-ai-review.md` for each decision and change | Run after review: 131 passed |
| DEF-19 | Owner review after launch | The design looked generic (LinkedIn-like cards, system fonts); the owner expected a more distinctive site | Iteration 3: interactive study-path building, drawing palette, Geologica font, reveal animation removed, project architecture drawings, milestones timeline (`docs/03-design.md` 3.7, DD-06 to DD-08) | TC-24, TC-25, axe in both themes, 142 passed |
| DEF-20 | TC-26 (first run, emulated iPhone 17) | After a wrong e-mail was corrected, the first tap on Send did nothing: the error was cleared only when the field lost focus, so the message disappeared during the tap, the button moved up and the tap missed it | The form also re-checks a field with an error while the visitor types and clears the error as soon as the value is valid (`contact-form.js`) | TC-26, TC-07, TC-08; 149 passed |
| DEF-21 | Owner's check on a real phone (iPhone 16 Pro Max) | An opened architecture drawing kept its desktop width (about 1000 px), so on a phone it had to be scrolled sideways or zoomed out | Each drawing is built in two orientations from the same data: wide for screens of 600 px and more, tall (columns turned into rows) for phones, scaled to the card width; edge labels in the tall version are placed so they do not overlap boxes or the Docker frame (`arch.mjs`, `pages.css`) | TC-25 (checks the visible version), TC-26 (no sideways scroll), screenshots in kk and ru; 149 passed |

## 5. Manual test with another person (TC-19)

The tester has not seen the code. The owner observes and does not help unless the tester is stuck
for more than one minute. The test runs on the tester's own phone or laptop.

Tasks:

1. Open the site and find which university the owner studies at and their major.
2. Switch the site to a different language and return to the Projects page in that language.
3. Find one hobby and one achievement.
4. Send a test message through the contact form. First try with an invalid e-mail address.
5. Find out how the owner uses personal data from the form (privacy statement).

Record form (one row per task):

| Task | Completed (yes / no) | Time (approx.) | Problems observed | Tester's comment |
|---|---|---|---|---|
| 1 | Yes | Not timed per task | None reported | Everything is fine and works |
| 2 | Yes | Not timed per task | None reported | |
| 3 | Yes | Not timed per task | None reported | |
| 4 | Yes | Not timed per task | None reported | |
| 5 | Yes | Not timed per task | None reported | |

Tester: a friend of the owner who has not seen the code and does not study on this course (name
not published). Date: 6 December 2026. Device: the tester's own iPhone 17, on the public site.
All five tasks took about 7 minutes in total.

Result: all tasks completed without problems. The tester's summary was that everything is fine
and works; no confusing places or unclear text were named, so no change to the site followed
from this test. The run was done before the upload with the phone version of the architecture
drawings (DEF-21), which task 2 does not depend on.

Closing questions: What was confusing? Was any text unclear in the language you used? Would you
change anything?

Findings and the changes made because of them are added to section 4.

## 6. Live checks after deployment (TC-18)

Live site: https://swe-tsis.freedev.app/ (InfinityFree free subdomain). Checked on 5 December 2026
with Google Chrome through Playwright (scripted) and by the owner on a phone.

| Check | How | Expected | Result |
|---|---|---|---|
| HTTPS | Open `https://swe-tsis.freedev.app/` | Valid certificate | Pass (InfinityFree's system-wide certificate for free subdomains; custom certificates are not offered for them) |
| Redirect | Open `http://swe-tsis.freedev.app/en/` | Redirect to HTTPS | Pass (307 from the host to `https://…/en/`) |
| Headers | Response headers of `/en/` | CSP, `X-Content-Type-Options`, `X-Frame-Options` | Pass (`.htaccess` headers are applied) |
| Encoding | Open `/kk/` | Kazakh letters display correctly | Pass (screenshots in `evidence/screenshots/live/`) |
| Root language | Open `/` with browser language Russian, then German | `/ru/`, then `/kk/` | Pass |
| 404 | Open `/no-such-page/` | Three-language 404 page with status 404 | Pass |
| Directory listing | Open `/assets/` | No file list | Pass (403) |
| Raw files | Open `/private/gpa.json`, `/.env`, `/.htaccess` | Not served | Pass (404 for `private/`; the host refuses dot-files) |
| Encrypted file | Open `/assets/data/progress.enc.json` | Only ciphertext is served | Pass |
| Automated suite on the live URL | `BASE_URL=https://swe-tsis.freedev.app npx playwright test --project=chrome` | Same results as locally | 83 passed, 5 skipped (need no JavaScript or the dev password, L-1), 0 failed, after the final upload on 6 December 2026. The emulated iPhone 17 project (TC-26) on the live URL: 4 passed, screenshots in `evidence/screenshots/iphone17-emulated-live/` (`evidence/test-logs/live-run.txt`) |
| Encrypted page with the real password | Owner on a phone: wrong password, then the real one, then Lock | Error, then chart and table, then hidden | Pass (owner on a real iPhone 16 Pro Max, 6 December 2026; the password is never given to tools or other people) |
| Mobile | Owner's phone, all pages | No horizontal scroll, menu works | Owner on a real iPhone 16 Pro Max (Safari), about 5 minutes: all pages fine except the architecture drawings, which needed sideways scrolling (DEF-21, fixed; re-check after the next upload). Also passes the automated 375 px run and the emulated iPhone 17 run (TC-26) |

Skipped on the live site, with reasons recorded in the tests:

- TC-13 and the unlocked axe scan: the live data is protected by the owner's private password,
  which tests do not have. Both pass locally on the fake data.
- TC-15: needs the development password; it tests the encryption code, which is identical locally.
- The two "without JavaScript" tests: see limitation L-1.

Differences found on the live host:

- **L-1. JavaScript required on the first visit.** InfinityFree answers the first request with
  its own anti-bot page that sets a cookie with JavaScript and reloads (`?i=1` in the address).
  Without JavaScript a visitor cannot reach the site at all, so NFR-10 (content without
  JavaScript) holds locally but not on this host. This cannot be changed on the free plan.
- **L-2. Non-browser clients are blocked.** `curl` and similar tools get an empty response.
  Live checks therefore use a real browser.
- **L-3. The first response of every new visitor is the host's page.** The real status code
  (for example 404) arrives after the reload; TC-16 reloads once on the live site.
- **L-4. HTTP to HTTPS redirect is 307 from the host** instead of the 301 configured in
  `.htaccess`; the result for visitors is the same.

## 7. Security review

| Area | Risk | Control | Evidence |
|---|---|---|---|
| Transport | Data read or changed in transit | HTTPS on InfinityFree with a free certificate; `.htaccess` redirects HTTP to HTTPS (also when behind a proxy via `X-Forwarded-Proto`) | TC-18 |
| Script injection | Content or form input executed as code | No server code; templates escape every value with `esc()`; browser code uses `textContent` and DOM APIs only; CSP `script-src 'self'; style-src 'self'` with no inline scripts or styles; `check.mjs` fails on inline scripts or `on*` attributes | TC-22, `check.mjs` |
| Input validation | Malformed or abusive form input | Required fields, e-mail format and length limits checked in the browser; the form only opens the visitor's own mail app, so nothing is stored or sent by the site | TC-07, TC-08 |
| Private data | GPA visible to everyone | GPA is not in any public page; the progress data is encrypted with AES-256-GCM, key derived with PBKDF2-SHA256 at 600 000 iterations, random salt and IV per build; only the ciphertext is deployed | TC-11, TC-14, TC-15, TC-21 |
| Wrong password | Information leak through error messages | One generic error for every failure (wrong password, tampered data, invalid structure) | TC-12, TC-15 |
| Secrets in the repository | Password or raw data committed | `.env` and `private/gpa.json` are git-ignored; `check.mjs` fails if they are present in `dist/`; the password is at least 16 characters, may not be the public development password (build and `check.mjs` both refuse it) and is never submitted with the assignment; tests always build from the fake example data, so screenshots and logs cannot contain real values | TC-14, `check.mjs` |
| Brute force on the ciphertext | Offline password guessing | Slow key derivation (600 000 iterations) and a long random password; the data is low-impact (grades only, no identifiers) | Design decision DD-04 |
| Hosting account | Site defaced through the account | Strong unique password and two-factor authentication where offered; credentials are never written in the repository or the report | Owner checklist |
| Third parties | Tracking or supply-chain risk | No analytics, cookies, CDNs, external fonts or runtime packages; development tools only in `devDependencies` | `package.json`, CSP |
| Graceful failure | Broken page when JS, WebCrypto or data is missing | Public pages work without JavaScript; missing or invalid encrypted file, or a browser without WebCrypto, shows a translated message | TC-23 |
| Directory and file exposure | Listing or reading files on the host | `Options -Indexes`; only `dist/` is uploaded | TC-18 |
| Backup and recovery | Loss of the site or source | Source in the GitHub repository and on the owner's computer; the site can be rebuilt with `npm run build` and uploaded again; the private GPA file and password are kept offline by the owner | `docs/03-design.md` storage table |

Residual risks: the encrypted file can be downloaded and attacked offline, so the password must
stay long and private. The free host can inject its own scripts or show interruptions, and HTTPS
depends on the host's certificate. These are listed as limitations in the launch notes.
