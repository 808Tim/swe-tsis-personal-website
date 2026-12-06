# 1. Requirements Baseline and Agile Plan

**Project:** Personal multilingual website (TSIS #01, Software Engineering)
**Student:** Ivanov Timur
**AI assistant:** Claude Code (VS Code extension), model Claude Opus 5.5

This baseline was written **before any website code was generated**. Every later artefact
(design, code, tests, review, deployment) refers back to the IDs defined here.

---

## 1.1 Product vision

A small, fast, trustworthy personal website that presents a KBTU student — education, completed
subjects, projects, activities and plans — in **Kazakh, Russian and English**, works equally well on a
phone and a desktop, and publishes only information the owner is comfortable making public.
Academic grades (GPA) are shown only behind a password, protected by encryption.

## 1.2 Target audience and user goals

| Audience | Goal on the site | What matters to them |
|---|---|---|
| Teacher and teaching assistants (assessors) | Check required content, languages, quality and security | Completeness, correctness, evidence, easy navigation |
| Internship recruiters / future employers | Understand in under a minute who the student is and what they can do | Clear headline, projects with links, contact |
| Classmates and university community | Find shared interests, projects, ways to connect | Activities, projects, links |
| Kazakh-, Russian- or English-speaking visitors | Read everything in their own language | Complete, natural translations; language switch on every page |
| Owner (student) | Maintain content easily; keep private data private | Content separated from code; grades not public |

## 1.3 Scope

**In scope**
- Five public pages: Home, Education, Projects, Activities, Contact — each in KK / RU / EN.
- One password-protected page "Academic progress" with a GPA-by-semester chart and table.
- Language switcher, light/dark theme, contact form with validation, privacy statement, 404 page.
- Static build from JSON content; deployment to InfinityFree over HTTPS.

**Exclusions (out of scope)**
- Server-side code, databases, user accounts or registration, CMS or admin panel.
- Blog, comments, guestbook, newsletter, analytics, cookies, advertising added by the owner.
- Photographs of the owner or of other people; scans of diplomas, certificates or transcripts.
- Public grades, private identifiers (IIN, student ID), home address, phone number.
- Paid hosting, paid domain or paid AI subscriptions; languages beyond KK / RU / EN.

## 1.4 Constraints

| ID | Constraint |
|---|---|
| C-01 | Hosting must be InfinityFree with a free subdomain over HTTPS (assignment rule). |
| C-02 | No purchases: hosting, domain and AI tools must be free tiers. |
| C-03 | InfinityFree serves static files and PHP only; the owner chose **no PHP**, so the site is fully static. |
| C-04 | InfinityFree blocks PHP `mail()` on free plans — not relevant because no server code is used. |
| C-05 | Individual work; content must be truthful and original. |
| C-06 | Fixed submission deadline; work is planned in two short iterations. |
| C-07 | Grades must not be published (assignment rule) — handled by encryption, see FR-11 and NFR-05. |

## 1.5 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | Kazakh translation contains errors or sounds machine-made | Medium | High | Owner reviews every Kazakh string; `check` script detects missing keys |
| R-02 | Private data leaks (grades, identifiers) via page, repository or build | Low | High | Data classification (T2); GPA only as ciphertext; `private/` git-ignored; automated leak check (TC-14) |
| R-03 | AI-generated text contains fabricated claims | Medium | High | Placeholders instead of invented facts; owner approves all content; release blocked while placeholders remain |
| R-04 | InfinityFree outage or slow propagation of SSL/subdomain | Medium | Medium | Deploy early, keep full source on GitHub, document the limitation |
| R-05 | Weak password makes encrypted GPA brute-forceable | Low | High | Random password ≥ 16 characters, PBKDF2 600 000 iterations |
| R-06 | Accessibility regressions (contrast, focus, alt) | Medium | Medium | axe-core automated checks + keyboard test |
| R-07 | Deadline pressure leads to skipped tests | Medium | High | Automated Playwright suite runs in one command |

---

## 1.6 Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The Home page shows the owner's name, a one-line headline (major, KBTU), a short introduction, future plans and links to all sections. | Must |
| FR-02 | Every page offers a language switcher (KK / RU / EN) that opens **the same page** in the chosen language. | Must |
| FR-03 | Opening the site root selects the language from the browser (`kk`, `ru`, `en`), otherwise Kazakh; a language chosen by the visitor is remembered and used next time. | Should |
| FR-04 | The Education page shows a timeline from the earliest school to KBTU: the previous schools with their years, then KBTU with the major and the years of study. | Must |
| FR-05 | The Education page lists completed subjects with a short accurate description and credits, grouped by semester, and shows credit progress **without grades**. | Must |
| FR-06 | The Projects page shows project cards (title, description, technologies, safe external link). | Must |
| FR-07 | The Activities page presents hobbies, achievements and extracurricular activities. | Must |
| FR-08 | The site shows future study or career plans. | Must |
| FR-09 | The Contact page provides professional links and a contact form (name, e-mail, message) with validation; a valid form opens the visitor's mail application with a pre-filled message. | Must |
| FR-10 | The site contains a short privacy statement reachable from every page (footer). | Must |
| FR-11 | The "Academic progress" page asks for a password and, only with the correct password, decrypts and shows GPA by semester as a chart and an equivalent table; a "Lock" action hides the data again. | Should |
| FR-12 | The visitor can switch between light and dark theme; the default follows the system setting and the choice is remembered. | Could |
| FR-13 | A request to a non-existent page shows a 404 page in three languages with a link back to Home. | Should |
| FR-14 | A header navigation is present on every page, indicates the current page, and collapses into a menu button on small screens. | Must |

## 1.7 Non-functional requirements

| ID | Category | Requirement (measurable) |
|---|---|---|
| NFR-01 | Responsiveness | Every page is usable from 320 px to 1920 px wide with no horizontal scrolling; layouts verified at 375, 768 and 1440 px. |
| NFR-02 | Usability | Every section is reachable from any page in at most 2 clicks; the current page and current language are visibly marked. |
| NFR-03 | Accessibility | WCAG 2.1 level AA: 0 serious/critical axe-core violations; full keyboard operation with visible focus; text contrast ≥ 4.5:1; meaningful alt text; animations disabled under `prefers-reduced-motion`. |
| NFR-04 | Privacy | No private identifiers, address, phone number, documents or public grades; no analytics, tracking cookies or third-party requests added by the owner. |
| NFR-05 | Security | HTTPS only (HTTP redirected); Content-Security-Policy restricting scripts to the own origin; no secrets in the repository or build output; GPA stored only as AES-256-GCM ciphertext with a PBKDF2-SHA256 (600 000 iterations) key from a random ≥ 16-character password. |
| NFR-06 | Performance | Lighthouse Performance ≥ 90 on mobile for every public page; no frameworks; at most one self-hosted typeface (about 60 KB); total transferred size of a public page ≤ 300 KB excluding hosting-injected scripts. |
| NFR-07 | Maintainability | All visible text lives in `content/*.json`, separate from templates and styles; zero runtime dependencies; one command builds, one command checks, one command tests. |
| NFR-08 | Localisation quality | All three languages have identical keys and no empty values; pages are UTF-8 with the correct `lang` attribute; Kazakh-specific letters (ә ғ қ ң ө ұ ү һ і) render correctly on the deployed site. |
| NFR-09 | Compatibility | Works in current Chrome, Edge, Firefox and Safari (desktop) and Chrome / Safari on mobile. |
| NFR-10 | Dependability | Public content is readable with JavaScript disabled; decryption errors and missing files produce a clear message instead of a broken page; full source is backed up on GitHub. |

---

## 1.8 User stories and acceptance criteria

**US-01 — First impression.** *As a recruiter, I want to see who the student is immediately, so that I can decide whether to read further.*
- **AC-01** Given I open the Home page at 1440 px or 375 px, when it loads, then the name, headline, short introduction and navigation are visible without scrolling.
- **AC-02** Given I am on the Home page, when I scroll, then I see the future plans and links to every section.

**US-02 — My language everywhere.** *As a Kazakh-, Russian- or English-speaking visitor, I want to switch language on any page, so that I can read everything in my language without getting lost.*
- **AC-03** Given I am on the Education page in Russian, when I choose "KK", then the Kazakh Education page opens with `lang="kk"` and a Kazakh page title.
- **AC-04** Given my browser language is Russian and I have not chosen a language, when I open the site root, then the Russian Home page opens; given an unsupported browser language, then the Kazakh Home page opens.
- **AC-05** Given I previously chose English, when I open the site root again, then the English Home page opens.

**US-03 — Education.** *As an assessor, I want to see the student's education and completed subjects, so that I can check the required content.*
- **AC-06** Given I open the Education page, then KBTU, the major and the year of study are shown in the education timeline.
- **AC-07** Given I open the Education page, then each completed subject shows a name, a short description and credits, grouped by semester, together with total credit progress, and no grade appears anywhere on public pages.

**US-04 — Projects.** *As a recruiter, I want to open the student's projects, so that I can judge their skills.*
- **AC-08** Given I open the Projects page, then every card shows a title, description and technologies, and every external link opens in a new tab with `rel="noopener noreferrer"` and does not return an error.

**US-05 — Activities.** *As a classmate, I want to see hobbies, achievements and activities, so that I can find shared interests.*
- **AC-09** Given I open the Activities page, then hobbies, achievements and extracurricular activities are shown as separate labelled sections.

**US-06 — Contact.** *As a visitor, I want to contact the student without seeing unnecessary personal data, so that I can reach them safely.*
- **AC-10** Given the contact form is empty or the e-mail is invalid, when I press "Send", then an error message in the current language appears next to each invalid field, focus moves to the first invalid field, and nothing is sent.
- **AC-11** Given all fields are valid, when I press "Send", then my mail application opens with the recipient, a subject and my message pre-filled.
- **AC-12** Given I am on any page, when I follow the footer link "Privacy", then I see a short privacy statement in the current language.

**US-07 — Private academic progress.** *As the owner, I want my GPA to be visible only to people I give the password to, so that grades are not published.*
- **AC-13** Given I do not know the password, when I open the Academic progress page, then only a password form is shown and no GPA value exists in the page source, scripts or network responses.
- **AC-14** Given I enter a wrong password, when I press "Unlock", then a generic error message in the current language appears and no data is shown.
- **AC-15** Given I enter the correct password, when I press "Unlock", then a GPA chart and an equivalent table appear; when I press "Lock" or reload the page, then the data is hidden again.

**US-08 — Mobile visitor.** *As a phone user, I want the site to fit my screen, so that I can read and navigate comfortably.*
- **AC-16** Given a 375 px wide screen, when I open any page, then there is no horizontal scrolling, the navigation is available through a menu button and interactive targets are at least 44 × 44 px.

**US-09 — Keyboard and screen-reader user.** *As a visitor using a keyboard or screen reader, I want to reach all content, so that the site is accessible to me.*
- **AC-17** Given I use only the keyboard, when I press Tab from the top of any page, then the first stop is a "Skip to content" link and every control is reachable with a visible focus indicator.
- **AC-18** Given an automated axe-core scan of each page, then there are no serious or critical violations.

**US-10 — Lost visitor.** *As a visitor following a wrong link, I want a helpful error page, so that I can get back to the site.*
- **AC-19** Given I open a non-existent URL, then a 404 page appears with text in all three languages and a link to the Home page.

**US-11 — Comfortable reading.** *As a visitor, I want a dark or light theme, so that reading is comfortable.*
- **AC-20** Given I switch the theme, when I open another page or return later, then the chosen theme is kept.

### Requirement → story map

| FR | Stories | AC |
|---|---|---|
| FR-01 | US-01 | AC-01 |
| FR-02 | US-02 | AC-03 |
| FR-03 | US-02 | AC-04, AC-05 |
| FR-04 | US-03 | AC-06 |
| FR-05 | US-03 | AC-07 |
| FR-06 | US-04 | AC-08 |
| FR-07 | US-05 | AC-09 |
| FR-08 | US-01 | AC-02 |
| FR-09 | US-06 | AC-10, AC-11 |
| FR-10 | US-06 | AC-12 |
| FR-11 | US-07 | AC-13, AC-14, AC-15 |
| FR-12 | US-11 | AC-20 |
| FR-13 | US-10 | AC-19 |
| FR-14 | US-08, US-09 | AC-16, AC-17 |
| NFR-03 | US-09 | AC-17, AC-18 |

---

## 1.9 Prioritised backlog

| # | Item | Covers | MoSCoW | Iteration |
|---|---|---|---|---|
| B-01 | Content model (`content/*.json`, `profile.json`) and build script | NFR-07 | Must | 1 |
| B-02 | Layout: header navigation, language switcher, footer with privacy link | FR-02, FR-10, FR-14 | Must | 1 |
| B-03 | Home page with intro and plans | FR-01, FR-08 | Must | 1 |
| B-04 | Education page: timeline, subjects, credit progress | FR-04, FR-05 | Must | 1 |
| B-05 | Projects and Activities pages | FR-06, FR-07 | Must | 1 |
| B-06 | Contact page with validated form and links | FR-09 | Must | 1 |
| B-07 | Kazakh, Russian and English texts complete; metadata per language | NFR-08 | Must | 1 |
| B-08 | Responsive design system (tokens, components) | NFR-01, NFR-02 | Must | 1 |
| B-09 | Encrypted Academic progress page | FR-11, NFR-05 | Should | 1 |
| B-10 | Root language detection and memory | FR-03 | Should | 1 |
| B-11 | 404 page, `.htaccess` (HTTPS redirect, headers) | FR-13, NFR-05 | Should | 2 |
| B-12 | Theme switcher and reveal animations (reveal replaced by the building animation in iteration 3) | FR-12 | Could | 2 |
| B-13 | Automated checks (`check`) and Playwright + axe test suite | NFR-03, NFR-08 | Must | 2 |
| B-14 | Agentic code review and fixes | all | Must | 2 |
| B-15 | Manual test with another person and fixes | NFR-02 | Must | 2 |
| B-16 | Deployment to InfinityFree and live-site checks | C-01 | Must | 2 |

## 1.10 Iterations

The teacher advised that formal supervision checkpoints were not required; the work is therefore
recorded as an ordered timeline of stages and two iterations, without dates.

| Iteration | Goal | Backlog | Exit criterion |
|---|---|---|---|
| 1 — Build | Requirements, privacy review and design approved by the owner; first AI-generated version extended to cover all Must items | B-01 … B-10 | All pages exist in three languages and build without errors |
| 2 — Verify and launch | Tests, agentic review, manual user test, fixes, deployment | B-11 … B-16 | All acceptance criteria pass on the deployed HTTPS site |
| 3 — Redesign after launch review | Owner review of the live site: distinctive design, interactive study-path building (later 3D), project architecture drawings, milestones, full curriculum per semester, load animations | DEF-19, DD-06 … DD-08 | All tests pass again locally and on the live site; redeployed |

What changed between iterations is recorded in the testing and review documents
(`04-testing.md`, `05-ai-review.md`).
