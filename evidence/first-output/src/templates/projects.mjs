import { esc, each, icons } from './helpers.mjs';

export function projects(ctx) {
  const { t, profile } = ctx;
  return `<h1 class="page-title">${esc(t('pages.projects.title'))}</h1>
<p class="lead">${esc(t('projects.intro'))}</p>
<ul class="card-grid">
  ${each(profile.projects, (p) => `<li class="card project-card reveal">
    <h2>${esc(t(`projects.items.${p.id}.title`))}</h2>
    <p>${esc(t(`projects.items.${p.id}.desc`))}</p>
    <p class="visually-hidden">${esc(t('projects.tech'))}:</p>
    <ul class="tags" aria-label="${esc(t('projects.tech'))}">${each(p.tags, (tag) => `<li>${esc(tag)}</li>`)}</ul>
    <a class="btn btn--secondary" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(t('projects.open'))}${icons.external}<span class="visually-hidden"> ${esc(t('a11y.newTab'))}</span></a>
  </li>`)}
</ul>`;
}
