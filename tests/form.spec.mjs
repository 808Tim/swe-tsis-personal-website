// TC-07 validation messages in the page language, TC-08 mailto message (AC-10, AC-11, AC-12).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { LANGS, url, strings, ROOT } from './helpers.mjs';

const profile = JSON.parse(readFileSync(path.join(ROOT, 'content', 'profile.json'), 'utf8'));

test.describe('TC-07 contact form validation (AC-10)', () => {
  for (const lang of LANGS) {
    test(`empty form shows errors in ${lang} and focuses the first field @cross`, async ({ page }) => {
      await page.goto(url('contact', lang));
      await page.locator('.contact-form button[type="submit"]').click();
      const e = strings[lang].contact.errors;
      await expect(page.locator('#cf-name-error')).toHaveText(e.nameRequired);
      await expect(page.locator('#cf-email-error')).toHaveText(e.emailRequired);
      await expect(page.locator('#cf-message-error')).toHaveText(e.messageRequired);
      await expect(page.locator('#cf-name')).toBeFocused();
      await expect(page.locator('#cf-name')).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('#cf-name')).toHaveAttribute('aria-describedby', 'cf-name-error');
      await expect(page.locator('.form-status')).toHaveText(strings[lang].contact.summary);
    });
  }

  test('invalid email and short message are rejected with specific messages', async ({ page }) => {
    await page.goto(url('contact', 'en'));
    await page.fill('#cf-name', 'Aigerim');
    await page.fill('#cf-email', 'aigerim@mail');
    await page.fill('#cf-message', 'Hi');
    await page.locator('.contact-form button[type="submit"]').click();
    await expect(page.locator('#cf-email-error')).toHaveText(strings.en.contact.errors.emailInvalid);
    await expect(page.locator('#cf-message-error')).toHaveText(strings.en.contact.errors.messageLength);
    await expect(page.locator('#cf-name-error')).toBeHidden();
    await expect(page.locator('#cf-email')).toBeFocused();
  });

  test('a corrected field clears its error when the visitor leaves it', async ({ page }) => {
    await page.goto(url('contact', 'ru'));
    await page.locator('.contact-form button[type="submit"]').click();
    await page.fill('#cf-name', 'Тимур');
    await page.locator('#cf-email').focus();
    await expect(page.locator('#cf-name-error')).toBeHidden();
    await expect(page.locator('#cf-name')).not.toHaveAttribute('aria-invalid');
  });
});

test('TC-08 valid form prepares a mailto message (AC-11)', async ({ page }) => {
  await page.goto(url('contact', 'kk'));
  await page.fill('#cf-name', 'Айгерім');
  await page.fill('#cf-email', 'aigerim@example.com');
  await page.fill('#cf-message', 'Сәлеметсіз бе! Жобаңыз туралы сұрағым бар.');
  // The fallback link carries the same mailto URL the script opens.
  await page.locator('.contact-form button[type="submit"]').click();
  const href = await page.locator('.mailto-fallback').getAttribute('href');
  expect(href.split('?')[0]).toBe(`mailto:${profile.email}`);
  const params = new URLSearchParams(href.split('?')[1]);
  expect(params.get('subject')).toBe(strings.kk.contact.mailSubject);
  expect(params.get('body')).toContain('Сәлеметсіз бе!');
  expect(params.get('body')).toContain('aigerim@example.com');
  await expect(page.locator('.form-status')).toContainText(strings.kk.contact.success);
});

test('AC-12 privacy statement is linked from the footer of every page', async ({ page }) => {
  await page.goto(url('projects', 'en'));
  await page.locator('.site-footer').getByRole('link', { name: strings.en.footer.privacy }).click();
  await expect(page).toHaveURL(`${url('contact', 'en')}#privacy`);
  await expect(page.locator('#privacy-title')).toHaveText(strings.en.privacy.title);
  await expect(page.locator('#privacy')).toBeInViewport();
});
