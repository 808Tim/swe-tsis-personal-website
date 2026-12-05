import { esc, each, icons } from './helpers.mjs';

// Content-Security-Policy as a meta tag (frame-ancestors is only possible as an
// HTTP header and is therefore set in .htaccess and by the local dev server).
export const CSP_META =
  "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self' mailto:";

const NAV_ITEMS = ['home', 'education', 'projects', 'activities', 'contact'];

function header(ctx, pageId) {
  const { t, lang, langs, url, profile } = ctx;
  const navLinks = each(NAV_ITEMS, (id) => {
    const current = id === pageId ? ' aria-current="page"' : '';
    return `<li><a href="${esc(url(id, lang))}"${current}>${esc(t(`nav.${id}`))}</a></li>`;
  });
  // The switcher always points to the same page in the other languages.
  const target = pageId === 'notFound' ? 'home' : pageId;
  const langLinks = each(langs, (l) => {
    const current = l === lang ? ' aria-current="true"' : '';
    return `<li><a href="${esc(url(target, l))}" hreflang="${l}" lang="${l}" data-lang="${l}"${current}><span aria-hidden="true">${esc(ctx.tFor(l, 'meta.langShort'))}</span><span class="visually-hidden">${esc(ctx.tFor(l, 'meta.langName'))}</span></a></li>`;
  });

  return `<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${esc(url('home', lang))}">
      <span class="monogram monogram--small" aria-hidden="true">${esc(profile.initials)}</span>
      <span class="brand-name">${esc(t('profile.name'))}</span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" hidden>
      ${icons.menu}<span>${esc(t('a11y.menu'))}</span>
    </button>
    <nav id="site-nav" class="site-nav" aria-label="${esc(t('a11y.navLabel'))}">
      <ul>${navLinks}</ul>
    </nav>
    <div class="header-tools">
      <nav aria-label="${esc(t('a11y.langLabel'))}">
        <ul class="lang-switch">${langLinks}</ul>
      </nav>
      <button class="theme-toggle" type="button" aria-label="${esc(t('a11y.themeToggle'))}" title="${esc(t('a11y.themeToggle'))}" hidden>
        <span class="theme-icon theme-icon--moon">${icons.moon}</span><span class="theme-icon theme-icon--sun">${icons.sun}</span>
      </button>
    </div>
  </div>
</header>`;
}

function footer(ctx) {
  const { t, lang, url, profile } = ctx;
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
  <div class="container footer-inner">
    <p>© ${year} ${esc(t('profile.name'))}</p>
    <ul class="footer-links">
      <li><a href="${esc(url('contact', lang))}#privacy">${esc(t('footer.privacy'))}</a></li>
      ${each(profile.links, (l) => `<li><a href="${esc(l.url)}" rel="noopener noreferrer" target="_blank">${esc(l.label)}<span class="visually-hidden"> ${esc(t('a11y.newTab'))}</span></a></li>`)}
    </ul>
    <p class="footer-license">${esc(t('footer.license'))}</p>
  </div>
</footer>`;
}

// Renders a complete HTML document for one page in one language.
export function layout(ctx, { pageId, body, scripts = [] }) {
  const { t, lang, langs, url, profile } = ctx;
  const name = t('profile.name');
  const title = pageId === 'home'
    ? `${name} — ${t('meta.siteTagline')}`
    : `${t(`pages.${pageId}.title`)} — ${name}`;
  const description = t(`pages.${pageId}.description`);
  const alternates = pageId === 'notFound' ? '' : [
    ...langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(profile.siteUrl + url(pageId, l))}">`),
    `<link rel="alternate" hreflang="x-default" href="${esc(profile.siteUrl + '/')}">`,
    `<link rel="canonical" href="${esc(profile.siteUrl + url(pageId, lang))}">`,
  ].join('\n  ');
  const allScripts = ['nav.js', 'lang-memory.js', 'reveal.js', ...scripts];

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${CSP_META}">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="color-scheme" content="light dark">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:locale" content="${esc(t('meta.locale'))}">
  ${pageId === 'notFound' ? '' : `<meta property="og:url" content="${esc(profile.siteUrl + url(pageId, lang))}">`}
  ${alternates}
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/site.css">
  <script src="/assets/js/theme.js"></script>
  ${allScripts.map((s) => `<script src="/assets/js/${s}" defer></script>`).join('\n  ')}
</head>
<body>
<a class="skip-link" href="#main">${esc(t('a11y.skip'))}</a>
${header(ctx, pageId)}
<main id="main" class="container page page--${pageId}" tabindex="-1">
${body}
</main>
${footer(ctx)}
</body>
</html>
`;
}
