import { esc, each, num, icons } from './helpers.mjs';
import { semesterList, buildingSvg } from './building.mjs';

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

  return `<section class="hero" aria-labelledby="profile-name">
  <div class="hero-text">
    <h1 id="profile-name" class="hero-name">${esc(t('profile.name'))}</h1>
    <p class="headline">${esc(t('profile.headline'))}</p>
    <h2 id="about-title" class="visually-hidden">${esc(t('home.aboutTitle'))}</h2>
    <p class="hero-intro">${esc(t('profile.intro'))}</p>
    <div class="actions">
      <a class="btn btn--primary" href="${esc(url('contact', lang))}">${icons.mail}<span>${esc(t('home.contactCta'))}</span></a>
      <a class="btn btn--secondary" href="${esc(url('projects', lang))}">${esc(t('home.projectsCta'))}</a>
    </div>
  </div>
  <a class="hero-building" href="${esc(url('education', lang))}">
    ${buildingSvg(ctx, semesterList(profile), { labels: false, className: 'building building--mini' })}
    <span>${esc(t('education.seePath'))}</span>
  </a>
</section>

<div class="home-sections">
  <section class="home-block" aria-labelledby="plans-title">
    <h2 id="plans-title">${esc(t('home.plansTitle'))}</h2>
    <ul class="bullet-list">${each(t('home.plans'), (p) => `<li>${esc(p)}</li>`)}</ul>
  </section>

  <section class="home-block" aria-labelledby="highlights-title">
    <h2 id="highlights-title">${esc(t('home.highlightsTitle'))}</h2>
    ${creditProgress(ctx)}
    <ul class="plain-list">
      <li>${esc(t('home.projectsCount', { n: profile.projects.length }))}</li>
      <li>${esc(t('home.activitiesCount', { n: activitiesCount }))}</li>
      <li>${esc(t('home.languages'))}</li>
    </ul>
  </section>

  <nav class="home-block" aria-labelledby="explore-title">
    <h2 id="explore-title">${esc(t('home.exploreTitle'))}</h2>
    <ul class="link-list">
      ${each(['education', 'projects', 'activities', 'contact', 'progress'], (id) =>
        `<li><a href="${esc(url(id, lang))}">${id === 'progress' ? icons.lock : ''}<span>${esc(t(`nav.${id}`))}</span></a></li>`)}
    </ul>
  </nav>
</div>`;
}
