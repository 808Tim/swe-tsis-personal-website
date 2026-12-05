import { esc, each, num, icons } from './helpers.mjs';

export function creditProgress(ctx) {
  const { t, profile } = ctx;
  const { completed, total } = profile.credits;
  const done = num(completed, '⟦CREDITS⟧');
  const value = typeof completed === 'number' ? completed : 0;
  const text = t('education.progressText', { done, total: num(total) });
  return `<progress class="progress" max="${esc(num(total, '0'))}" value="${esc(value)}" aria-label="${esc(text)}"></progress>
      <p class="progress-text">${esc(text)}</p>`;
}

export function home(ctx) {
  const { t, lang, url, profile } = ctx;
  const activitiesCount =
    t('activities.hobbies').length + t('activities.achievements').length + t('activities.extra').length;

  return `<div class="layout-grid">
  <div class="main-col">
    <section class="card profile-card reveal" aria-labelledby="profile-name">
      <div class="profile-cover" aria-hidden="true"></div>
      <div class="profile-body">
        <span class="monogram monogram--large" aria-hidden="true">${esc(profile.initials)}</span>
        <h1 id="profile-name">${esc(t('profile.name'))}</h1>
        <p class="headline">${esc(t('profile.headline'))}</p>
        <div class="actions">
          <a class="btn btn--primary" href="${esc(url('contact', lang))}">${icons.mail}<span>${esc(t('home.contactCta'))}</span></a>
          <a class="btn btn--secondary" href="${esc(url('projects', lang))}">${esc(t('home.projectsCta'))}</a>
        </div>
      </div>
    </section>

    <section class="card reveal" aria-labelledby="about-title">
      <h2 id="about-title">${esc(t('home.aboutTitle'))}</h2>
      <p>${esc(t('profile.intro'))}</p>
    </section>

    <section class="card reveal" aria-labelledby="plans-title">
      <h2 id="plans-title">${esc(t('home.plansTitle'))}</h2>
      <ul class="bullet-list">${each(t('home.plans'), (p) => `<li>${esc(p)}</li>`)}</ul>
    </section>
  </div>

  <aside class="side-col">
    <section class="card reveal" aria-labelledby="highlights-title">
      <h2 id="highlights-title">${esc(t('home.highlightsTitle'))}</h2>
      <p class="label">${esc(t('home.creditsLabel'))}</p>
      ${creditProgress(ctx)}
      <ul class="plain-list">
        <li>${esc(t('home.projectsCount', { n: profile.projects.length }))}</li>
        <li>${esc(t('home.activitiesCount', { n: activitiesCount }))}</li>
        <li>${esc(t('home.languages'))}</li>
      </ul>
    </section>

    <nav class="card reveal" aria-labelledby="explore-title">
      <h2 id="explore-title">${esc(t('home.exploreTitle'))}</h2>
      <ul class="link-list">
        ${each(['education', 'projects', 'activities', 'contact', 'progress'], (id) =>
          `<li><a href="${esc(url(id, lang))}">${id === 'progress' ? icons.lock : icons.arrow}<span>${esc(t(`nav.${id}`))}</span></a></li>`)}
      </ul>
    </nav>
  </aside>
</div>`;
}
