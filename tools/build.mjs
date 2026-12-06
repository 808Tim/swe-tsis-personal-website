// Static site generator: content/*.json + src/templates → dist/
// Uses only Node.js built-ins. Run: npm run build
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

import { layout } from '../src/templates/layout.mjs';
import { home } from '../src/templates/home.mjs';
import { education } from '../src/templates/education.mjs';
import { projects } from '../src/templates/projects.mjs';
import { activities } from '../src/templates/activities.mjs';
import { contact } from '../src/templates/contact.mjs';
import { progress } from '../src/templates/progress.mjs';
import { root, notFound } from '../src/templates/standalone.mjs';
import { buildEncryptedProgress } from './encrypt.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, 'src');

export const LANGS = ['kk', 'ru', 'en'];
export const PAGES = {
  home: '',
  education: 'education/',
  projects: 'projects/',
  activities: 'activities/',
  contact: 'contact/',
  progress: 'progress/',
};
const TEMPLATES = { home, education, projects, activities, contact, progress };
const PAGE_SCRIPTS = { education: ['building.js'], contact: ['contact-form.js'], progress: ['progress.js'] };
const CSS_FILES = ['tokens.css', 'base.css', 'components.css', 'pages.css'];

export const url = (pageId, lang) => `/${lang}/${PAGES[pageId]}`;

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));

function lookup(obj, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), obj);
}

// Translation function for one language. A missing key stops the build.
function makeT(strings, lang) {
  return function t(key, vars) {
    const value = lookup(strings, key);
    if (value === undefined || value === null) {
      throw new Error(`Missing translation "${key}" for language "${lang}"`);
    }
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') throw new Error(`Translation "${key}" (${lang}) is not text`);
    return vars ? value.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : value;
  };
}

// One version for all CSS/JS, from their content: a redeploy changes the asset URLs,
// so browsers never mix new HTML with week-old cached scripts.
let assetVersion = '';
async function computeAssetVersion() {
  const hash = createHash('sha256');
  for (const dir of ['styles', 'scripts']) {
    for (const f of (await readdir(path.join(SRC, dir))).sort()) hash.update(await readFile(path.join(SRC, dir, f)));
  }
  return hash.digest('hex').slice(0, 8);
}

async function write(relPath, content) {
  const file = path.join(DIST, relPath);
  await mkdir(path.dirname(file), { recursive: true });
  if (relPath.endsWith('.html')) {
    content = content.replace(/(\/assets\/(?:css|js)\/[\w.-]+\.(?:css|js))"/g, `$1?v=${assetVersion}"`);
  }
  await writeFile(file, content, 'utf8');
}

function sitemap(profile) {
  const entries = Object.keys(PAGES).filter((id) => id !== 'progress').flatMap((id) =>
    LANGS.map((lang) => {
      const links = LANGS.map((l) =>
        `    <xhtml:link rel="alternate" hreflang="${l}" href="${profile.siteUrl}${url(id, l)}"/>`).join('\n');
      return `  <url>\n    <loc>${profile.siteUrl}${url(id, lang)}</loc>\n${links}\n  </url>`;
    }));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
}

async function build() {
  const started = Date.now();
  const profile = await readJson(path.join(ROOT, 'content', 'profile.json'));
  const strings = {};
  for (const lang of LANGS) strings[lang] = await readJson(path.join(ROOT, 'content', `${lang}.json`));
  const tFor = (lang, key, vars) => makeT(strings[lang], lang)(key, vars);

  await rm(DIST, { recursive: true, force: true });
  assetVersion = await computeAssetVersion();

  let pages = 0;
  for (const lang of LANGS) {
    const ctx = { lang, langs: LANGS, url, profile, t: makeT(strings[lang], lang), tFor };
    for (const [pageId, render] of Object.entries(TEMPLATES)) {
      const html = layout(ctx, { pageId, body: render(ctx), scripts: PAGE_SCRIPTS[pageId] });
      await write(path.join(lang, PAGES[pageId], 'index.html'), html);
      pages++;
    }
  }

  const shared = { langs: LANGS, url, profile, tFor };
  await write('index.html', root(shared));
  await write('404.html', notFound(shared));

  // Assets: one concatenated stylesheet, scripts, icon, static server files.
  const css = await Promise.all(CSS_FILES.map((f) => readFile(path.join(SRC, 'styles', f), 'utf8')));
  await write('assets/css/site.css', css.join('\n'));
  await cp(path.join(SRC, 'scripts'), path.join(DIST, 'assets', 'js'), { recursive: true });
  await cp(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });
  for (const file of await readdir(path.join(SRC, 'static'))) {
    await cp(path.join(SRC, 'static', file), path.join(DIST, file));
  }
  const robots = await readFile(path.join(SRC, 'static', 'robots.txt'), 'utf8');
  await write('robots.txt', `${robots.trimEnd()}\nSitemap: ${profile.siteUrl}/sitemap.xml\n`);
  await write('sitemap.xml', sitemap(profile));

  const blob = await buildEncryptedProgress(ROOT);
  await write('assets/data/progress.enc.json', JSON.stringify(blob, null, 2));

  console.log(`Built ${pages} language pages + root + 404 into dist/ in ${Date.now() - started} ms (GPA source: ${blob.source}).`);
}

build().catch((err) => {
  console.error(`Build failed: ${err.message}`);
  process.exit(1);
});
