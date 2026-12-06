import { esc, each, num, icons } from './helpers.mjs';
import { creditProgress } from './home.mjs';
import { semesterList, termLabel, buildingSvg, building3d } from './building.mjs';

function subjectCard(ctx, id) {
  const { t, profile } = ctx;
  const s = profile.subjects[id];
  return `<li class="subject-card">
            <h4>${esc(t(`subjects.${id}.name`))}</h4>
            <p class="subject-code">${esc(s.code)}</p>
            <p>${esc(t(`subjects.${id}.desc`))}</p>
            <p class="credits">${esc(t('education.credits', { n: num(s.credits, '⟦CREDITS⟧') }))}</p>
          </li>`;
}

const STATUS_KEY = { done: 'statusDone', current: 'statusCurrent', planned: 'statusPlanned' };

// One panel per semester. Without JavaScript all panels are shown in order;
// building.js shows only the selected one.
function panel(ctx, sem) {
  const { t } = ctx;
  const meta = `${termLabel(t, sem)}, ${t(`education.${STATUS_KEY[sem.status]}`)}`;
  let body;
  if (sem.subjects.length) {
    body = `<ul class="subject-grid">${each(sem.subjects, (id) => subjectCard(ctx, id))}</ul>`;
  } else {
    const key = sem.status === 'done' ? 'floorNoSubjects' : sem.status === 'current' ? 'floorCurrent' : 'floorPlanned';
    body = `<p class="muted">${esc(t(`education.${key}`))}</p>`;
  }
  const cls = sem.subjects.length ? 'floor-panel semester' : 'floor-panel';
  return `<section class="${cls} is-${sem.status}" id="sem-${sem.n}" data-sem="${sem.n}" aria-labelledby="sem-${sem.n}-title">
        <h3 id="sem-${sem.n}-title">${esc(t('education.semester', { n: sem.n }))}</h3>
        <p class="floor-meta">${esc(meta)}</p>
        ${body}
      </section>`;
}

export function education(ctx) {
  const { t, lang, url, profile } = ctx;
  const sems = semesterList(profile);
  const top = [...sems].reverse();

  return `<h1 class="page-title">${esc(t('pages.education.title'))}</h1>

<section class="university" aria-labelledby="timeline-title">
  <h2 id="timeline-title" class="visually-hidden">${esc(t('education.timelineTitle'))}</h2>
  <ol class="timeline">
    <li>
      <h3>${esc(t('education.university.name'))}</h3>
      <p>${esc(t('education.university.major'))}</p>
      <p class="muted">${esc(t('education.university.years'))}</p>
    </li>
  </ol>
</section>

<section class="campus" aria-labelledby="subjects-title">
  <div class="campus-head">
    <h2 id="subjects-title">${esc(t('education.buildingTitle'))}</h2>
    <p class="muted">${esc(t('education.buildingText'))}</p>
  </div>
  <div class="campus-stage">
    <div class="campus-drawing">${buildingSvg(ctx, sems)}${building3d(ctx, sems)}<p class="b3d-hint" hidden>${esc(t('education.rotateHint'))}</p></div>
    <nav class="floor-nav" aria-label="${esc(t('education.floorsLabel'))}" hidden>
      <ol class="floor-list">
        ${each(top, (s) => `<li><button type="button" class="floor-btn is-${s.status}" data-sem="${s.n}" aria-controls="sem-${s.n}" aria-pressed="false">
          <span class="floor-swatch" aria-hidden="true"></span>
          <span class="floor-name">${esc(t('education.semester', { n: s.n }))}</span>
          <span class="floor-term">${esc(termLabel(t, s))}, ${esc(t(`education.${STATUS_KEY[s.status]}`))}</span>
        </button></li>`)}
      </ol>
    </nav>
  </div>
  <p class="floor-hint" hidden>${esc(t('education.floorHint'))}</p>
  <div class="floor-panels">
    ${each(sems, (s) => panel(ctx, s))}
  </div>
</section>

<div class="education-aside">
  <section class="aside-block" aria-labelledby="credits-title">
    <h2 id="credits-title">${esc(t('education.progressTitle'))}</h2>
    ${creditProgress(ctx)}
    <p class="muted small">${esc(t('education.noGrades'))}</p>
  </section>
  <section class="aside-block" aria-labelledby="locked-title">
    <h2 id="locked-title">${icons.lock} ${esc(t('education.lockedTitle'))}</h2>
    <p>${esc(t('education.lockedText'))}</p>
    <a class="btn btn--secondary" href="${esc(url('progress', lang))}">${esc(t('education.lockedCta'))}</a>
  </section>
</div>`;
}
