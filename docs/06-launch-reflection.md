# 6. Deployment, launch evidence and reflection (T8)

## 6.1 Deployment procedure

1. An InfinityFree hosting account was created with the free subdomain `swe-tsis.freedev.app`.
   Nothing was bought. Free subdomains are covered by InfinityFree's system-wide certificate,
   so HTTPS works without a custom certificate.
2. The release build was made locally: `npm run build` with the real private data
   (`private/gpa.json`, git-ignored) and a random password from `.env` (git-ignored). The build
   refuses the development password for real data.
3. `npm run check` (release mode) passed. It confirms that no placeholder, plain GPA value, `.env`
   or `private/` file is in `dist/`, that all internal links and assets resolve, and that the real
   data does not open with the development password.
4. The contents of `dist/` were uploaded to `htdocs/` through the InfinityFree File Manager. Each
   redeployment cleared `htdocs/` first, so no stale files remained.
5. The public URL was tested in a real browser (section 6.3). Live screenshots were then taken
   again with the same script as the local ones.

## 6.2 Launch record

| Item | Value |
|---|---|
| Public URL | https://swe-tsis.freedev.app/ (HTTPS; HTTP redirects to HTTPS) |
| Languages | `/kk/`, `/ru/`, `/en/`; `/` picks the stored or browser language, otherwise Kazakh |
| First launch | 5 December 2026 |
| Final release upload | 6 December 2026 (iteration 3: study-path building, curriculum, motion) |
| Repository | https://github.com/808Tim/swe-tsis-personal-website (public) |
| Release tag | `v1.0.1` on the final commit (`v1.0.0` was the first release on 6 December 2026; `v1.0.1` adds the education timeline layout); the commit identifier is recorded in `04_Demo.txt` |
| Screenshots | `evidence/screenshots/live/` (every page in three languages, desktop and mobile, dark theme, 404) |
| Live test log | `evidence/test-logs/live-run.txt` |

## 6.3 Checks on the hosted site

The deployed site was checked for every language, navigation path, asset, form and mobile
layout (details in `04-testing.md`, section 6):

- The automated suite was run against the public URL in Chrome: 83 passed, 5 skipped, 0 failed.
  The emulated iPhone 17 run (TC-26) on the public URL: 4 passed. The owner checked the site and the
  encrypted page with the real password on a real iPhone 16 Pro Max, and another person completed
  the manual test (TC-19) on an iPhone 17.
  The skipped tests need either a visit without JavaScript (see L-1) or the development password.
  The real data is protected by the owner's password, which tools never receive.
- HTTPS, the redirect, security headers (CSP, `X-Content-Type-Options`, `X-Frame-Options`),
  Kazakh and Cyrillic text, the root language choice, the 404 page, the blocked directory listing
  and the blocked private files were checked one by one.
- The contact form was tested on the live site: per-field errors in each language, then a valid
  `mailto:` message.
- The no-horizontal-scroll check ran at 375, 768 and 1440 px on every page in every language.

## 6.4 Hosting limitations

- **L-1. JavaScript is required on the first visit.** InfinityFree answers the first request with
  an anti-bot page that sets a cookie with JavaScript. Visitors without JavaScript cannot reach the
  site, although every public page works without JavaScript locally.
- **L-2. Non-browser clients are blocked.** `curl` and similar tools get an empty response, so
  live checks use a real browser.
- **L-3. The first response for every new visitor is the host's page.** The real status code
  arrives after one reload.
- **L-4. The HTTP-to-HTTPS redirect is a 307 from the host**, not the 301 configured in
  `.htaccess`; visitors see the same result.
- No server-side code is used. The free plan has no `mail()`, which is why the form opens a
  `mailto:` message. The encrypted page cannot limit password attempts, so a long random password
  and slow key derivation stand in for a lockout (DD-04).

## 6.5 Reflection

My first prompt was a long, structured brief rather than a request for "a personal website". It
contained the requirements with IDs, the repository map, the build design, the encryption format
and a rule not to invent personal facts. The first usable output was therefore a working skeleton,
not a finished site: five pages in three languages, a build script, the encrypted progress page and
placeholders such as ⟦NAME⟧ wherever a fact about me was needed. The release check refused to pass
while any placeholder remained, and that rule did more for the honesty of the content than any
review afterwards.

The largest change came after the first launch. The site worked and every test passed, but it
looked like many other student sites: profile cards and system fonts. In iteration 3 I replaced
the semester list with a drawing of a building where each floor is a semester. Built floors are
completed semesters, the floor in scaffolding is the current one and outlined floors are still
ahead. It later became a 3D model made with CSS transforms, with an assembly animation and the
full curriculum of each semester from the official KBTU working plan. I chose CSS 3D over a WebGL
library because the project rules allow no runtime packages and because the flat drawing stays as
a fallback. The AI proposed options; I made the decisions, and a backup was kept so that the 3D version
could be rolled back.

What I verified: 149 automated tests in Chrome, Firefox, WebKit and an emulated iPhone 17, covering navigation, language
switching, layouts at three widths, forms, the encrypted page, accessibility scans in both themes
and the study-path building. The same suite ran against the public URL. Several AI outputs were
wrong and were caught by tests or by checking sources. One test relied on a fragile letter-grade
pattern. Another assumed WebKit moves focus to links with Tab. A chosen display font turned out to
have no Kazakh letters, which I confirmed by reading the font files rather than trusting the
description. When I transcribed the curriculum, the totals disagreed with data I had given earlier
(240 against 250 credits and one course code). The AI reported this instead of changing it, and I
kept my own figures.

Remaining limitations: on InfinityFree the site needs JavaScript on the first visit, so the
no-JavaScript requirement holds only locally. The encrypted page cannot limit attempts. The Kazakh
text was reviewed by me, not by a professional translator. A person who had not seen the code completed
all five manual test tasks on her iPhone in about seven minutes without problems, and my own check
on a real phone found that the architecture drawings did not fit the screen, which was then fixed.

The next improvement I would make is linkable floors: an address such as `/education/#sem-4`
would open one semester directly, and the milestones timeline would link to the matching floors.
After that I would add data taken from GitHub at build time, such as project languages and the
date of the last update. It would be real information collected without any request from the
visitor's browser to a third party.
