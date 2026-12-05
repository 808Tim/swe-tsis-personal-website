# 3. Software Design and UML Models

Inputs: requirements and acceptance criteria from `01-requirements.md`, content and privacy rules from
`02-content-privacy.md`. Editable diagram sources are in `docs/diagrams/*.mmd` (Mermaid); low-fidelity
wireframes are in `docs/wireframes/*.svg`.

---

## 3.1 Sitemap

Source: [`diagrams/sitemap.mmd`](diagrams/sitemap.mmd)

```mermaid
flowchart TD
    root["/ (index.html)<br/>language detection"]
    root --> kk["/kk/"]
    root --> ru["/ru/"]
    root --> en["/en/"]
    subgraph L["Each language: /{lang}/"]
        home["Home<br/>intro · plans · highlights"]
        edu["Education<br/>timeline · subjects · credit progress"]
        proj["Projects<br/>project cards"]
        act["Activities<br/>hobbies · achievements · extracurricular"]
        contact["Contact<br/>links · form · #privacy"]
        progress["Academic progress (locked)<br/>password → GPA chart + table"]
        home --- edu
        home --- proj
        home --- act
        home --- contact
        edu -. "link: view GPA" .-> progress
    end
    kk --> home
    ru --> home
    en --> home
    nf["/404.html<br/>three languages"]
```

| URL (per language) | Page | Requirements |
|---|---|---|
| `/{lang}/` | Home | FR-01, FR-08 |
| `/{lang}/education/` | Education | FR-04, FR-05 |
| `/{lang}/projects/` | Projects | FR-06 |
| `/{lang}/activities/` | Activities | FR-07 |
| `/{lang}/contact/` (+ `#privacy`) | Contact, privacy statement | FR-09, FR-10 |
| `/{lang}/progress/` | Academic progress (encrypted) | FR-11 |
| `/` | Language detection / chooser | FR-03 |
| `/404.html` | Not found | FR-13 |

`{lang}` ∈ `kk`, `ru`, `en` → 6 pages × 3 languages = 18 HTML pages + root + 404.

## 3.2 Wireframes (low fidelity)

| Page | File | Shows |
|---|---|---|
| Home | [`wireframes/home.svg`](wireframes/home.svg) | Desktop: header, cover + profile card, About, Plans, sidebar (Highlights, Explore). Mobile: one column, menu button. |
| Education | [`wireframes/education.svg`](wireframes/education.svg) | Timeline (KBTU; the school was later omitted at the owner's decision), subject cards grouped by semester, credit progress, link to the locked page. |
| Academic progress | [`wireframes/progress.svg`](wireframes/progress.svg) | Locked state (password form, live error area) and unlocked state (SVG chart + data table, Lock button), desktop and mobile. |

Projects, Activities and Contact reuse the same layout: header, a single main column of cards
(two columns of cards on wide screens) and the footer.

**Layout rules**
- Desktop (≥ 960 px): content width max 1128 px; main column (≈ 2/3) + sidebar (≈ 1/3) on Home and Education.
- Tablet (600–959 px): one column, cards in two columns where it helps.
- Mobile (< 600 px): one column; navigation collapses into a menu button; buttons are full width and ≥ 44 px high.

---

## 3.3 Architecture

Source: [`diagrams/component-architecture.mmd`](diagrams/component-architecture.mmd)

```mermaid
flowchart LR
    subgraph Repo["GitHub repository (public)"]
        content["content/*.json<br/>texts kk · ru · en"]
        profile["content/profile.json<br/>links, subjects, credits"]
        tpl["src/templates/*.mjs"]
        css["src/styles/*.css"]
        js["src/scripts/*.js"]
        static["src/static/.htaccess, robots.txt"]
        tools["tools/build.mjs · encrypt.mjs · check.mjs"]
        tests["tests/*.spec.mjs<br/>Playwright + axe"]
    end
    subgraph Local["Owner's computer only (git-ignored)"]
        gpa["private/gpa.json"]
        env[".env → GPA_PASSWORD"]
    end
    content --> tools
    profile --> tools
    tpl --> tools
    css --> tools
    js --> tools
    static --> tools
    gpa --> tools
    env --> tools
    tools --> dist["dist/<br/>{kk,ru,en}/…/index.html<br/>assets/ · progress.enc.json"]
    tests -. "test against" .-> dist
    dist -- "File Manager / FTP upload" --> host["InfinityFree htdocs<br/>HTTPS subdomain"]
    host --> browser["Visitor's browser"]
```

**Style:** a statically generated site (a "static site generator" written for this project).
All work happens at build time on the owner's computer; the hosting server only delivers files.

1. **Content layer** — `content/kk.json`, `ru.json`, `en.json` contain every visible string under
   identical keys; `content/profile.json` holds language-neutral data (links, credits, subject codes,
   semester numbers, project URLs).
2. **Presentation layer** — `src/templates/*.mjs` are small JavaScript functions that return HTML using
   template literals; every inserted value passes through `esc()` (HTML escaping). Styles are split
   into `tokens.css` (colours, spacing, typography), `base.css`, `components.css` and `pages.css`.
3. **Behaviour layer** — progressive enhancement scripts in `src/scripts/`: the site works without them;
   with them it gains the mobile menu, theme toggle, remembered language, form validation and the
   progress vault.
4. **Build** — `tools/build.mjs` reads content, renders 6 pages × 3 languages, copies assets, and calls
   `tools/encrypt.mjs` to turn `private/gpa.json` into `dist/assets/data/progress.enc.json`.
5. **Verification** — `tools/check.mjs` (key parity, placeholders, broken internal links, private-data
   leak) and the Playwright + axe suite in `tests/`.
6. **Deployment** — the contents of `dist/` are uploaded to `htdocs` on InfinityFree.

### Page and component structure

Every page is assembled from the same components:

| Component | Content | Notes |
|---|---|---|
| `SkipLink` | "Skip to content" | First focusable element (AC-17) |
| `Header` | Monogram + name, `NavMenu`, `LangSwitcher`, `ThemeToggle` | Sticky; current page has `aria-current="page"` |
| `LangSwitcher` | KK · RU · EN links to the same page | Current language marked `aria-current="true"` |
| `ProfileCard` | Cover, monogram, name, headline, call-to-action buttons | Home |
| `Card` / `Section` | Heading + content | Shared by all pages |
| `Timeline` | Ordered list of education steps | Education |
| `SubjectCard` | Name, description, credits | Education |
| `ProgressBar` | Completed / total credits | Education, Home sidebar (`role="progressbar"` with values) |
| `ProjectCard` | Title, description, tags, link | Projects |
| `ContactForm` | Name, e-mail, message, errors | Contact |
| `Vault` | Password form, error area, chart, table, Lock | Progress |
| `Footer` | ©, privacy link, links | All pages |

### Class model of the code

Source: [`diagrams/class-modules.mmd`](diagrams/class-modules.mmd)

```mermaid
classDiagram
    direction LR
    namespace BuildTime {
        class Build {
            +LANGS: kk, ru, en
            +PAGES: home, education, projects, activities, contact, progress
            +loadContent() Content
            +renderPage(page, lang) string
            +writeDist() void
        }
        class I18n {
            +t(lang, key) string
            +alternates(page) Link[]
        }
        class Templates {
            +layout(ctx, body) string
            +home(ctx) string
            +education(ctx) string
            +projects(ctx) string
            +activities(ctx) string
            +contact(ctx) string
            +progress(ctx) string
            +notFound(ctx) string
            +esc(text) string
        }
        class Encrypt {
            +encryptProgress(data, password) EncryptedBlob
        }
        class Check {
            +sameKeys(kk, ru, en) bool
            +noPlaceholders(dist) bool
            +noBrokenLinks(dist) bool
            +noPrivateDataLeak(dist) bool
        }
    }
    namespace Runtime {
        class LangMemory {
            +detect() lang
            +remember(lang) void
        }
        class ThemeToggle {
            +init() void
            +toggle() void
        }
        class NavMenu {
            +open() void
            +close() void
        }
        class ContactForm {
            +validate() Error[]
            +buildMailto() string
            +showErrors(errors) void
        }
        class ProgressVault {
            -key: CryptoKey
            +unlock(password) Progress
            +lock() void
        }
        class GpaChart {
            +render(progress, svg) void
            +renderTable(progress, table) void
        }
    }
    class Content {
        +profile: ProfileData
        +strings: StringsByLang
    }
    class EncryptedBlob {
        +v: int
        +iterations: int
        +salt: base64
        +iv: base64
        +ciphertext: base64
    }
    Build --> I18n : uses
    Build --> Templates : uses
    Build --> Content : reads
    Build --> Encrypt : calls
    Encrypt --> EncryptedBlob : produces
    Check ..> Build : verifies output of
    ProgressVault --> EncryptedBlob : fetches + decrypts
    ProgressVault --> GpaChart : passes data
```

---

## 3.4 Navigation

- One header navigation with five items (Home, Education, Projects, Activities, Contact) on every page,
  so every section is one click away (NFR-02). The Academic progress page is reached from the Education
  page and the Home sidebar — it is secondary and private by nature.
- The current page is marked visually and with `aria-current="page"`.
- On screens < 960 px the items move into a disclosure menu opened by a `<button aria-expanded>`; without
  JavaScript the menu is shown as a plain wrapped list, so navigation never depends on scripts.
- The footer repeats the privacy link and professional links.
- The 404 page links back to the Home page in all three languages.

## 3.5 Language-switching mechanism

1. **Separate URL per language.** Every page exists three times: `/kk/education/`, `/ru/education/`,
   `/en/education/`. Each file has the correct `<html lang>`, translated `<title>`, meta description and
   Open Graph text, and `<link rel="alternate" hreflang>` to its two siblings (+ `x-default` → `/`).
2. **Switcher = plain links.** `LangSwitcher` links point to the *same page* in the other languages
   (built from the page slug), so the visitor never lands on another page or loses their place (AC-03).
   It works without JavaScript.
3. **Remembering the choice.** Clicking a language stores `lang` in `localStorage`. Opening `/` runs
   `LangMemory.detect()`: stored choice → first supported entry of `navigator.languages` → `kk`, then
   `location.replace('/{lang}/')` (AC-04, AC-05). Without JavaScript, `/` shows three large language
   buttons.
4. **Translations at build time.** `I18n.t(lang, key)` looks up `content/{lang}.json`. A missing key stops
   the build; `check.mjs` also verifies that all three files have the same keys and no empty values.
5. **Runtime strings** (validation and vault messages) are written into the page as `data-*` attributes
   in the page's language, so scripts never contain language-specific text.

## 3.6 Storage approach

| Data | Where it lives | Who can read it |
|---|---|---|
| Public texts (3 languages) | `content/*.json` in git → static HTML in `dist/` | Everyone |
| Language-neutral profile data | `content/profile.json` in git | Everyone |
| GPA per semester | `private/gpa.json` on the owner's computer only (git-ignored) → `progress.enc.json` (AES-256-GCM ciphertext) on the host | Only people who know the password |
| GPA password | `.env` on the owner's computer (git-ignored); shared with assessors in `04_Demo.txt` | Owner, assessors |
| Visitor's language and theme choice | `localStorage` in the visitor's browser | That visitor only |
| Contact messages | Not stored anywhere — handed to the visitor's own mail application | Visitor and recipient |
| Source backup | GitHub repository + owner's computer | Public (no secrets) |

No database, no cookies, no server-side sessions.

### Encrypted file format (`progress.enc.json`)

```json
{ "v": 1, "kdf": "PBKDF2-SHA256", "iterations": 600000,
  "salt": "<16 random bytes, base64>", "iv": "<12 random bytes, base64>",
  "ciphertext": "<AES-256-GCM output incl. 128-bit tag, base64>" }
```

Salt and IV are newly generated on every build. Node's `crypto.webcrypto` is used for encryption so
that build-time and browser code use exactly the same algorithm parameters.

### Unlock sequence

Source: [`diagrams/sequence-unlock-progress.mmd`](diagrams/sequence-unlock-progress.mmd)

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitor
    participant B as Browser<br/>(progress.js)
    participant WC as WebCrypto API
    participant H as InfinityFree<br/>(static HTTPS)
    V->>H: GET /{lang}/progress/
    H-->>B: HTML (password form only, no GPA data)
    V->>B: enters password, presses "Unlock"
    B->>H: GET /assets/data/progress.enc.json
    H-->>B: {salt, iv, iterations, ciphertext}
    B->>WC: importKey(password) + deriveKey(PBKDF2-SHA256, salt, 600 000)
    WC-->>B: AES-256-GCM key (non-extractable, memory only)
    B->>WC: decrypt(AES-GCM, key, iv, ciphertext)
    alt correct password
        WC-->>B: plaintext JSON (GPA per semester)
        B->>B: render SVG chart + data table (textContent, no innerHTML)
        B-->>V: chart and table visible, "Lock" button shown
        V->>B: presses "Lock" (or reloads page)
        B->>B: drop key and data from memory, clear DOM
        B-->>V: password form again
    else wrong password or modified file
        WC-->>B: OperationError (GCM tag check failed)
        B-->>V: generic error in current language, no data
    end
```

---

## 3.7 Visual design system

LinkedIn-like structure (cover, profile card, content cards on a light grey canvas) with an original
colour scheme. All values are CSS custom properties in `src/styles/tokens.css`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F3F2EF` | `#0B1220` | Page canvas |
| `--surface` | `#FFFFFF` | `#111827` | Cards |
| `--text` | `#1F2937` | `#E5E7EB` | Body text |
| `--muted` | `#4B5563` | `#9CA3AF` | Secondary text |
| `--accent` | `#0F766E` | `#2DD4BF` | Links, buttons, chart line |
| `--accent-strong` | `#115E59` | `#5EEAD4` | Hover / active |
| `--border` | `#E5E7EB` | `#1F2937` | Card borders |
| `--danger` | `#B91C1C` | `#FCA5A5` | Validation errors |

All text/background pairs are chosen to meet ≥ 4.5:1 contrast (verified by axe in tests).
Typography: system font stack, 16 px base, 1.6 line height. Motion: short fade/slide-in on scroll
(`IntersectionObserver`), disabled under `prefers-reduced-motion: reduce`.

---

## 3.8 Design decisions and trade-offs

**DD-01 — Own static build script instead of a framework, SPA or PHP templates**

| Option | Pros | Cons |
|---|---|---|
| **Own Node script (chosen)** | Zero runtime dependencies; output is plain HTML; every line can be explained; fast pages | Some code to write (templates, escaping); no ready-made plugins |
| Astro / Next static export | Built-in i18n routing and components | Many npm dependencies; harder to explain internals; overkill for 6 pages |
| Client-side SPA with JS dictionaries | One HTML file | Content invisible without JS; metadata per language is hard; worse SEO and accessibility |
| PHP templates on InfinityFree | Server-side includes | Owner chose no PHP; needs local PHP to test |

*Trade-off accepted:* a little more own code in exchange for full control, speed and explainability
(Definition of Done: "the student can explain the code").

**DD-02 — Client-side encryption for GPA instead of a server login**

| Option | Pros | Cons |
|---|---|---|
| **AES-256-GCM + PBKDF2 in the browser (chosen)** | Real confidentiality without a server; ciphertext useless without the password; tamper detection; fully testable locally | No attempt limit (offline guessing possible → mitigated by a random ≥ 16-char password and 600 000 iterations); cannot revoke one person, only change password and rebuild |
| PHP sessions + bcrypt | Classic login, rate limiting | Requires PHP (rejected by owner); more attack surface (sessions, CSRF) |
| Firebase Auth + Firestore rules | Managed login with rate limiting | Third-party account and data processor; more setup; extra privacy disclosure |
| Do not show GPA at all | Simplest, no risk | Owner wants GPA dynamics visible to selected people |

*Trade-off accepted:* no brute-force lockout, compensated by password strength; documented as a known
limitation.

**DD-03 — Separate URL per language instead of swapping text with JavaScript**

| Option | Pros | Cons |
|---|---|---|
| **`/kk/…`, `/ru/…`, `/en/…` (chosen)** | Correct `lang` and metadata per page; works without JS; shareable links in a specific language; `hreflang` for search engines | 3× more generated files (automated by the build) |
| One URL, JS replaces text | Fewer files | Wrong `lang` until JS runs; metadata not translated for crawlers and link previews; breaks without JS |

**DD-04 — Own SVG chart instead of a chart library**

| Option | Pros | Cons |
|---|---|---|
| **Small own SVG renderer (chosen)** | ~60 lines; no third-party code inside the private page; works with CSP `script-src 'self'`; styled by theme tokens | Fewer features (no zoom/tooltips) |
| Chart.js / D3 | Rich features | 60–250 KB extra; third-party code runs where decrypted data lives; licence to track |

**DD-05 — `mailto:` contact form instead of a form service**

| Option | Pros | Cons |
|---|---|---|
| **Validated form → `mailto:` (chosen)** | No server, no stored data, no third party; validation messages in three languages | Requires a mail application on the visitor's device |
| Formspree / similar | Sends without a mail app | Visitor data goes to a third party; account and privacy disclosure needed |
| Links only | Simplest | No form to validate (assignment tests mention forms) |

---

## 3.9 Reuse and licences

| Reused item | Where | Licence | Published with the site? |
|---|---|---|---|
| Web Crypto API, IntersectionObserver, `localStorage` | Browser built-ins | Web standards | n/a |
| Node.js (`node:fs`, `node:crypto`) | Build tools | MIT | No |
| Playwright | Tests, screenshots | Apache-2.0 | No (devDependency) |
| @axe-core/playwright | Accessibility tests | MPL-2.0 | No (devDependency) |
| Mermaid | Diagram sources in this document | MIT | No |
| System fonts | Typography | Installed on the visitor's device | No files distributed |

All icons, the monogram, the favicon, the cover and the Open Graph image are original works created for
this project. Project code is released under the MIT licence (`LICENSE`); personal texts are
© the owner, all rights reserved.
