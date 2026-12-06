# 2. Content, Privacy and Ethical Review

This review was completed before code generation. It decides **what** may appear on the website,
**where it comes from**, **who owns it**, and **how risky it is to publish**.

---

## 2.1 Content inventory (all three languages)

Status legend: *Placeholder* — waiting for the real text from the owner; *Owner* — text written by the
owner; *AI draft, approved* — drafted with AI, then reviewed and approved by the owner.
Translation: every text item exists as the same key in `content/kk.json`, `content/ru.json` and
`content/en.json`. Kazakh strings are reviewed by the owner (R-01).

| Page | Content item | Source / author | KK | RU | EN | Status |
|---|---|---|---|---|---|---|
| All | Navigation labels, buttons, footer, language names | Owner + AI draft | Yes | Yes | Yes | AI draft, approved |
| All | Page `<title>`, meta description, Open Graph text | Owner + AI draft | Yes | Yes | Yes | AI draft, approved |
| Home | Name, headline, short introduction | Owner | Yes | Yes | Yes | AI draft from the owner's facts, approved |
| Home | Future study / career plans | Owner | Yes | Yes | Yes | AI draft from the owner's facts, approved |
| Education | KBTU, major, year of study | Owner | Yes | Yes | Yes | AI draft from the owner's facts, approved |
| Education | Previous schools: Dostar International School-Lyceum (2019–2024), Gymnasium No. 56 (2013–2019) | Owner | Yes | Yes | Yes | Owner |
| Education | Completed subjects: name, description, credits, semester | Owner (descriptions checked against KBTU course content) | Yes | Yes | Yes | AI draft from the owner's facts, approved |
| Education | Full curriculum of each semester (course names, codes, credits, assessment) | KBTU working curriculum, programme 6B06102, intake 2024 (official names in kk, ru, en) | Yes | Yes | Yes | Transcribed with AI, totals checked, approved by the owner |
| Education | Credit progress (completed / total credits) | Owner | — | — | — | Owner (numbers, language-neutral) |
| Projects | Project titles, descriptions, technologies, links | Owner (own repositories) | Yes | Yes | Yes | AI draft from the owner's facts, approved |
| Activities | Hobbies, achievements, extracurricular activities | Owner | Yes | Yes | Yes | AI draft from the owner's facts, approved |
| Contact | Professional links (GitHub, LinkedIn) and public university e-mail | Owner | — | — | — | Owner |
| Contact | Form labels, placeholders, validation messages | Owner + AI draft | Yes | Yes | Yes | AI draft, approved |
| Contact | Privacy statement | Owner + AI draft | Yes | Yes | Yes | AI draft, approved |
| Progress | Password form, error, lock texts, chart labels | Owner + AI draft | Yes | Yes | Yes | AI draft, approved |
| Progress | GPA per semester (**private**, encrypted) | Owner | — | — | — | Owner (private, never in git) |
| 404 | Error message in all three languages | Owner + AI draft | Yes | Yes | Yes | AI draft, approved |

### Visual and external items

| Item | Source | Owner | Licence / permission |
|---|---|---|---|
| Monogram avatar (initials in a square) | Drawn in CSS/SVG for this site | Owner | Original work |
| Favicon (monogram) | Created for this site (SVG) | Owner | Original work |
| UI icons (menu, sun/moon, external link, mail, lock, code) | Drawn as simple SVG paths for this site | Owner | Original work |
| Link icons for GitHub / LinkedIn / Telegram | **Not used** — text labels with a generic link icon instead | — | Avoids trademark/brand-guideline issues |
| Open Graph preview image | Generated from the site's own colours and name | Owner | Original work |
| Fonts | Geologica (iteration 3), self-hosted woff2 files | The Geologisk Project Authors | SIL Open Font License 1.1; licence shipped as `assets/fonts/OFL.txt`; no request to Google |
| Photographs | **None** | — | Decision D-05 |
| Certificates, diplomas, transcripts | **None** | — | Assignment rule: no documents |
| Third-party libraries in the published site | **None** | — | Zero runtime dependencies |
| Development tools (not published) | Playwright (Apache-2.0), @axe-core/playwright (MPL-2.0) | Microsoft, Deque | Used only for local testing |

---

## 2.2 Classification of personal details

| Personal detail | Class | Where | Reason |
|---|---|---|---|
| Full name | Public | Home, titles | Needed to identify the site's owner |
| University (KBTU), major, year of study | Public | Education | Required content |
| Previous schools (name, years) | Public | Education page | Required content of the assignment; the owner first omitted it, then decided to publish names and years. The city is not published |
| Completed subjects and credits | Public | Education | Required content; no grades |
| Interests, hobbies | Public | Activities | Required content |
| Achievements, extracurricular activities | Public | Activities | Required content; only verifiable items |
| Projects and repository links | Public | Projects | Evidence of skills; only own public repositories |
| Future plans | Public | Home | Required content |
| Professional links (GitHub, LinkedIn, Telegram username) | Public | Contact | Contact method without phone or address |
| E-mail address for the contact form | Public | Contact (mailto) | Separate study/public address chosen by the owner |
| GPA per semester | **Private** | Academic progress (encrypted) | Assignment forbids publishing grades; readable only with the password |
| Individual subject grades, transcript | Omitted | — | Grades are not published at all |
| IIN, student ID, passport data | Omitted | — | Private identifiers |
| Home address, phone number | Omitted | — | Assignment rule |
| Date of birth, age | Omitted | — | Not needed; identity-theft risk |
| Photographs of the owner | Omitted | — | Owner's decision |
| Information or photos about other people (friends, family, teammates) | Omitted | — | No permission collected; if a team project is listed, only the owner's own role is described and teammates are not named |
| Login names, passwords, hosting account details | Omitted | — | Security; never in the repository or submission |

---

## 2.3 Privacy and ethical risk assessment

| Risk | What could go wrong | Assessment | Mitigation in this project |
|---|---|---|---|
| **Oversharing** | Too much personal detail allows profiling, phishing or stalking; the site is public and indexed | Medium | Classification table above; no address, phone, birth date, photos or identifiers; city of school only, no street; owner approves every item before release |
| **Copyright** | Using logos, photos, icons, fonts or text from other sites without permission | Low | All visuals are original (CSS/SVG); brand logos are avoided; system fonts only; no copied text; reused tools listed with licences |
| **False claims** | AI may invent achievements, skills, course descriptions or certificates; recruiters could be misled | Medium–High | AI never writes personal facts — it only uses placeholders; `check` blocks release while any placeholder remains; course descriptions are checked against what was actually studied; achievements must be verifiable by the owner |
| **Bias in generated text** | AI drafts can exaggerate ("expert", "passionate leader"), use stereotypes, or translate Kazakh unnaturally or with a different tone than Russian/English | Medium | Neutral, factual tone rule in `AGENTS.md`; owner edits all drafts; the three translations are compared for consistent meaning; Kazakh reviewed by the owner (R-01) |
| **Account security** | Takeover of GitHub, InfinityFree or e-mail lets an attacker deface the site or read private data | Medium | Strong unique passwords and 2FA on GitHub and e-mail; InfinityFree password not stored in the repository or submission; the GPA password is random, used only for this page and shared only in `04_Demo.txt` |
| **Leak of private data through the repository** | GPA or the password committed to a public GitHub repository | Low | `private/gpa.json` and `.env` are git-ignored; only an example file with fake values is committed; automated check TC-14 |
| **Third-party tracking** | Embedded widgets, fonts or analytics send visitor data elsewhere | Low | No third-party requests by design (NFR-04); CSP restricts sources. *Limitation:* InfinityFree itself may inject its own scripts on free hosting — documented in launch notes |
| **Contact-form misuse** | Spam collection, storing visitors' data | Low | The form stores and sends nothing by itself; it only prepares an e-mail in the visitor's own mail program, so the visitor stays in control |

---

## 2.4 Contact method

- **Primary:** a contact form that validates input and then opens the visitor's mail application
  (`mailto:`) with a pre-filled subject and message. No server receives, stores or forwards the data.
- **Secondary:** professional links — GitHub, LinkedIn, Telegram username.
- **Not published:** phone number, home address, personal messenger numbers.
- The e-mail address used is a study/public address chosen by the owner, not a private one.

## 2.5 Privacy statement (website text, English version)

> This website is a personal portfolio. It does not use cookies, analytics or trackers and does not
> collect personal data. The contact form sends nothing by itself: it only opens your own e-mail
> application with a prepared message, and you decide whether to send it. Your language and theme
> choice are stored only in your browser. The hosting provider (InfinityFree) may keep standard
> server logs. Academic grades are not public; the Academic progress page is encrypted and readable
> only with a password given by the owner.

Kazakh and Russian versions are kept in `content/kk.json` and `content/ru.json` under the same key.
