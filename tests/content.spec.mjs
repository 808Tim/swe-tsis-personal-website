// TC-20 content pages (AC-06 … AC-09), TC-21 no grades on public pages (AC-07, C-03).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { LANGS, PAGES, url, strings, gpaValues, ROOT } from './helpers.mjs';

const profile = JSON.parse(readFileSync(path.join(ROOT, 'content', 'profile.json'), 'utf8'));

test.describe('TC-20 content pages', () => {
  for (const lang of LANGS) {
    test(`education timeline, subjects and credits — ${lang} (AC-06, AC-07)`, async ({ page }) => {
      const s = strings[lang];
      await page.goto(url('education', lang));
      const steps = page.locator('.timeline > li h3');
      await expect(steps).toHaveText([s.education.university.name]);
      await expect(page.locator('.timeline')).toContainText(s.education.university.major);

      const semesters = page.locator('section.semester');
      await expect(semesters).toHaveCount(profile.semesters.length);
      for (const [i, sem] of profile.semesters.entries()) {
        const cards = semesters.nth(i).locator('.subject-card');
        await expect(cards).toHaveCount(sem.subjects.length);
        for (const [j, id] of sem.subjects.entries()) {
          await expect(cards.nth(j).locator('h4')).toHaveText(s.subjects[id].name);
          await expect(cards.nth(j)).toContainText(s.subjects[id].desc);
          await expect(cards.nth(j).locator('.credits')).not.toBeEmpty();
        }
      }
      await expect(page.locator('progress').first()).toHaveAttribute('max', String(profile.credits.total));
    });

    test(`project cards and safe external links — ${lang} (AC-08)`, async ({ page }) => {
      await page.goto(url('projects', lang));
      const cards = page.locator('.project-card');
      await expect(cards).toHaveCount(profile.projects.length);
      for (const [i, p] of profile.projects.entries()) {
        const card = cards.nth(i);
        await expect(card.locator('h2')).toHaveText(strings[lang].projects.items[p.id].title);
        await expect(card.locator('.tags li')).toHaveText(p.tags);
      }
      for (const link of await page.locator('main a[href^="http"]').all()) {
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
    });

    test(`activities show three labelled sections — ${lang} (AC-09)`, async ({ page }) => {
      const a = strings[lang].activities;
      await page.goto(url('activities', lang));
      for (const [id, title, list] of [
        ['hobbies-title', a.hobbiesTitle, a.hobbies],
        ['achievements-title', a.achievementsTitle, a.achievements],
        ['extra-title', a.extraTitle, a.extra],
      ]) {
        const section = page.getByRole('region', { name: title });
        await expect(section.locator(`#${id}`)).toHaveText(title);
        await expect(section.locator('li')).toHaveCount(list.length);
      }
    });
  }
});

test('TC-21 no grade or GPA value appears on any public page (AC-07)', async ({ page }) => {
  const valueRegex = (v) => new RegExp(`(?<![\\d.])${v.replace('.', '\\.')}(?!\\d)`);
  for (const lang of LANGS) {
    for (const id of Object.keys(PAGES).filter((p) => p !== 'progress')) {
      await page.goto(url(id, lang));
      const html = await page.content();
      for (const v of gpaValues) expect(html, `${lang} ${id}`).not.toMatch(valueRegex(v));
    }
  }
});

test.describe('TC-24 study-path building (FR-04, AC-06, AC-07)', () => {
  test('floors select a semester; drawing and buttons stay in sync; panels follow @cross', async ({ page }) => {
    const sems = profile.study.totalSemesters;
    await page.goto(url('education', 'en'));
    await expect(page.locator('.building .floor')).toHaveCount(sems);
    await expect(page.locator('.floor-btn')).toHaveCount(sems);
    // Default: the latest semester with listed subjects.
    const latest = String(Math.max(...profile.semesters.map((s) => s.n)));
    await expect(page.locator(`.floor-btn[data-sem="${latest}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`#sem-${latest}`)).toBeVisible();
    await expect(page.locator('.floor-panel:visible')).toHaveCount(1);

    // Button selects; panel and drawing follow.
    await page.locator('.floor-btn[data-sem="2"]').click();
    await expect(page.locator('#sem-2')).toBeVisible();
    await expect(page.locator(`#sem-${latest}`)).toBeHidden();
    await expect(page.locator('.building .floor[data-sem="2"]')).toHaveClass(/is-selected/);

    // Clicking a floor in the drawing selects it and moves focus to its button.
    await page.locator('.building .floor[data-sem="7"] .f-front').click({ force: true });
    await expect(page.locator('#sem-7')).toBeVisible();
    await expect(page.locator('.floor-btn[data-sem="7"]')).toBeFocused();

    // Arrow keys move between floors.
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.floor-btn[data-sem="6"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#sem-6')).toBeVisible();
  });

  test('statuses match the study plan: built, scaffolding, outline', async ({ page }) => {
    const { current, totalSemesters } = profile.study;
    await page.goto(url('education', 'ru'));
    await expect(page.locator('.building .floor.is-done')).toHaveCount(current - 1);
    await expect(page.locator('.building .floor.is-current')).toHaveCount(1);
    await expect(page.locator('.building .floor.is-current .scaffold')).toHaveCount(1);
    await expect(page.locator('.building .floor.is-planned')).toHaveCount(totalSemesters - current);
    await expect(page.locator('.building title')).not.toBeEmpty();
  });

  test('without JavaScript the drawing is static and every semester panel is listed', async ({ browser }) => {
    test.skip(Boolean(process.env.BASE_URL), 'InfinityFree needs JavaScript on the first visit (L-1)');
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(url('education', 'kk'));
    await expect(page.locator('.floor-nav')).toBeHidden();
    await expect(page.locator('.floor-panel:visible')).toHaveCount(profile.study.totalSemesters);
    await ctx.close();
  });
});
