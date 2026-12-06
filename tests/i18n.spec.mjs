// TC-02 language switch keeps the page, TC-03 lang/title/metadata, FR-03 root detection.
import { test, expect } from '@playwright/test';
import { LANGS, PAGES, url, strings } from './helpers.mjs';

test.describe('TC-02 language switching (AC-03)', () => {
  for (const id of Object.keys(PAGES)) {
    test(`switcher keeps the "${id}" page @cross`, async ({ page }) => {
      await page.goto(url(id, 'ru'));
      await page.locator('.lang-switch a[data-lang="kk"]').click();
      await expect(page).toHaveURL(url(id, 'kk'));
      await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
      await page.locator('.lang-switch a[data-lang="en"]').click();
      await expect(page).toHaveURL(url(id, 'en'));
      await expect(page.locator('.lang-switch a[aria-current="true"]')).toHaveAttribute('data-lang', 'en');
    });
  }
});

test.describe('TC-03 language attribute, title and metadata (NFR-08)', () => {
  for (const lang of LANGS) {
    for (const id of Object.keys(PAGES)) {
      test(`${lang} ${id}`, async ({ page }) => {
        await page.goto(url(id, lang));
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        const title = id === 'home' ? strings[lang].meta.siteTagline : strings[lang].pages[id].title;
        await expect(page).toHaveTitle(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', strings[lang].pages[id].description);
        await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(4);
        const charset = await page.evaluate(() => document.characterSet);
        expect(charset).toBe('UTF-8');
      });
    }
  }

  test('Kazakh-specific letters are present and rendered as text', async ({ page }) => {
    await page.goto(url('home', 'kk'));
    const text = await page.locator('body').innerText();
    for (const ch of ['ә', 'ғ', 'қ', 'ң', 'ө', 'ұ', 'ү', 'і']) expect(text).toContain(ch);
  });
});

test.describe('FR-03 root language detection (AC-04, AC-05)', () => {
  test('browser language ru → /ru/', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'ru-RU' });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page).toHaveURL('/ru/');
    await ctx.close();
  });

  test('unsupported browser language → /kk/', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'de-DE' });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page).toHaveURL('/kk/');
    await ctx.close();
  });

  test('a language chosen earlier wins over the browser language', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'ru-RU' });
    const page = await ctx.newPage();
    await page.goto(url('home', 'ru'));
    await page.locator('.lang-switch a[data-lang="en"]').click();
    await page.goto('/');
    await expect(page).toHaveURL('/en/');
    await ctx.close();
  });

  test('without JavaScript the root offers three language buttons', async ({ browser }) => {
    test.skip(Boolean(process.env.BASE_URL), 'InfinityFree answers the first visit with an anti-bot page that needs JavaScript (known host limitation)');
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('.chooser-list a')).toHaveCount(3);
    await ctx.close();
  });
});
