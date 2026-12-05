import { esc, each } from './helpers.mjs';

export function activities(ctx) {
  const { t } = ctx;
  const block = (id, titleKey, listKey) => `<section class="card reveal" aria-labelledby="${id}">
    <h2 id="${id}">${esc(t(titleKey))}</h2>
    <ul class="bullet-list">${each(t(listKey), (item) => `<li>${esc(item)}</li>`)}</ul>
  </section>`;

  return `<h1 class="page-title">${esc(t('pages.activities.title'))}</h1>
<p class="lead">${esc(t('activities.intro'))}</p>
<div class="three-col">
  ${block('hobbies-title', 'activities.hobbiesTitle', 'activities.hobbies')}
  ${block('achievements-title', 'activities.achievementsTitle', 'activities.achievements')}
  ${block('extra-title', 'activities.extraTitle', 'activities.extra')}
</div>`;
}
