import { esc, each } from './helpers.mjs';

export function activities(ctx) {
  const { t, profile } = ctx;
  const block = (id, titleKey, listKey) => `<section class="card" aria-labelledby="${id}">
    <h2 id="${id}">${esc(t(titleKey))}</h2>
    <ul class="bullet-list">${each(t(listKey), (item) => `<li>${esc(item)}</li>`)}</ul>
  </section>`;

  // Milestones in time order; the status reuses the building's language:
  // stone = done, scaffold = now, blueprint outline = planned.
  const milestones = each(profile.milestones, (m) => `<li class="milestone is-${m.status}">
      <span class="milestone-mark" aria-hidden="true"></span>
      <p class="milestone-when">${esc(t(`activities.milestones.${m.key}.when`))}</p>
      <p class="milestone-text">${esc(t(`activities.milestones.${m.key}.text`))}</p>
    </li>`);

  return `<h1 class="page-title">${esc(t('pages.activities.title'))}</h1>
<p class="lead">${esc(t('activities.intro'))}</p>
<section class="milestones-section" aria-labelledby="milestones-title">
  <h2 id="milestones-title">${esc(t('activities.milestonesTitle'))}</h2>
  <ol class="milestones">${milestones}</ol>
</section>
<div class="three-col">
  ${block('hobbies-title', 'activities.hobbiesTitle', 'activities.hobbies')}
  ${block('achievements-title', 'activities.achievementsTitle', 'activities.achievements')}
  ${block('extra-title', 'activities.extraTitle', 'activities.extra')}
</div>`;
}
