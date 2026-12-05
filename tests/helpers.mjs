import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LANGS = ['kk', 'ru', 'en'];
export const PAGES = {
  home: '',
  education: 'education/',
  projects: 'projects/',
  activities: 'activities/',
  contact: 'contact/',
  progress: 'progress/',
};
export const url = (page, lang) => `/${lang}/${PAGES[page]}`;
export const strings = Object.fromEntries(
  LANGS.map((l) => [l, JSON.parse(readFileSync(path.join(ROOT, 'content', `${l}.json`), 'utf8'))]),
);

// Tests always run on the fake example data (GPA_FORCE_EXAMPLE=1 in playwright.config.mjs),
// so real GPA values can never appear in screenshots or test logs.
const gpaFile = path.join(ROOT, 'private', 'gpa.example.json');
export const gpaValues = JSON.parse(readFileSync(gpaFile, 'utf8')).semesters.map((s) => s.gpa.toFixed(2));
export { DEV_PASSWORD as PASSWORD } from '../tools/encrypt.mjs';
