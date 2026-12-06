// TC-20 content pages (AC-06 … AC-09), TC-21 no grades on public pages (AC-07, C-03).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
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
      // Oldest first: schools from the earliest, then the university (the current stage).
      await expect(steps).toHaveText([...s.education.schools.map((sc) => sc.name).reverse(), s.education.university.name]);
      await expect(page.locator('.timeline > li.is-current h3')).toHaveText(s.education.university.name);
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

    test(`every semester lists its curriculum with credit totals — ${lang} (AC-06)`, async ({ page }) => {
      await page.goto(url('education', lang));
      for (const [i, rows] of profile.curriculum.entries()) {
        const plan = page.locator(`#sem-${i + 1} table.plan`);
        await expect(plan.locator('caption')).toHaveText(strings[lang].education.planTitle);
        await expect(plan.locator('tbody tr')).toHaveCount(rows.length);
        const total = rows.reduce((sum, r) => sum + r.credits, 0);
        await expect(plan.locator('tfoot td')).toHaveText(String(total));
        await expect(plan.locator('tr.is-featured')).toHaveCount(rows.filter((r) => r.subject).length);
      }
      // The four years of the curriculum add up to 240 credits.
      expect(profile.curriculum.flat().reduce((sum, r) => sum + r.credits, 0)).toBe(240);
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
    // With JavaScript the 3D model replaces the flat drawing.
    await expect(page.locator('.b3d-scene')).toBeVisible();
    await expect(page.locator('.b3d .f3d')).toHaveCount(sems);
    await expect(page.locator('.b3d-hint')).toHaveText(strings.en.education.rotateHint);
    // Nothing is selected at first; a hint invites the visitor to pick a floor.
    await expect(page.locator('.floor-btn[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('.floor-panel:visible')).toHaveCount(0);
    await expect(page.locator('.floor-hint')).toHaveText(strings.en.education.floorHint);
    const latest = String(Math.max(...profile.semesters.map((s) => s.n)));
    await page.locator(`.floor-btn[data-sem="${latest}"]`).click();
    await expect(page.locator(`#sem-${latest}`)).toBeVisible();
    await expect(page.locator('.floor-panel:visible')).toHaveCount(1);
    await expect(page.locator('.floor-hint')).toBeHidden();

    // Button selects; panel and drawing follow.
    await page.locator('.floor-btn[data-sem="2"]').click();
    await expect(page.locator('#sem-2')).toBeVisible();
    await expect(page.locator(`#sem-${latest}`)).toBeHidden();
    await expect(page.locator('.b3d .f3d[data-sem="2"]')).toHaveClass(/is-selected/);

    // Dragging turns the model and does not select a floor.
    const box = await page.locator('.b3d-scene').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('.b3d')).toHaveAttribute('style', /--ry/);
    await expect(page.locator('#sem-2')).toBeVisible();

    // Clicking a floor in the model selects it and moves focus to its button.
    await page.locator('.b3d .f3d[data-sem="7"] .face-front').click({ force: true });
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
    await expect(page.locator('.building')).toBeVisible();
    await expect(page.locator('.b3d-scene')).toBeHidden();
    await expect(page.locator('.floor-panel:visible')).toHaveCount(profile.study.totalSemesters);
    await ctx.close();
  });
});

test.describe('TC-25 project architecture drawings and milestones (AC-08, AC-09)', () => {
  test('each project opens an architecture drawing; the owner\'s part is marked @cross', async ({ page }) => {
    await page.goto(url('projects', 'en'));
    for (const [i, p] of profile.projects.entries()) {
      const card = page.locator('.project-card').nth(i);
      const svg = card.locator('svg.arch').filter({ visible: true }); // wide or tall, whichever the screen shows
      await expect(card.locator('svg.arch')).toHaveCount(2);
      for (const closed of await card.locator('svg.arch').all()) await expect(closed).toBeHidden();
      await card.locator('summary').click();
      await expect(svg).toBeVisible();
      await expect(svg.locator('.arch-node')).toHaveCount(p.arch.nodes.length);
      await expect(svg.locator('.arch-edge')).toHaveCount(p.arch.edges.length);
      await expect(svg.locator('.arch-node.is-mine')).toHaveCount((p.arch.mine || []).length);
      await expect(svg.locator('title')).toHaveText(strings.en.projects.items[p.id].archSummary);
      await expect(card.locator('.arch-text')).toHaveText(strings.en.projects.items[p.id].archSummary);
    }
    // Opened drawings pass the accessibility scan too.
    const found = (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze())
      .violations.filter((v) => ['serious', 'critical'].includes(v.impact));
    expect(found).toEqual([]);
  });

  test('milestones are listed in order with their status @cross', async ({ page }) => {
    await page.goto(url('activities', 'ru'));
    const items = page.locator('.milestones > li');
    await expect(items).toHaveCount(profile.milestones.length);
    for (const [i, m] of profile.milestones.entries()) {
      await expect(items.nth(i)).toHaveClass(new RegExp(`is-${m.status}`));
      await expect(items.nth(i).locator('.milestone-when')).toHaveText(strings.ru.activities.milestones[m.key].when);
      await expect(items.nth(i).locator('.milestone-text')).toHaveText(strings.ru.activities.milestones[m.key].text);
    }
    await expect(page.locator('.milestone.is-current')).toHaveCount(1);
  });
});
