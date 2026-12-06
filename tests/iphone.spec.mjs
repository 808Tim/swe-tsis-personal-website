// TC-26 emulated iPhone 17: Playwright's iPhone 17 profile (WebKit engine, 402 x 874 screen,
// touch, mobile user agent). This is an automated emulation, not a real device and not a person;
// the manual test with another person is TC-19.
// Run locally:  npx playwright test --project=iphone
// Run live:     BASE_URL=https://swe-tsis.freedev.app npx playwright test --project=iphone
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { LANGS, PAGES, url, strings, ROOT } from './helpers.mjs';

const OUT = path.join(ROOT, 'evidence', 'screenshots', process.env.BASE_URL ? 'iphone17-emulated-live' : 'iphone17-emulated-local');

test.describe('TC-26 emulated iPhone 17 @iphone', () => {
  for (const lang of LANGS) {
    test(`every page fits the screen and loads its assets — ${lang}`, async ({ page }) => {
      const failed = [];
      page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) failed.push(`${r.status()} ${r.url()}`); });
      for (const id of Object.keys(PAGES)) {
        await page.goto(url(id, lang));
        await expect(page.locator('main h1')).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${lang} ${id} horizontal overflow`).toBeLessThanOrEqual(1);
        await page.screenshot({ path: path.join(OUT, `${lang}-${id}.png`) });
      }
      expect(failed).toEqual([]);
    });
  }

  test('scripted run of the five TC-19 tasks', async ({ page }) => {
    const ru = strings.ru;
    // 1. Find the university and the major (through the phone menu).
    await page.goto(url('home', 'ru'));
    await page.locator('.nav-toggle').tap();
    await expect(page.locator('.nav-toggle')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#site-nav a', { hasText: ru.nav.education }).tap();
    await expect(page.locator('.timeline')).toContainText(ru.education.university.name);
    await expect(page.locator('.timeline')).toContainText(ru.education.university.major);
    for (const sc of ru.education.schools) await expect(page.locator('.timeline')).toContainText(sc.name);
    // The study-path model is shown and a floor opens its semester with the curriculum.
    await expect(page.locator('.b3d-scene')).toBeVisible();
    await page.locator('.floor-btn[data-sem="4"]').tap();
    await expect(page.locator('#sem-4 table.plan')).toBeVisible();

    // 2. Switch language and reach Projects in that language.
    await page.locator('.lang-switch a[data-lang="en"]').tap();
    await expect(page).toHaveURL(/\/en\/education\/$/);
    await page.locator('.nav-toggle').tap();
    await page.locator('#site-nav a', { hasText: strings.en.nav.projects }).tap();
    await expect(page).toHaveURL(/\/en\/projects\/$/);
    await expect(page.locator('main h1')).toHaveText(strings.en.pages.projects.title);
    // Architecture drawings: the phone gets the tall version that fits the card (DEF-21).
    for (const card of await page.locator('.project-card').all()) {
      await card.locator('summary').tap();
      await expect(card.locator('svg.arch--tall')).toBeVisible();
      await expect(card.locator('svg.arch--wide')).toBeHidden();
      const sideways = await card.locator('.arch-scroll').evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(sideways, 'architecture drawing scrolls sideways').toBeLessThanOrEqual(1);
    }
    await page.locator('.project-card').first().screenshot({ path: path.join(OUT, 'en-projects-architecture.png') });

    // 3. Find one hobby and one achievement.
    await page.goto(url('activities', 'kk'));
    await expect(page.locator('#hobbies-title')).toBeVisible();
    await expect(page.getByRole('region', { name: strings.kk.activities.hobbiesTitle }).locator('li').first()).toBeVisible();
    await expect(page.getByRole('region', { name: strings.kk.activities.achievementsTitle }).locator('li').first()).toBeVisible();

    // 4. Contact form: invalid e-mail first, then a valid message.
    await page.goto(url('contact', 'ru'));
    await page.locator('#cf-name').fill('Тест');
    await page.locator('#cf-email').fill('test@mail');
    await page.locator('#cf-message').fill('Проверка формы с телефона.');
    await page.locator('.contact-form button[type="submit"]').tap();
    await expect(page.locator('#cf-email-error')).toHaveText(ru.contact.errors.emailInvalid);
    await page.locator('#cf-email').fill('test@example.com');
    await page.locator('.contact-form button[type="submit"]').tap();
    await expect(page.locator('.mailto-fallback')).toHaveAttribute('href', /^mailto:/);

    // 5. Find the privacy statement from the footer.
    await page.goto(url('home', 'ru'));
    await page.locator('footer a', { hasText: ru.footer.privacy }).tap();
    await expect(page.locator('#privacy-title')).toBeVisible();
  });
});
