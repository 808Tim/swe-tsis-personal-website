import { esc, each, num, icons } from './helpers.mjs';
import { creditProgress } from './home.mjs';

export function education(ctx) {
  const { t, lang, url, profile } = ctx;

  const semesters = each(profile.semesters, (sem) => `
      <section class="semester" aria-labelledby="sem-${sem.n}">
        <h3 id="sem-${sem.n}">${esc(t('education.semester', { n: sem.n }))}</h3>
        <ul class="subject-grid">
          ${each(sem.subjects, (id) => {
            const s = profile.subjects[id];
            return `<li class="subject-card">
            <h4>${esc(t(`subjects.${id}.name`))}</h4>
            <p class="muted">${esc(s.code)}</p>
            <p>${esc(t(`subjects.${id}.desc`))}</p>
            <p class="credits">${esc(t('education.credits', { n: num(s.credits, '⟦CREDITS⟧') }))}</p>
          </li>`;
          })}
        </ul>
      </section>`);

  const perSemester = each(profile.semesters, (sem) => {
    const value = typeof sem.credits === 'number' ? sem.credits : 0;
    const label = `${t('education.semester', { n: sem.n })}: ${num(sem.credits, '⟦CREDITS⟧')}`;
    return `<li><span>${esc(label)}</span><progress class="progress progress--thin" max="40" value="${esc(value)}" aria-label="${esc(label)}"></progress></li>`;
  });

  return `<h1 class="page-title">${esc(t('pages.education.title'))}</h1>
<div class="layout-grid">
  <div class="main-col">
    <section class="card reveal" aria-labelledby="timeline-title">
      <h2 id="timeline-title">${esc(t('education.timelineTitle'))}</h2>
      <ol class="timeline">
        <li>
          <p class="label">${esc(t('education.university.label'))}</p>
          <h3>${esc(t('education.university.name'))}</h3>
          <p>${esc(t('education.university.major'))}</p>
          <p class="muted">${esc(t('education.university.years'))}</p>
        </li>
        <li>
          <p class="label">${esc(t('education.school.label'))}</p>
          <h3>${esc(t('education.school.name'))}</h3>
          <p class="muted">${esc(t('education.school.years'))}</p>
        </li>
      </ol>
    </section>

    <section class="card reveal" aria-labelledby="subjects-title">
      <h2 id="subjects-title">${esc(t('education.subjectsTitle'))}</h2>
      ${semesters}
    </section>
  </div>

  <aside class="side-col">
    <section class="card reveal" aria-labelledby="credits-title">
      <h2 id="credits-title">${esc(t('education.progressTitle'))}</h2>
      ${creditProgress(ctx)}
      <p class="muted small">${esc(t('education.noGrades'))}</p>
      <h3 class="label">${esc(t('education.perSemester'))}</h3>
      <ul class="semester-bars">${perSemester}</ul>
    </section>

    <section class="card reveal" aria-labelledby="locked-title">
      <h2 id="locked-title">${icons.lock} ${esc(t('education.lockedTitle'))}</h2>
      <p>${esc(t('education.lockedText'))}</p>
      <a class="btn btn--secondary" href="${esc(url('progress', lang))}">${esc(t('education.lockedCta'))}${icons.arrow}</a>
    </section>
  </aside>
</div>`;
}
