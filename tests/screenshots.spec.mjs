// Generates evidence screenshots: every page × language × desktop/mobile.
// Run alone: npm run screenshots   (npm test also runs it, as the "screens" project)
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { LANGS, PAGES, url, PASSWORD, ROOT } from './helpers.mjs';

const OUT = path.join(ROOT, 'evidence', 'screenshots', process.env.SHOT_SET || 'local');
const SIZES = { desktop: { width: 1440, height: 900 }, mobile: { width: 375, height: 812 } };

for (const [device, viewport] of Object.entries(SIZES)) {
  for (const lang of LANGS) {
    test(`${device} ${lang} @screens`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', colorScheme: 'light' });
      const page = await ctx.newPage();
      for (const id of Object.keys(PAGES)) {
        await page.goto(url(id, lang));
        await page.screenshot({ path: path.join(OUT, `${device}-${lang}-${id}.png`), fullPage: true });
      }
      // The live site holds real data behind the owner's password: no unlocked screenshot there.
      if (process.env.BASE_URL) { await ctx.close(); return; }
      await page.goto(url('progress', lang));
      await page.fill('#vault-password', PASSWORD);
      await page.locator('.vault-form button[type="submit"]').click();
      await expect(page.locator('.vault-result')).toBeVisible({ timeout: 15_000 });
      await page.screenshot({ path: path.join(OUT, `${device}-${lang}-progress-unlocked.png`), fullPage: true });
      await ctx.close();
    });
  }
}

test('dark theme and 404 @screens', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: SIZES.desktop, reducedMotion: 'reduce', colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(url('home', 'en'));
  await page.screenshot({ path: path.join(OUT, 'desktop-en-home-dark.png'), fullPage: true });
  await page.goto('/missing-page/');
  await page.screenshot({ path: path.join(OUT, 'desktop-404.png'), fullPage: true });
  await ctx.close();
});
