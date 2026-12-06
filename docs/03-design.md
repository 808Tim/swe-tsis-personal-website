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
| Education | [`wireframes/education.svg`](wireframes/education.svg) | Timeline (KBTU, then the previous schools), subject cards grouped by semester, credit progress, link to the locked page. Iteration 3 replaced the semester list with the interactive building (DD-06). |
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
| `Hero` | Large name, headline, introduction, call-to-action buttons, small building drawing linking to Education (iteration 3; replaced `ProfileCard`) | Home |
| `Card` / `Section` | Heading + content | Shared by all pages |
| `Timeline` | University, major and years | Education |
| `Building` (`building.mjs`, `building.js`) | SVG study-path building, floor buttons, one panel per semester | Education (full), Home (small, not interactive) |
| `ArchDiagram` (`arch.mjs`) | Project architecture drawing: components, connections, container, owner's part. Built twice from the same data: wide (left to right) for screens of 600 px and more, tall (top to bottom) for phones, so it fits without sideways scrolling (DEF-21) | Projects (inside `<details>`) |
| `Milestones` | Ordered timeline of dated milestones with done / now / planned marks; the same component shows the schools and KBTU, oldest first, with KBTU marked as the current stage | Activities, Education |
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

**Iteration 3 redesign.** The first version used a LinkedIn-like layout (cover, profile card,
identical cards on a grey canvas, emerald accent, system fonts). The owner judged it too generic,
so the visual system was rebuilt around one idea taken from the subject itself: **the degree as a
building under construction**. The palette is that of an architectural drawing, and each colour
carries meaning on the Education page.

| Token | Light | Dark | Meaning and use |
|---|---|---|---|
| `--bg` | `#F2F4F7` | `#0E1626` | Drawing paper (light), blueprint at night (dark) |
| `--surface` | `#FFFFFF` | `#142036` | Panels |
| `--text` | `#172033` | `#E6EBF5` | Ink: body text and rules |
| `--muted` | `#4A5568` | `#A6B2C8` | Secondary text |
| `--accent` | `#2346B8` | `#8FB0FF` | Blueprint line: links, buttons, planned floors |
| `--grid` | `#E3E8F1` | `#18243C` | Drawing grid behind the building |
| `--stone` | `#CDB894` | `#B9A27C` | Built floor: completed semester |
| `--scaffold` | `#D99A12` | `#F0B43A` | Scaffolding: current semester |
| `--danger` | `#B42318` | `#FDA29B` | Validation errors |

All text/background pairs meet at least 4.5:1 contrast (verified by axe in light and dark themes).

Typography: one family, **Geologica** (SIL Open Font License), served from this site in three
subsets (Latin, Cyrillic, Cyrillic Extended for the Kazakh letters ә ғ қ ң ө ұ ү һ і). Body 16 px at
weight 350 and line height 1.65; headings 650 to 700 with negative tracking; the name on Home is
set large (up to 76 px) as the typographic hero. Several candidate typefaces were rejected because
they lack Kazakh letters (checked glyph by glyph): Unbounded, Manrope, Jost, Wix Madefor Display.

Motion: a single orchestrated moment. On the Education page the completed floors rise one after
another, then the scaffold is drawn and the planned outlines appear (about 1.5 s). Nothing moves
when `prefers-reduced-motion: reduce` is set. The earlier fade-in of every card on scroll was
removed.

Removed template habits: uppercase labels, "A · B · C" meta strings, arrows after link text,
drop shadows under identical cards, pill buttons.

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

**DD-06 — Study path drawn as an interactive building (iteration 3)**

| Option | Pros | Cons |
|---|---|---|
| **SVG building generated at build time, one floor per semester (chosen)** | Shows real progress (built, in progress, planned) instead of decorating; works without JavaScript as a static drawing with all semester panels listed; no libraries; small (a few KB of SVG); fully keyboard accessible through a list of semester buttons | Stylised, not a photo-real model of the KBTU building; geometry is hand-coded |
| 3D model with WebGL (three.js) | Impressive, rotatable | Large runtime library (against "no runtime packages"), needs a 3D asset, poor without JavaScript, hard to make accessible, heavy on phones |
| Photo or image of the university | Recognisable | Copyright of photos and the university's brand; carries no information about progress |

The floor buttons and the drawing are kept in sync: selecting either one shows the semester's
panel, and up/down arrow keys move between floors. The drawing itself is `role="img"` with a text
alternative that states the progress in words.

Addendum (later in iteration 3): the owner asked whether the building could be a real 3D model.
A fourth option was added on top of the SVG instead of replacing it:

| Option | Pros | Cons |
|---|---|---|
| **CSS 3D transforms: each floor is a box of five faces, turned by dragging (chosen)** | Real perspective and rotation with no library and no assets; colours and statuses are the same as in the SVG; runs in all three engines; the SVG stays as the fallback without JavaScript or without 3D support | Boxes only (no roof shapes or textures); the faces are drawn with CSS gradients |
| WebGL (three.js) | Lighting, any shape | See above: library, asset, accessibility |

`building.js` shows the 3D scene only when JavaScript runs and `CSS.supports('transform-style',
'preserve-3d')` is true; otherwise the static SVG drawing stays. Rotation is written through
`element.style.setProperty`, which the CSP allows (no inline style attributes in the HTML). A
drag of more than 5 px does not count as a click on a floor. The floor buttons remain the
keyboard path, and the scene keeps `role="img"` with the same text alternative.

The 3D model also has a gable roof, two steps and an entrance with columns, like the flat
drawing, and replaces the flat drawing in the Home hero (there it is decorative and sways
slowly). Motion was revised at the owner's request ("objects should load, not just appear"):

- Education and Home: one assembly sequence of about 2.5 s. The steps are laid, built floors are
  set down from above one by one, the current floor grows inside its scaffolding, planned floors
  and the roof are traced in, and the model turns into its resting angle. Opacity is animated on
  the faces only, because opacity on a 3D group flattens it.
- Projects: an opened architecture drawing assembles (boxes, then arrows drawn).
- Activities: the timeline line is drawn and the milestones are marked in order.
- Progress: after unlocking, the chart line is drawn and the points follow.
- Education: the selected semester's panel slides in.
- Dark theme: once the building stands, the windows of the built floors light up floor by floor
  (warm `--window-lit` token); two masks with different periods leave some windows dark.

Each semester panel also lists the full plan of that semester from the KBTU working
curriculum (programme 6B06102, intake 2024) as a table with codes, credits, assessment and the
total; the subjects described in cards are marked in it. The data is in `profile.json`
(`curriculum`) and the course names in `content/*.json` (`courses`).

All motion is inside `@media (prefers-reduced-motion: no-preference)`; with reduced motion every
object is shown in its final state at once. Section-by-section fade-ins were deliberately not
added: motion is kept for objects that are built or drawn.

**DD-07 — One self-hosted typeface instead of system fonts**

| Option | Pros | Cons |
|---|---|---|
| **Geologica, self-hosted, three subsets (chosen)** | Distinct identity; full Kazakh coverage; no third-party request (CSP `font-src 'self'` via `default-src`); about 53 KB in total | Adds a download; licence file must ship with the font |
| System fonts (iteration 1) | Zero bytes | Different look on every device; generic |
| Google Fonts CDN | Easy | Sends visitor IP addresses to a third party; breaks the privacy statement and CSP |

---

**DD-08 — Architecture drawings for projects and a milestones timeline (iteration 3)**

| Option | Pros | Cons |
|---|---|---|
| **Build-time SVG architecture drawing per project inside `<details>`, plus a milestones list styled as a timeline (chosen)** | Shows how each system is built and which part is the owner's, in the same drawing language as the building; `<details>` opens without JavaScript; each drawing has a text alternative and a written summary; the timeline is a real sequence, so a line and order are meaningful | Layout of each drawing is described by hand in `profile.json` (grid positions) |
| Screenshots of the projects | Shows the user interface | Images to maintain; says nothing about architecture; heavier |
| Technology filter on Projects | Common pattern | Pointless with two projects |

---


## 3.9 Reuse and licences

| Reused item | Where | Licence | Published with the site? |
|---|---|---|---|
| Web Crypto API, IntersectionObserver, `localStorage` | Browser built-ins | Web standards | n/a |
| Node.js (`node:fs`, `node:crypto`) | Build tools | MIT | No |
| Playwright | Tests, screenshots | Apache-2.0 | No (devDependency) |
| @axe-core/playwright | Accessibility tests | MPL-2.0 | No (devDependency) |
| Mermaid | Diagram sources in this document | MIT | No |
| Geologica typeface (The Geologisk Project Authors) | Typography | SIL Open Font License 1.1 | Yes: `assets/fonts/*.woff2` with `assets/fonts/OFL.txt` |

All icons, the monogram, the favicon and the building drawing are original works created for
this project. Project code is released under the MIT licence (`LICENSE`); personal texts are
© the owner, all rights reserved.
