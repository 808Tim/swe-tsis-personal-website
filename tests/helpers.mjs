import { readFileSync, existsSync } from 'node:fs';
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

const realGpa = path.join(ROOT, 'private', 'gpa.json');
const gpaFile = existsSync(realGpa) ? realGpa : path.join(ROOT, 'private', 'gpa.example.json');
export const gpaValues = JSON.parse(readFileSync(gpaFile, 'utf8')).semesters.map((s) => s.gpa.toFixed(2));
export const PASSWORD = process.env.GPA_PASSWORD || 'demo-password-2026';
