import { esc, each } from './helpers.mjs';
import { CSP_META } from './layout.mjs';

// Pages that are not tied to one language: the site root (language chooser)
// and the 404 page. Both show all three languages at once.

function shell({ lang, title, description, body, head = '', bodyAttrs = '', scripts = [] }) {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${CSP_META}">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/site.css">
  ${head}
  <script src="/assets/js/theme.js"></script>
  ${scripts.map((s) => `<script src="/assets/js/${s}" defer></script>`).join('\n  ')}
</head>
<body${bodyAttrs}>
<main id="main" class="container standalone">
${body}
</main>
</body>
</html>
`;
}

export function root(ctx) {
  const { langs, url, tFor, profile } = ctx;
  const name = tFor('en', 'profile.name');
  const alternates = langs
    .map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(profile.siteUrl + url('home', l))}">`)
    .join('\n  ');
  const body = `<section class="card chooser">
  <span class="monogram monogram--large" aria-hidden="true">${esc(profile.initials)}</span>
  <h1>${esc(name)}</h1>
  ${each(langs, (l) => `<p lang="${l}" class="muted">${esc(tFor(l, 'root.choose'))}</p>`)}
  <ul class="chooser-list">
    ${each(langs, (l) => `<li><a class="btn btn--primary" href="${esc(url('home', l))}" hreflang="${l}" lang="${l}" data-lang="${l}">${esc(tFor(l, 'meta.langName'))}</a></li>`)}
  </ul>
</section>`;
  return shell({
    lang: 'kk',
    title: `${name} — ${langs.map((l) => tFor(l, 'meta.langName')).join(' · ')}`,
    description: langs.map((l) => tFor(l, 'pages.home.description')).join(' '),
    body,
    head: alternates,
    bodyAttrs: ' data-root',
    scripts: ['lang-memory.js'],
  });
}

export function notFound(ctx) {
  const { langs, url, tFor } = ctx;
  const body = `<section class="card chooser">
  <p class="error-code" aria-hidden="true">404</p>
  ${each(langs, (l) => `<div lang="${l}" class="nf-block">
    <h1>${esc(tFor(l, 'pages.notFound.title'))}</h1>
    <p>${esc(tFor(l, 'notFound.text'))}</p>
    <p><a href="${esc(url('home', l))}" hreflang="${l}">${esc(tFor(l, 'notFound.home'))}</a></p>
  </div>`)}
</section>`;
  return shell({
    lang: 'kk',
    title: langs.map((l) => tFor(l, 'pages.notFound.title')).join(' · '),
    description: tFor('en', 'pages.notFound.description'),
    body,
  });
}
