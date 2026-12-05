# Initial implementation prompt (exact text)

Tool: Claude Code (VS Code extension) · Model: Claude Opus 5.5
Purpose: generate the first usable version of the website from the approved requirements and design.

---

You are implementing the first version of my personal multilingual website for the KBTU Software
Engineering assignment. Work inside the repository folder `tsis/`.

## Context — read these files first
- `docs/01-requirements.md` — scope, exclusions, constraints, FR-01…FR-14, NFR-01…NFR-10, US-01…US-11, AC-01…AC-20, backlog.
- `docs/02-content-privacy.md` — content inventory, public/private/omitted classification, privacy statement text.
- `docs/03-design.md` — sitemap, URL scheme, architecture, components, language switching, storage, encrypted file format, design tokens, design decisions DD-01…DD-05.
- `docs/wireframes/*.svg` — layouts for Home, Education, Academic progress (desktop and mobile).
- `docs/diagrams/*.mmd` — sitemap, sequence diagram of the unlock flow, class diagram of modules.

## Repository map to create
```
tsis/
  package.json            scripts: build, check, serve, test (test may be a stub for now)
  README.md               what it is, requirements, commands, deploy steps
  AGENTS.md               scope, commands, conventions, acceptance criteria summary for AI agents
  LICENSE                 MIT for code; personal texts © owner
  .env.example            GPA_PASSWORD=
  content/kk.json ru.json en.json   all visible strings, identical keys
  content/profile.json    language-neutral data: links, subjects (code, credits, semester), credit totals, projects
  private/gpa.example.json  fake GPA values for development (real private/gpa.json is git-ignored)
  src/templates/*.mjs     layout + home, education, projects, activities, contact, progress, notFound, root
  src/styles/tokens.css base.css components.css pages.css
  src/scripts/theme.js lang-memory.js nav.js contact-form.js reveal.js progress.js
  src/static/.htaccess robots.txt
  src/assets/             favicon.svg, og-image.svg, icons as inline SVG strings or files
  tools/build.mjs encrypt.mjs check.mjs serve.mjs
```

## Hard constraints
1. Static site only. No PHP, no server code, no frameworks, **zero runtime dependencies**; build tools use only Node.js built-ins (Node 24). No npm packages are needed for build/check/serve.
2. Output to `dist/`: `/{lang}/`, `/{lang}/education/`, `/{lang}/projects/`, `/{lang}/activities/`, `/{lang}/contact/`, `/{lang}/progress/` for `kk`, `ru`, `en`, plus `/index.html` (language detection with no-JS fallback buttons), `/404.html`, `/assets/…`, `.htaccess`, `robots.txt`, `sitemap.xml`.
3. Every page: `<meta charset="utf-8">`, correct `<html lang>`, translated `<title>` and meta description, Open Graph tags, `hreflang` alternates (+ `x-default`), skip link, header navigation with `aria-current="page"`, language switcher linking to the same page in other languages, footer with privacy link.
4. All visible text comes from `content/{lang}.json`. Templates are JS functions using template literals; every inserted value goes through an `esc()` HTML-escaping helper. A missing translation key must fail the build.
5. Runtime JS: progressive enhancement only — public content must be fully readable without JS. No inline scripts or inline event handlers (CSP `script-src 'self'`). Never use `innerHTML` with data; use `textContent` / DOM APIs. Language-specific runtime messages are passed via `data-*` attributes rendered at build time.
6. Contact form (FR-09, AC-10, AC-11): fields name, email, message; client-side validation with per-field messages in the page language, `aria-invalid`, `aria-describedby`, focus on first invalid field; on success build a `mailto:` link with subject and body and open it. No data stored or sent anywhere.
7. Academic progress (FR-11, AC-13…AC-15): `tools/encrypt.mjs` encrypts `private/gpa.json` (fallback `private/gpa.example.json` with a clear console warning) with AES-256-GCM, key from `GPA_PASSWORD` (read from env or `.env`) via PBKDF2-SHA256, 600 000 iterations, random 16-byte salt and 12-byte IV per build, using `crypto.webcrypto`. Output `dist/assets/data/progress.enc.json` in the format from `03-design.md`. `progress.js` decrypts with WebCrypto, renders an own SVG line chart (GPA 0–4 per semester) and an equivalent table, has a Lock button, keeps the key only in memory, shows one generic error message on failure. No GPA value may appear in any HTML or JS file in `dist/`.
8. Public pages show credit progress (completed / total) without any grade.
9. Root language detection (FR-03): stored choice in `localStorage` → first supported `navigator.languages` entry → `kk`. Clicking a language link stores the choice.
10. Theme: light/dark via `data-theme` on `<html>`, default from `prefers-color-scheme`, toggle stored in `localStorage`, applied early without flash (external script in `<head>`).
11. Design: LinkedIn-like structure (cover banner, profile card with a monogram, content cards on a light grey canvas, sidebar on wide screens) with an original emerald colour scheme — use exactly the tokens in `03-design.md` §3.7. System font stack, no web fonts, no images except own SVGs, no emoji in the UI. Responsive per §3.2 layout rules; targets ≥ 44 px on mobile; visible focus; contrast ≥ 4.5:1; subtle reveal animation disabled under `prefers-reduced-motion`.
12. `.htaccess`: force HTTPS, `ErrorDocument 404 /404.html`, security headers (CSP `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self' mailto:; frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`), UTF-8 charset, caching for assets.
13. **Do not invent personal facts.** Use explicit placeholders in the form `⟦NAME⟧`, `⟦MAJOR⟧`, `⟦YEAR⟧`, `⟦SCHOOL⟧`, `⟦SUBJECT_1⟧`, `⟦PROJECT_1⟧`, `⟦EMAIL⟧`, etc. in the content files. Write UI strings (navigation, buttons, labels, errors, privacy statement, 404) fully in Kazakh, Russian and English; keep the same meaning and neutral tone in all three.
14. `tools/check.mjs` must fail (non-zero exit) when: keys differ between languages or a value is empty; any `⟦` placeholder remains in `dist/` (allow `--allow-placeholders` for development); an internal link or asset in `dist/` does not resolve; a value from `private/gpa.json` / `gpa.example.json` appears in plain text in `dist/`; `.env` or `private/` is copied into `dist/`.
15. `tools/serve.mjs`: tiny static server on `http://localhost:8080` serving `dist/` with correct MIME types and the 404 page.

## Acceptance for this first version
- `npm run build` produces all 18 language pages + root + 404 without errors.
- `npm run check -- --allow-placeholders` passes.
- `npm run serve` shows a working site: navigation, language switching on the same page, theme toggle, mobile menu, contact form validation, and unlocking the progress page with the development password.
- Report which acceptance criteria (AC-xx) the version already satisfies and what remains.

When finished, copy the complete generated source (everything except `node_modules`, `dist`, `private/gpa.json`, `.env`) into `evidence/first-output/` as an untouched snapshot of this first usable output.
