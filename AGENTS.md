# Instructions for AI coding agents

## Scope
Static personal website in Kazakh, Russian and English for a KBTU student (assignment TSIS #01).
Source of truth for behaviour: `docs/01-requirements.md` (FR, NFR, US, AC IDs) and
`docs/03-design.md` (architecture, URL scheme, tokens, design decisions).

Out of scope — do not add: server code (PHP, Node server), databases, frameworks, runtime npm
packages, analytics, cookies, third-party scripts/CDNs, photos, documents. Fonts: only the
self-hosted Geologica files in `src/assets/fonts/` (OFL, licence file included).

## Repository map
```
content/            kk.json ru.json en.json (identical keys) · profile.json (language-neutral data)
private/            gpa.example.json (fake) · gpa.json (real, git-ignored)
src/templates/      *.mjs template functions → HTML strings (esc() every value)
src/styles/         tokens.css base.css components.css pages.css → dist/assets/css/site.css
src/scripts/        browser scripts (progressive enhancement)
src/static/         .htaccess robots.txt
src/assets/         favicon.svg · fonts/ (Geologica woff2 + OFL.txt)
tools/              build.mjs encrypt.mjs check.mjs serve.mjs
docs/               engineering documents, diagrams (*.mmd), wireframes (*.svg)
evidence/           AI prompts, first output snapshot, screenshots, test logs
dist/               build output (git-ignored) — never edit by hand
```

## Commands
```
npm run build                          # generate dist/
npm run check -- --allow-placeholders  # development checks
npm run check                          # release checks (must pass before deployment)
npm run serve                          # http://localhost:8080
npm test                               # Playwright + axe suite
```

## Conventions
- All visible text goes into all three `content/*.json` files under the same key. Never hard-code
  UI text in templates or scripts; scripts receive messages via `data-*` attributes.
- Never invent personal facts. Unknown facts stay as `⟦PLACEHOLDER⟧`.
- Neutral, factual tone; no superlatives; same meaning in all three languages. No emoji in UI or docs.
- Every inserted value in templates goes through `esc()`. In browser code use `textContent` and
  DOM APIs, never `innerHTML` with data.
- No inline `<script>`, `style=""` or `on*=""` attributes (CSP `script-src 'self'; style-src 'self'`).
- Public content must work without JavaScript.
- Accessibility: semantic landmarks, one skip link, `aria-current` for current page/language,
  visible focus, contrast ≥ 4.5:1, targets ≥ 44 px, respect `prefers-reduced-motion`.
- Colours only through tokens in `src/styles/tokens.css`.
- GPA values must never appear in plain text in `dist/` or in git.

## Acceptance criteria (summary — full text in docs/01-requirements.md)
| AC | Must hold |
|---|---|
| AC-01, AC-02 | Home shows name, headline, intro, nav above the fold; plans and section links |
| AC-03 … AC-05 | Language switch keeps the page; root picks stored → browser → `kk` |
| AC-06, AC-07 | Education timeline; subjects with descriptions and credits; no grades public |
| AC-08 | Project cards; external links new tab with `rel="noopener noreferrer"` |
| AC-09 | Hobbies, achievements, extracurricular as separate sections |
| AC-10 … AC-12 | Form errors per field in page language, focus first invalid; valid → mailto; privacy link everywhere |
| AC-13 … AC-15 | No GPA without password; wrong password → generic error; Lock/reload hides data |
| AC-16, AC-17, AC-18 | No horizontal scroll at 375 px; keyboard reachable with skip link; 0 serious/critical axe issues |
| AC-19, AC-20 | 404 page in three languages; theme choice persists |

A change is done when `npm run build`, `npm run check` (or `-- --allow-placeholders` during
development) and `npm test` pass.
