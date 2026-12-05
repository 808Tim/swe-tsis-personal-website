// Release checks for content and build output. Exits with code 1 on any failure.
// Run: npm run check            (release mode)
//      npm run check -- --allow-placeholders   (development)
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decryptProgress, DEV_PASSWORD } from './encrypt.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const LANGS = ['kk', 'ru', 'en'];
const allowPlaceholders = process.argv.includes('--allow-placeholders');
const TEXT_EXT = new Set(['.html', '.js', '.css', '.json', '.xml', '.txt', '.svg', '.htaccess']);

const failures = [];
const passed = [];
const fail = (msg) => failures.push(msg);
const exists = (p) => access(p).then(() => true, () => false);

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

function flatten(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object') flatten(value, name, out);
    else out[name] = value;
  }
  return out;
}

const rel = (file) => path.relative(DIST, file).split(path.sep).join('/');

// 1. Translations: identical keys, no empty values.
async function checkTranslations() {
  const flat = {};
  for (const lang of LANGS) flat[lang] = flatten(JSON.parse(await readFile(path.join(ROOT, 'content', `${lang}.json`), 'utf8')));
  const allKeys = new Set(LANGS.flatMap((l) => Object.keys(flat[l])));
  let ok = true;
  for (const key of allKeys) {
    for (const lang of LANGS) {
      if (!(key in flat[lang])) { fail(`translation key "${key}" missing in ${lang}.json`); ok = false; }
      else if (String(flat[lang][key]).trim() === '') { fail(`translation "${key}" is empty in ${lang}.json`); ok = false; }
    }
  }
  if (ok) passed.push(`translations: ${allKeys.size} keys identical in ${LANGS.join(', ')}, none empty`);
}

// 2. Placeholders, links, private data, HTML basics on the build output.
async function checkDist() {
  if (!(await exists(DIST))) { fail('dist/ does not exist — run npm run build first'); return; }
  const files = await walk(DIST);
  const texts = new Map();
  for (const f of files) {
    const ext = path.extname(f) || path.basename(f);
    if (TEXT_EXT.has(ext)) texts.set(f, await readFile(f, 'utf8'));
  }

  // Forbidden files.
  const forbidden = files.filter((f) => /(^|\/)(\.env|private)(\/|$)|gpa(\.example)?\.json$/.test(rel(f)));
  forbidden.forEach((f) => fail(`forbidden file in dist/: ${rel(f)}`));
  if (!forbidden.length) passed.push('no .env, private/ or raw GPA files in dist/');

  // Placeholders.
  const withPlaceholders = [...texts].filter(([, txt]) => txt.includes('⟦')).map(([f]) => rel(f));
  if (withPlaceholders.length) {
    const msg = `placeholders ⟦…⟧ remain in ${withPlaceholders.length} file(s): ${withPlaceholders.slice(0, 5).join(', ')}${withPlaceholders.length > 5 ? ', …' : ''}`;
    if (allowPlaceholders) passed.push(`(allowed) ${msg}`);
    else fail(msg);
  } else passed.push('no placeholders in dist/');

  // Internal links, assets and fragment targets.
  const htmlFiles = [...texts.keys()].filter((f) => f.endsWith('.html'));
  let linkCount = 0;
  for (const file of htmlFiles) {
    const html = texts.get(file);
    for (const [, attr] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(attr)) continue;
      linkCount++;
      const [withQuery, fragment] = attr.split('#');
      const target = withQuery.split('?')[0];
      let targetFile = file;
      if (target) {
        const resolved = target.startsWith('/') ? path.join(DIST, target) : path.join(path.dirname(file), target);
        targetFile = target.endsWith('/') ? path.join(resolved, 'index.html') : resolved;
        if (!(await exists(targetFile))) { fail(`${rel(file)}: broken link ${attr}`); continue; }
      }
      if (fragment) {
        const targetHtml = texts.get(targetFile) ?? '';
        if (!targetHtml.includes(`id="${fragment}"`)) fail(`${rel(file)}: missing anchor #${fragment} in ${rel(targetFile)}`);
      }
    }
    // HTML basics.
    if (!/<html lang="(kk|ru|en)"/.test(html)) fail(`${rel(file)}: missing or wrong <html lang>`);
    if (!/<meta charset="utf-8">/i.test(html)) fail(`${rel(file)}: missing UTF-8 charset`);
    if (!/<title>[^<]+<\/title>/.test(html)) fail(`${rel(file)}: empty <title>`);
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(img)) fail(`${rel(file)}: <img> without alt`);
    if (/<script(?![^>]*\ssrc=)[^>]*>/.test(html)) fail(`${rel(file)}: inline <script> (blocked by CSP)`);
    if (/\son[a-z]+="/i.test(html)) fail(`${rel(file)}: inline event handler (blocked by CSP)`);
  }
  passed.push(`checked ${linkCount} internal links/assets in ${htmlFiles.length} HTML files`);

  // Private GPA values must never appear in plain text.
  const values = [];
  for (const name of ['gpa.json', 'gpa.example.json']) {
    const p = path.join(ROOT, 'private', name);
    if (await exists(p)) {
      for (const s of JSON.parse(await readFile(p, 'utf8')).semesters ?? []) values.push(s.gpa);
    }
  }
  let leaks = 0;
  for (const [file, txt] of texts) {
    if (file.endsWith('progress.enc.json')) continue;
    for (const v of values) {
      const variants = new Set([String(v), Number(v).toFixed(2)]);
      for (const variant of variants) {
        const re = new RegExp(`(?<![\\d.])${variant.replace('.', '\\.')}(?!\\d)`);
        if (re.test(txt)) { fail(`possible GPA leak: value ${variant} found in ${rel(file)}`); leaks++; }
      }
    }
  }
  if (!leaks) passed.push(`no GPA values (${values.length} checked) in plain text`);

  // Encrypted file.
  const encFile = path.join(DIST, 'assets', 'data', 'progress.enc.json');
  if (!(await exists(encFile))) fail('dist/assets/data/progress.enc.json is missing');
  else {
    const blob = JSON.parse(await readFile(encFile, 'utf8'));
    const valid = blob.v === 1 && blob.iterations >= 600000 && blob.salt && blob.iv && blob.ciphertext;
    if (!valid) fail('progress.enc.json has an invalid format');
    else passed.push(`progress.enc.json valid (PBKDF2 ${blob.iterations} iterations)`);
    if (blob.source === 'real' && valid) {
      const opensWithDev = await decryptProgress(blob, DEV_PASSWORD).then(() => true, () => false);
      if (opensWithDev) fail('real GPA data is encrypted with the public development password');
      else passed.push('real GPA data does not open with the development password');
    }
    if (blob.source !== 'real') {
      const msg = 'progress.enc.json was built from FAKE example data (create private/gpa.json for a release)';
      if (allowPlaceholders) passed.push(`(allowed) ${msg}`);
      else fail(msg);
    }
  }
}

await checkTranslations();
await checkDist();

for (const p of passed) console.log(`  ok   ${p}`);
for (const f of failures) console.log(`  FAIL ${f}`);
console.log(failures.length ? `\nCheck failed: ${failures.length} problem(s).` : '\nAll checks passed.');
process.exit(failures.length ? 1 : 0);
