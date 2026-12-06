// TC-01 navigation, TC-06 links and assets, TC-16 404 page.
import { test, expect } from '@playwright/test';
import { LANGS, PAGES, url, strings } from './helpers.mjs';

const NAV = ['home', 'education', 'projects', 'activities', 'contact'];

test.describe('TC-01 navigation (AC-01, AC-02, FR-14)', () => {
  for (const lang of LANGS) {
    test(`every menu item opens its page — ${lang} @cross`, async ({ page }) => {
      await page.goto(url('home', lang));
      for (const id of NAV) {
        await page.locator('#site-nav').getByRole('link', { name: strings[lang].nav[id], exact: true }).click();
        await expect(page).toHaveURL(url(id, lang));
        await expect(page.locator('#site-nav a[aria-current="page"]')).toHaveText(strings[lang].nav[id]);
      }
    });
  }

  test('home shows name, headline, intro and navigation without scrolling (AC-01)', async ({ page }) => {
    for (const size of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
      await page.setViewportSize(size);
      await page.goto(url('home', 'en'));
      for (const sel of ['h1', '.headline', '#about-title + p', '.site-header']) await expect(page.locator(sel)).toBeInViewport();
    }
  });

  test('home lists future plans and links to all sections (AC-02)', async ({ page }) => {
    await page.goto(url('home', 'ru'));
    await expect(page.locator('#plans-title')).toHaveText(strings.ru.home.plansTitle);
    const explore = page.locator('nav[aria-labelledby="explore-title"] a');
    await expect(explore).toHaveCount(5);
  });
});

test('TC-06 every internal link and asset returns 200 (DoD: no broken links)', async ({ page, request }) => {
  const seen = new Set();
  for (const lang of LANGS) {
    for (const id of Object.keys(PAGES)) {
      await page.goto(url(id, lang));
      const targets = await page.$$eval('a[href], link[href], script[src]', (els) =>
        els.map((e) => e.getAttribute('href') || e.getAttribute('src')));
      for (const t of targets) {
        if (!t.startsWith('/')) continue;
        const clean = t.split('#')[0];
        if (seen.has(clean)) continue;
        seen.add(clean);
        const res = await request.get(clean);
        expect(res.status(), clean).toBe(200);
      }
    }
  }
  expect(seen.size).toBeGreaterThan(20);
});

test('TC-16 unknown URL shows the 404 page in three languages (AC-19) @cross', async ({ page }) => {
  let res = await page.goto('/does-not-exist/');
  // On InfinityFree the first answer is the host's anti-bot page (200); the reload returns the real response.
  if (process.env.BASE_URL) res = await page.reload();
  expect(res.status()).toBe(404);
  for (const lang of LANGS) {
    await expect(page.locator(`.nf-block[lang="${lang}"] h1`)).toHaveText(strings[lang].pages.notFound.title);
    await expect(page.locator(`.nf-block[lang="${lang}"] a`)).toHaveAttribute('href', `/${lang}/`);
  }
});
