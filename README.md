# Personal website (KK / RU / EN)

Personal portfolio website of a KBTU student, built for the Software Engineering assignment
TSIS #01 through a documented AI-assisted ("vibe-coding") workflow.

- Three complete languages: Kazakh, Russian, English (separate URLs `/kk/`, `/ru/`, `/en/`).
- Pages: Home, Education, Projects, Activities, Contact (+ privacy statement), Academic progress, 404.
- Fully static: no server code, no frameworks, zero runtime dependencies.
- Academic grades are never public: the Academic progress page holds only AES-256-GCM ciphertext
  that is decrypted in the browser with a password (PBKDF2-SHA256, 600 000 iterations).
- Hosting: InfinityFree free subdomain over HTTPS.

Engineering documents: [`docs/`](docs/) — requirements, privacy review, design and UML, testing,
AI workflow and review, launch and reflection.

## Requirements

- Node.js 20 or newer (developed with Node 24). No packages are needed to build.
- For browser tests only: `npm install` (Playwright + axe-core, dev dependencies), Google Chrome, and
  `npx playwright install firefox webkit` for the cross-browser projects.

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Generates the site into `dist/` (18 language pages, root, 404, assets, encrypted GPA file) |
| `npm run check -- --allow-placeholders` | Development checks (placeholders and example GPA data allowed) |
| `npm run check` | Release checks — fails while any `⟦…⟧` placeholder or example GPA data remains |
| `npm run serve` | Serves `dist/` at http://localhost:8080 with the production security headers |
| `npm test` | Builds, serves on port 8181 and runs the Playwright + axe suite in Chrome, Firefox and WebKit (see `docs/04-testing.md`) |
| `npm run screenshots` | Regenerates the screenshots in `evidence/screenshots/local/` |
| `BASE_URL=https://… npx playwright test --project=chrome` | Runs the suite against the live site |

## Private data

| File | In git? | Purpose |
|---|---|---|
| `private/gpa.example.json` | yes | Fake GPA values for development |
| `private/gpa.json` | **no** | Real GPA per semester (create it yourself, same format) |
| `.env` | **no** | `GPA_PASSWORD=` random password, at least 16 characters |

Without `private/gpa.json` the build encrypts the example data with the development password
`demo-password-2026` and prints a warning; `npm run check` (release mode) then fails on purpose.

## Editing content

All visible text lives in `content/kk.json`, `content/ru.json`, `content/en.json` (identical keys).
Language-neutral data (links, credits, subjects, projects) is in `content/profile.json`.
Templates are in `src/templates/`, styles in `src/styles/` (colours in `tokens.css`), browser
scripts in `src/scripts/`.

## Deployment (InfinityFree)

1. Create `private/gpa.json` and `.env`, replace all placeholders in `content/`.
2. `npm run build && npm run check` — must print "All checks passed."
3. In the InfinityFree control panel open the File Manager → `htdocs`, delete the default files and
   upload the **contents** of `dist/` (including `.htaccess`).
4. Enable the free SSL certificate for the subdomain and open the `https://` address.
5. Run the live-site checks from `docs/04-testing.md`.

## Licence

Code: MIT (see [`LICENSE`](LICENSE)). Personal texts and data: © the author, all rights reserved.
Font: Geologica, SIL Open Font License 1.1 (`src/assets/fonts/OFL.txt`).
