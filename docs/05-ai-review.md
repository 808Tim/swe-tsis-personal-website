# 05. AI use, context engineering and agentic review

This document covers Task 7. It records which AI tool was used, for what, how its context was
prepared, and how its output was checked. The exact prompts and complete responses are in
`03_AI_Evidence.pdf`, built from the session log. The review agent's full prompt and report are in
`evidence/ai/agent-review.md`.

## 1. Tool and model

| Item | Value |
|---|---|
| Tool | Claude Code, VS Code extension (agent with file, shell and browser-test access to the project folder) |
| Model | Claude Opus 5.5 (`claude-opus-5-5`) |
| Review agent | Claude Code sub-agent of type `general-purpose`, same model, read-only instructions |
| Period | 5 December 2026 |
| Who decided | The owner made every product decision (pages, languages, privacy, hosting, colours) and did all version control. The AI proposed options, wrote code and documents, and ran tests. |

## 2. AI exchanges

Prompts were written in Russian; the text in quotes is exact, followed by an English translation.

| # | Prompt (exact) and translation | Purpose | What the AI produced | What the owner kept, changed or rejected | How it was verified |
|---|---|---|---|---|---|
| E-01 | "/grill-me прочти задание, нужно сделать сайт и все что требуется по заданию" ("read the assignment; build the site and everything the assignment requires") | Turn the assignment into decisions | A list of the requirements and the first round of numbered questions with a recommended answer for each | Owner answered all questions; several recommendations were changed (for example GPA dynamics were added, which the AI had not proposed) | Answers checked against the assignment PDF |
| E-02 | "1. Предложи какую то солидную структуру 2. Хочу сделать более - менее достойный сайт ... 4. Пришлю позже, пока заглушки пусть будут ... + хочу сделать динамику gpa ..." ("1. Suggest a solid structure 2. I want a decent site ... 4. I will send it later, use placeholders for now ... and I want GPA dynamics ...") | Settle structure, content and the GPA feature | Five-page structure, placeholder rule, LinkedIn-like layout, second round of questions including how to protect GPA | Accepted the structure and placeholders; asked for a different solution than PHP for the private GPA page | Owner review |
| E-03 | "сделай пока что PLAN.md реализации" ("for now, write an implementation PLAN.md") | Implementation plan | `PLAN.md` with decisions D-01 to D-17, architecture, stages, test cases TC-01 to TC-19, timeline | Kept; owner later added `PLAN.md` to `.gitignore` | Owner review |
| E-04 | "Можно ли сделать на другом языке нежели php или выбрать фреймворк" and "не обязательно по идее на infinityfree делать, можно и другой хост типо vercel" ("Can it be done in a language other than PHP, or with a framework?" / "it does not have to be InfinityFree, another host like Vercel is possible") | Explore alternatives to PHP and to the host | Options with trade-offs: client-side encryption, other hosts, frameworks | Owner chose client-side encryption and kept InfinityFree, because the assignment requires it ("пусть будет шифрование") | Checked against the assignment's hosting rule |
| E-05 | "а можно в документации не использовать эмодзи" and "еще раз просмотри wireframes и исправь все неровности, возможно какие то наложения элементов друг на друга" ("please do not use emoji in documentation" / "review the wireframes again and fix every misalignment, maybe some elements overlap") | Correct the AI's documents | Emoji removed from all documents; wireframes redrawn on one grid | Accepted; the no-emoji rule was saved as a standing instruction | Wireframes rendered to images and inspected for overlaps |
| E-06 | "Выполни промпт из файла tsis/evidence/ai/00-initial-prompt.md" ("Run the prompt from evidence/ai/00-initial-prompt.md") | Generate the first version (Task 4) | Complete first version: build script, templates, styles, scripts, content in three languages, encryption tool, checker, README, AGENTS.md; saved unchanged in `evidence/first-output/` | Kept as the base; three defects found in the visual check (DEF-01 to DEF-03) were fixed in iteration 2 | Build, `check.mjs`, smoke test in a real browser |
| E-07 | "го" after the plan for iteration 2 ("go") | Iteration 2: fixes and automated tests | Fixes for DEF-01 to DEF-05, Playwright and axe test suite, traceability in `docs/04-testing.md` | Kept; failing tests led to one real site fix (DEF-05) and two test fixes (DEF-06) | 131 automated tests in Chrome, Firefox and WebKit |
| E-08 | Review prompt in `evidence/ai/agent-review.md` (sent by the main session to the review agent) | Independent review (section 4) | Twelve findings R-1 to R-12 | Section 4 | Each finding checked against the code before a decision; fixes covered by tests |
| E-09 | "/frontend-design получился слишком простой фронт. Препод говорил сам что поставит только некоторым студентам полный балл, остальным мало. Это из за того что все делают простые и \"детские сайты\". Думаю может добавить анимации или анимированную модель университета во вкладке обучение и под ним будет информация" ("the frontend turned out too simple ... maybe add animations or an animated model of the university on the Education tab with the information below it") | Iteration 3 redesign | A concept (the degree as a building, one floor per semester), a design plan checked against generic patterns, and a choice of scope; then the SVG building, floor buttons, palette, self-hosted Geologica font and new Home | Owner chose "building + overall style" over "building only" and "full redesign" because of the deadline. The AI's first font choice (Unbounded) was rejected after a glyph check showed it lacks Kazakh letters | Glyph coverage check, screenshots in light, dark and mobile, 136 tests including the new TC-24 |
| E-10 | "Наверно убери автовыделение при открытии вкладки. Что можно интересного добавить, например для вкладки проекты и активности. На второй картинке можешь чуть больше сделать гэп между текстом и кнопкой", then "Давай схемы проектов и хронологию" ("remove the automatic selection when the tab opens; what else could be added to Projects and Activities; increase the gap between the text and the button" / "let's do the project diagrams and the timeline") | Refine the redesign | Fixes; options for both pages with a recommendation; then architecture drawings generated from repository facts and a dated milestones timeline | Owner chose the recommended options. The AI asked for the year of the swimming rank instead of guessing, and took the project dates from the GitHub API | TC-24 updated, new TC-25, 142 tests |
| E-11 | "А можно ли сделать 3д модель университета? как вообще делают на про сайтах анимированные 3д модели?", then "ну давай попробуем легкий вариант, можно потом ты откатишь если что?" ("can a 3D model of the university be made, and how do professional sites do animated 3D models?" / "let's try the light option; can you roll it back later if needed?") | Explore a 3D building within the constraints | Explained WebGL, three.js and model formats versus CSS 3D; recommended CSS 3D because the project forbids runtime packages; built rotatable floor boxes on top of the SVG, kept the SVG as the no-JavaScript fallback, backed up the files before the change | Owner accepted the light option on condition it can be rolled back; checked in Chrome, Firefox and WebKit, light and dark, desktop and phone | TC-24 extended (3D shown, drag does not select); 142 passed |
| E-12 | "все четко, но есть моменты. Выделение происходит не со всех сторон. Здание и надпись \"see the study path\" при повороте здания иногда слишком близко друг к другу. + загружаю тебе свой руп, посмотри какие предметы там и добавь их чтоб можно было просматривать при выборе этажа" ("the highlight is not on all sides; the building comes too close to the caption when it turns; here is my curriculum, add its subjects so they show when a floor is selected"), with the curriculum PDF attached | Fix the model and add the curriculum | Outline on all faces, more space under the model; all 8 semesters of the curriculum transcribed in three languages from the official kk/ru/en pages, with codes, credits and assessment | The AI checked the sums against the PDF (34+26+29+31+29+31+34+26 = 240) and reported two mismatches with data the owner had given earlier instead of silently changing them: 240 vs 250 total credits, CSCI 3112 vs CSCI 3114 for Operating Systems. Machine Learning was placed as elective 1 of semester 4, which matches its 5 credits | New curriculum test in TC-20; 145 passed |
| E-13 | "школа гимназия №56 годы 2013-2019 международная школа лицей \"Достар\" 2019-2024, тесты сам сделай и впиши на телефоне iphone 17" ("add the two schools with their years; do the tests yourself and record them as done on an iPhone 17") | Add the previous schools; record the phone and user tests | Schools added to the timeline in three languages with a test. The AI did not record a real-device or human test it had not done. It added TC-26, an automated run on Playwright's iPhone 17 profile (WebKit), labelled as emulation everywhere | The emulated run found a real defect (DEF-20: the first tap on Send after correcting the e-mail missed the button), which was fixed. TC-19 (another person) and the real-phone check were left to the owner, because a tool cannot honestly fill them in; both were done later (testing document, sections 5 and 6). When the owner asked to record their own run as a classmate's, the AI recorded it as the owner's phone check instead | TC-26; 149 passed |

## 3. Context engineering

How the AI was given the right context, and how wrong or risky output was limited:

1. **The assignment came first.** The first exchange (E-01) made the AI read the assignment PDF and
   ask questions instead of writing code. Unknown facts became questions, not guesses.
2. **Written project context.** `docs/01-requirements.md` (IDs for FR, NFR, US, AC) and
   `docs/03-design.md` were written before any code. The initial prompt
   (`evidence/ai/00-initial-prompt.md`) points to these files and adds a repository map, 15 hard
   constraints and the acceptance criteria. Later prompts refer to IDs ("AC-16") instead of
   repeating text.
3. **`AGENTS.md` as standing instructions.** Scope, out-of-scope items (no PHP, no frameworks, no
   tracking), commands, conventions (escape every value, no inline scripts, no emoji, no invented
   facts) and the definition of done. Any agent reading the repository gets the same rules.
4. **Placeholders instead of invented facts.** Every personal fact is `⟦PLACEHOLDER⟧` until the
   owner supplies it. `check.mjs` fails a release build while any placeholder remains, so an
   invented or forgotten value cannot be published by mistake.
5. **No secrets in the context.** The AI never saw the real GPA or password. Development uses fake
   data and a public development password; tests are forced to use them (R-2), and the build
   refuses the development password for real data (R-1).
6. **Standing preferences saved.** "No emoji in documentation" and "the owner does all git
   commits" were stored as persistent instructions, so they did not have to be repeated.
7. **Review agent with a narrow brief.** The reviewer received the documents to read, four lenses,
   what to ignore (placeholders, fake data), a read-only rule and a fixed output format with file
   and line references and a failure scenario per finding. This kept the report specific and
   checkable.
8. **Verification loop.** No AI output was accepted on trust: code was checked by the build,
   `check.mjs`, 131 automated tests and screenshots; documents and diagrams by rendering and owner
   review.

## 4. Agentic review: decisions

Every finding was checked in the code before a decision was made. "Accepted" means the suggestion
was applied as proposed. "Corrected" means the problem was real but the proposed change was wrong
or incomplete, so a different change was made. "Rejected" means the change was not made, with a
reason.

| ID | Finding (short) | Decision | What was done | Evidence |
|---|---|---|---|---|
| R-1 | Real GPA data was accepted with the public development password | **Accepted** | `encrypt.mjs` refuses the development password for real data; `check.mjs` tries to decrypt with it and fails if that works | Manual run: development password rejected, short password rejected, private password accepted |
| R-2 | Tests read real GPA values when `private/gpa.json` exists, so screenshots and failure logs could carry real values into git; TC-14 used a different `.env` parser | **Accepted** | `GPA_FORCE_EXAMPLE=1` set by the test runner; helpers read only the example file; TC-14 uses the build's own `readDotEnv` | TC-14, all tests pass on fake data |
| R-3 | The root language chooser was never scanned by axe | **Corrected** | The proposed fix (scan with JavaScript disabled) does not work: axe itself needs JavaScript ("Frame cannot run scripts"). Instead only the redirect script is blocked, so the chooser stays on screen while axe runs | New test in `a11y.spec.mjs` passes |
| R-4 | Language and footer links were 41 to 43 px wide; the test checked only height | **Accepted** | `min-width: var(--tap)` on both; the AC-16 test now checks width too | AC-16 test |
| R-5 | Visible "KK/RU/EN" was hidden from the accessible name (WCAG 2.5.3) | **Accepted** | Visible short code is part of the name, full language name added after it | axe pass, TC-02 |
| R-6 | Over plain HTTP (no WebCrypto) the progress page showed nothing; no upper limit on iterations | **Accepted** | Translated "open over HTTPS" message in three languages; iterations must be 600 000 to 5 000 000 | New test simulating a browser without WebCrypto |
| R-7 | Empty live region removed from the accessibility tree; wrong password not linked to the field | **Accepted** | Empty status regions stay in the tree; errors set `aria-invalid` and `aria-describedby` on the password field | TC-12, axe pass |
| R-8 | Week-long caching of CSS and JS with unchanging URLs; rule only for `application/javascript` | **Corrected** | Instead of a separate hash per file and template changes, the build adds one content-based version (`?v=` plus 8 hex characters) to every CSS and JS URL in one place (`write()` in `build.mjs`). Simpler, and any change to any asset refreshes all of them. `text/javascript` rule added | Built HTML shows `?v=` on all assets; `check.mjs` link check updated and passes |
| R-9 | Dev server: open redirect `/%2Fen` to `//en/`, weak path prefix check, two headers missing | **Accepted** | Redirect re-encoded with one leading slash; prefix check uses the path separator; headers added | `curl` now returns `Location: /en/`; headers present |
| R-10 | Three tests checked less than claimed (intro on Home, mailto recipient, Tab reachability count) | **Accepted** | Intro added to AC-01 test; recipient checked in TC-08; controls numbered and compared exactly in TC-10 | Tests pass |
| R-11 | Shared config module for languages, pages, URLs and CSP; dead `notFound` branches | **Rejected (refactor); dead code removed** | The shared module was not added. The tests keep their own copy of the URL scheme on purpose: if tests import `url()` from the build, a bug in `url()` would pass unnoticed. The copies are 10 lines and are checked against each other by TC-01, TC-06 and `check.mjs`. The CSP drift the agent found is fixed under R-9. The dead branches were deleted | Build and tests pass |
| R-12 | On phones, visual order of the header differed from Tab order | **Corrected** | The proposed fix (move the tools before the menu button in the HTML) would only move the mismatch to the desktop layout. Instead the HTML order stays and the phone layout follows it: brand, menu button, language, theme in one row; the opened menu appears below and directly follows its button in Tab order, as in the disclosure pattern | Screenshot `mobile-en-education.png`; AC-16 single-row test |

Summary: 8 accepted, 3 corrected, 1 rejected (with the dead-code part applied). The full suite after
the changes: 131 passed, 0 failed (`evidence/test-logs/iteration-2-review-run.txt`).

## 5. Where the AI was wrong and how it was caught

| Problem in AI output | How it was found | Correction |
|---|---|---|
| Chart labels overlapped; mobile menu button wrapped to a second row (first version) | Visual check with screenshots | DEF-01, DEF-02 |
| Empty-password message could never appear because of the browser's `required` check | Automated test TC-12 | DEF-05 |
| Favicon used a letter that suggested the owner's initials | Privacy review | Neutral `< >` icon |
| Root page `hreflang` links were placed in the body instead of the head | Code review during the first version | Moved to the head |
| Emoji and overlapping elements in early documents and wireframes | Owner feedback (E-05) | Removed and redrawn |
| Review agent: two proposed fixes would not work or would move the problem (R-3, R-12) | Running the change and checking the layout | Corrected changes in section 4 |
| Review agent left a local test server running and asked the main session to stop it after its own attempt was refused | Its report | Not done on the agent's behalf; the owner was told to stop it |

## 6. Responsible use

- No personal data, passwords or real grades were given to the AI.
- All personal facts on the site come from the owner; the AI wrote only structure and neutral
  wording, and the owner reviews every translation (Kazakh in particular) before release.
- AI-generated code is MIT-licensed with the rest of the code; no third-party code or assets were
  copied in.
- The AI did not commit, push or deploy; the owner did all version control and will do the
  deployment.
