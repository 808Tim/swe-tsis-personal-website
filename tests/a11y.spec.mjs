// TC-09 automated accessibility (axe-core), TC-10 keyboard access, CSP violations (AC-17, AC-18, NFR-03, NFR-05).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LANGS, PAGES, url, PASSWORD } from './helpers.mjs';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const serious = (results) => results.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
const describe = (list) => list.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`).join('\n');

test.describe('TC-09 axe: no serious or critical violations (AC-18)', () => {
  for (const theme of ['light', 'dark']) {
    for (const lang of LANGS) {
      test(`${lang} — ${theme} theme`, async ({ browser }) => {
        const ctx = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce' });
        const page = await ctx.newPage();
        for (const id of Object.keys(PAGES)) {
          await page.goto(url(id, lang));
          const found = serious(await new AxeBuilder({ page }).withTags(TAGS).analyze());
          expect(found, `${lang} ${id}\n${describe(found)}`).toEqual([]);
        }
        await ctx.close();
      });
    }
  }

  test('unlocked progress page, contact form with errors, root and 404', async ({ page }) => {
    // The live site holds real data behind the owner's password, so the unlocked state is scanned locally only.
    if (!process.env.BASE_URL) {
      await page.goto(url('progress', 'en'));
      await page.fill('#vault-password', PASSWORD);
      await page.locator('.vault-form button[type="submit"]').click();
      await expect(page.locator('.vault-result')).toBeVisible({ timeout: 15_000 });
      expect(serious(await new AxeBuilder({ page }).withTags(TAGS).analyze())).toEqual([]);
    }

    await page.goto(url('contact', 'kk'));
    await page.locator('.contact-form button[type="submit"]').click();
    expect(serious(await new AxeBuilder({ page }).withTags(TAGS).analyze())).toEqual([]);

    await page.goto('/nope/');
    expect(serious(await new AxeBuilder({ page }).withTags(TAGS).analyze())).toEqual([]);
  });

  test('root language chooser (as shown when the redirect script does not run)', async ({ page }) => {
    // The root normally redirects at once; blocking only that script keeps the chooser on screen
    // while axe (which needs JavaScript) still runs.
    await page.route('**/lang-memory.js*', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('body[data-root] a[data-lang]')).toHaveCount(3);
    expect(serious(await new AxeBuilder({ page }).withTags(TAGS).analyze())).toEqual([]);
  });
});

test.describe('TC-10 keyboard access (AC-17)', () => {
  test('first Tab reaches the skip link, which moves focus to main content @cross', async ({ page, browserName }) => {
    await page.goto(url('education', 'ru'));
    const skip = page.locator('.skip-link');
    // WebKit, like Safari by default, skips links on Tab, so there the link is focused directly.
    if (browserName === 'webkit') await skip.focus();
    else await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('every interactive element is reachable by Tab and has a visible focus outline', async ({ page }) => {
    await page.goto(url('contact', 'en'));
    // Number every visible control, then check that Tab reaches each number.
    const total = await page.locator('a[href]:visible, button:visible, input:visible, textarea:visible')
      .evaluateAll((els) => { els.forEach((el, i) => { el.dataset.k = String(i); }); return els.length; });
    const reached = new Set();
    for (let i = 0; i < total + 5; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        const style = getComputedStyle(el);
        return { k: el.dataset.k, tag: el.outerHTML.slice(0, 80), outline: style.outlineStyle, width: parseFloat(style.outlineWidth) };
      });
      if (info.k === undefined) continue; // body or an element outside the list
      reached.add(info.k);
      expect(info.outline, info.tag).not.toBe('none');
      expect(info.width, info.tag).toBeGreaterThanOrEqual(2);
    }
    expect(reached.size).toBe(total);
  });
});

test('no Content-Security-Policy violations or script errors on any page', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|Refused/.test(m.text())) problems.push(m.text()); });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => console.error(`Refused (CSP): ${e.violatedDirective} ${e.blockedURI}`));
  });
  for (const lang of LANGS) for (const id of Object.keys(PAGES)) await page.goto(url(id, lang));
  expect(problems).toEqual([]);
});
