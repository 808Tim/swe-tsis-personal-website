// TC-05 responsive layouts (NFR-01, AC-16), mobile menu, theme persistence (AC-20).
import { test, expect } from '@playwright/test';
import { LANGS, PAGES, url } from './helpers.mjs';

const SIZES = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

test.describe('TC-05 no horizontal scrolling', () => {
  for (const size of SIZES) {
    test(`${size.width}px — all pages, all languages @cross`, async ({ page }) => {
      await page.setViewportSize(size);
      for (const lang of LANGS) {
        for (const id of Object.keys(PAGES)) {
          await page.goto(url(id, lang));
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect(overflow, `${lang} ${id}`).toBeLessThanOrEqual(0);
        }
      }
    });
  }
});

test('AC-16 mobile: menu button opens navigation, targets are at least 44 x 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(url('education', 'en'));
  const toggle = page.locator('.nav-toggle');
  await expect(page.locator('#site-nav')).toBeHidden();
  await expect(toggle).toHaveAccessibleName(/Menu/);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#site-nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-nav')).toBeHidden();
  await toggle.click();
  // Header must stay a single row on a phone.
  const headerBox = await page.locator('.brand').boundingBox();
  const toggleBox = await toggle.boundingBox();
  expect(Math.abs(headerBox.y - toggleBox.y)).toBeLessThan(10);
  for (const sel of ['.nav-toggle', '.theme-toggle', '.lang-switch a', '#site-nav a', '.btn', '.footer-links a']) {
    for (const box of await page.locator(sel).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))) {
      if (box.width === 0) continue;
      expect(box.height, sel).toBeGreaterThanOrEqual(44);
      expect(box.width, sel).toBeGreaterThanOrEqual(44);
    }
  }
});

test('navigation works without JavaScript (NFR-10)', async ({ browser }) => {
  test.skip(Boolean(process.env.BASE_URL), 'InfinityFree answers the first visit with an anti-bot page that needs JavaScript (known host limitation)');
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  const page = await ctx.newPage();
  await page.goto(url('home', 'ru'));
  await expect(page.locator('#site-nav')).toBeVisible();
  await expect(page.locator('#profile-name')).toBeVisible();
  await ctx.close();
});

test('AC-20 theme choice persists across pages @cross', async ({ page }) => {
  await page.goto(url('home', 'en'));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('.theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto(url('projects', 'kk'));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
