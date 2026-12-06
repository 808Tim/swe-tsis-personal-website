import { esc, each } from './helpers.mjs';

// The study path drawn as a building: one floor per semester (oblique projection).
// Completed semesters are built floors, the current one is in scaffolding, the
// rest are blueprint outlines. Drawn at build time, so it works without JavaScript.

const W = 300;   // front width
const H = 38;    // floor height
const X0 = 96;   // left edge of the front face
const BASE = 448; // ground line
const DX = 52;   // depth offset (oblique projection)
const DY = -26;

export function semesterList(profile) {
  const { startYear, totalSemesters, current } = profile.study;
  return Array.from({ length: totalSemesters }, (_, i) => {
    const n = i + 1;
    const listed = profile.semesters.find((s) => s.n === n);
    return {
      n,
      fall: n % 2 === 1,
      year: startYear + Math.floor(n / 2),
      status: n < current ? 'done' : n === current ? 'current' : 'planned',
      subjects: listed ? listed.subjects : [],
    };
  });
}

export function termLabel(t, sem) {
  return t(sem.fall ? 'education.fall' : 'education.spring', { y: sem.year });
}

const pts = (list) => list.map(([x, y]) => `${x},${y}`).join(' ');

function floor(sem, labels) {
  const yb = BASE - (sem.n - 1) * H;
  const yt = yb - H;
  const xr = X0 + W;
  const top = pts([[X0, yt], [X0 + DX, yt + DY], [xr + DX, yt + DY], [xr, yt]]);
  const side = pts([[xr, yb], [xr + DX, yb + DY], [xr + DX, yt + DY], [xr, yt]]);

  // Ground floor: entrance with columns; upper floors: a row of windows.
  let details = '';
  if (sem.n === 1) {
    const cols = [0, 1, 2, 3, 4, 5].map((k) => X0 + 70 + k * 32);
    details = cols.map((x) => `<rect class="f-col" x="${x}" y="${yt + 4}" width="8" height="${H - 4}"/>`).join('')
      + `<rect class="f-win" x="${X0 + 18}" y="${yt + 10}" width="30" height="18"/>`
      + `<rect class="f-win" x="${xr - 48}" y="${yt + 10}" width="30" height="18"/>`;
  } else {
    details = [0, 1, 2, 3, 4, 5].map((k) =>
      `<rect class="f-win" x="${X0 + 18 + k * 47.6}" y="${yt + 10}" width="26" height="18"/>`).join('');
  }

  let scaffold = '';
  if (sem.status === 'current') {
    const poles = [X0 - 8, X0 + W / 3, X0 + (2 * W) / 3, xr + 8];
    scaffold = `<g class="scaffold">${
      poles.map((x) => `<line pathLength="1" x1="${x}" y1="${yb}" x2="${x}" y2="${yt - 10}"/>`).join('')
    }<line pathLength="1" x1="${X0 - 14}" y1="${yt - 4}" x2="${xr + 14}" y2="${yt - 4}"/><line pathLength="1" x1="${X0 - 14}" y1="${yt + H / 2}" x2="${xr + 14}" y2="${yt + H / 2}"/>${
      poles.slice(0, -1).map((x, i) => `<line pathLength="1" x1="${x}" y1="${yb}" x2="${poles[i + 1]}" y2="${yt - 4}"/>`).join('')
    }</g>`;
  }

  const num = labels ? `<text class="f-num" x="${X0 - 18}" y="${yt + H / 2 + 5}" text-anchor="end">${sem.n}</text>` : '';
  return `<g class="floor is-${sem.status}" data-sem="${sem.n}">
      <polygon class="f-top" points="${top}"/>
      <polygon class="f-side" points="${side}"/>
      <rect class="f-front" x="${X0}" y="${yt}" width="${W}" height="${H}"/>
      ${details}${scaffold}${num}
    </g>`;
}

// labels: floor numbers and years (full version on Education); off for the small Home version.
export function buildingSvg(ctx, sems, { labels = true, className = 'building' } = {}) {
  const { t } = ctx;
  const done = sems.filter((s) => s.status === 'done').length;
  const current = sems.find((s) => s.status === 'current');
  const yRoof = BASE - sems.length * H;
  const caption = t('education.buildingCaption', { total: sems.length, done, current: current ? current.n : '' });
  const first = sems[0].year;
  const last = sems[sems.length - 1].year;
  const a11y = labels
    ? `role="img" aria-labelledby="building-title"><title id="building-title">${esc(caption)}</title>`
    : 'aria-hidden="true" focusable="false">';
  return `<svg class="${className}" viewBox="0 72 500 414" ${a11y}
    <g class="plinth">
      <rect x="${X0 - 48}" y="${BASE + 20}" width="${W + 96 + DX}" height="10"/>
      <rect x="${X0 - 36}" y="${BASE + 10}" width="${W + 72 + DX}" height="10"/>
      <rect x="${X0 - 24}" y="${BASE}" width="${W + 48 + DX}" height="10"/>
    </g>
    ${each(sems, (s) => floor(s, labels))}
    <polygon class="roof" points="${pts([[X0 - 10, yRoof], [X0 + W / 2, yRoof - 58], [X0 + W + 10, yRoof]])}"/>
    ${labels ? `<text class="b-year" x="${X0 - 52}" y="${BASE + 29}" text-anchor="end">${first}</text>
    <text class="b-year" x="${X0 - 18}" y="${yRoof - 6}" text-anchor="end">${last}</text>` : ''}
  </svg>`;
}

// The same building as real 3D boxes (CSS 3D transforms). Each floor has front,
// back, two side and top faces; a gable roof and two steps complete it.
// On Education it starts hidden and building.js shows it instead of the flat
// drawing (which stays for visitors without JavaScript); on Home it is decorative.
const FACES = '<span class="face face-front"></span><span class="face face-back"></span><span class="face face-left"></span><span class="face face-right"></span><span class="face face-top"></span>';

export function building3d(ctx, sems, { mini = false } = {}) {
  const { t } = ctx;
  const done = sems.filter((s) => s.status === 'done').length;
  const current = sems.find((s) => s.status === 'current');
  const caption = t('education.buildingCaption', { total: sems.length, done, current: current ? current.n : '' });
  const last = sems[sems.length - 1];
  const a11y = mini ? 'aria-hidden="true"' : `role="img" aria-label="${esc(caption)}" hidden`;
  return `<div class="b3d-scene${mini ? ' b3d-scene--mini' : ''}" ${a11y}>
      <div class="b3d">
        <div class="b3d-body">
          <div class="b3d-plinth b3d-plinth--low">${FACES}</div>
          <div class="b3d-plinth">${FACES}</div>
          ${each(sems, (s) => `<div class="f3d is-${s.status}" data-sem="${s.n}">${FACES}</div>`)}
          <div class="r3d is-${last.status}">
            <span class="roof-slope roof-front"></span><span class="roof-slope roof-back"></span>
            <span class="roof-gable roof-left"></span><span class="roof-gable roof-right"></span>
          </div>
        </div>
      </div>
    </div>`;
}
