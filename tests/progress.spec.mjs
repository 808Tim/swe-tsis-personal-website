// TC-11 … TC-15 encrypted Academic progress page (FR-11, AC-13 … AC-15, NFR-05).
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { LANGS, url, strings, gpaValues, PASSWORD, ROOT } from './helpers.mjs';
import { encryptProgress, readDotEnv } from '../tools/encrypt.mjs';

const valueRegex = (v) => new RegExp(`(?<![\\d.])${v.replace('.', '\\.')}(?!\\d)`);

test('TC-11 without the password no GPA value is in the page, scripts or network (AC-13)', async ({ page }) => {
  const bodies = [];
  page.on('response', async (res) => {
    if (res.url().endsWith('progress.enc.json')) return;
    try { bodies.push(await res.text()); } catch { /* redirects have no body */ }
  });
  await page.goto(url('progress', 'en'));
  await page.waitForLoadState('networkidle');
  bodies.push(await page.content());
  for (const v of gpaValues) for (const b of bodies) expect(b).not.toMatch(valueRegex(v));
  await expect(page.locator('.vault-result')).toBeHidden();
  await expect(page.locator('#vault-password')).toBeVisible();
});

test.describe('TC-12 wrong password (AC-14)', () => {
  for (const lang of LANGS) {
    test(`generic error in ${lang} @cross`, async ({ page }) => {
      await page.goto(url('progress', lang));
      await page.fill('#vault-password', 'not-the-password');
      await page.locator('.vault-form button[type="submit"]').click();
      await expect(page.locator('.vault-status')).toHaveText(strings[lang].progress.error, { timeout: 15_000 });
      await expect(page.locator('.vault-result')).toBeHidden();
    });
  }

  test('empty password asks for input', async ({ page }) => {
    await page.goto(url('progress', 'ru'));
    await page.locator('.vault-form button[type="submit"]').click();
    await expect(page.locator('.vault-status')).toHaveText(strings.ru.progress.emptyPassword);
  });
});

test('TC-13 correct password shows chart and table; Lock and reload hide them (AC-15) @cross', async ({ page }) => {
  test.skip(Boolean(process.env.BASE_URL), 'the live site holds real data; TC-13 is checked by hand there');
  await page.goto(url('progress', 'en'));
  await page.fill('#vault-password', PASSWORD);
  await page.locator('.vault-form button[type="submit"]').click();
  await expect(page.locator('.vault-result')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.data-table tbody tr')).toHaveCount(gpaValues.length);
  await expect(page.locator('.chart .chart-point')).toHaveCount(gpaValues.length);
  for (const v of gpaValues) await expect(page.locator('.data-table')).toContainText(v);
  await expect(page.locator('#vault-password')).toHaveValue('');

  await page.locator('.vault-lock').click();
  await expect(page.locator('.vault-result')).toBeHidden();
  await expect(page.locator('.data-table tbody tr')).toHaveCount(0);
  await expect(page.locator('.vault-status')).toHaveText(strings.en.progress.locked);

  await page.fill('#vault-password', PASSWORD);
  await page.locator('.vault-form button[type="submit"]').click();
  await expect(page.locator('.vault-result')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.locator('.vault-result')).toBeHidden();
});

test('TC-14 raw GPA data and the password never reach dist/ (release safety)', async () => {
  const dist = path.join(ROOT, 'dist');
  const walk = (dir) => readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const files = walk(dist);
  expect(files.some((f) => /gpa(\.example)?\.json$|\.env$/.test(f))).toBe(false);
  const secrets = [PASSWORD, (await readDotEnv(ROOT)).GPA_PASSWORD, process.env.GPA_PASSWORD].filter(Boolean);
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const secret of secrets) expect(text.includes(secret.trim()), path.relative(dist, f)).toBe(false);
  }
  // The project's own release checker must pass in development mode.
  expect(() => execFileSync(process.execPath, [path.join(ROOT, 'tools', 'check.mjs'), '--allow-placeholders'])).not.toThrow();
});

test('TC-15 tampered ciphertext is rejected; salt and IV differ on every encryption', async ({ page }) => {
  test.skip(Boolean(process.env.BASE_URL), 'needs the development password');
  await page.route('**/progress.enc.json', async (route) => {
    const res = await route.fetch();
    const blob = await res.json();
    const bytes = Buffer.from(blob.ciphertext, 'base64');
    bytes[0] ^= 0xff; // flip bits in the first byte
    blob.ciphertext = bytes.toString('base64');
    await route.fulfill({ response: res, json: blob });
  });
  await page.goto(url('progress', 'en'));
  await page.fill('#vault-password', PASSWORD);
  await page.locator('.vault-form button[type="submit"]').click();
  await expect(page.locator('.vault-status')).toHaveText(strings.en.progress.error, { timeout: 15_000 });
  await expect(page.locator('.vault-result')).toBeHidden();

  const a = await encryptProgress({ semesters: [{ n: 1, gpa: 3 }] }, 'x'.repeat(16));
  const b = await encryptProgress({ semesters: [{ n: 1, gpa: 3 }] }, 'x'.repeat(16));
  expect(a.salt).not.toBe(b.salt);
  expect(a.iv).not.toBe(b.iv);
  expect(a.ciphertext).not.toBe(b.ciphertext);
  expect(a.iterations).toBe(600000);
});

test('without WebCrypto (plain HTTP) the page explains why instead of showing nothing (NFR-10)', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window.crypto, 'subtle', { value: undefined }));
  await page.goto(url('progress', 'ru'));
  await expect(page.locator('.vault-status')).toHaveText(strings.ru.progress.unsupported);
  await expect(page.locator('.vault-form')).toBeHidden();
});

test('missing encrypted file shows a load error instead of breaking (NFR-10)', async ({ page }) => {
  await page.route('**/progress.enc.json', (route) => route.fulfill({ status: 404, body: 'not found' }));
  await page.goto(url('progress', 'kk'));
  await page.fill('#vault-password', PASSWORD);
  await page.locator('.vault-form button[type="submit"]').click();
  await expect(page.locator('.vault-status')).toHaveText(strings.kk.progress.loadError);
});
