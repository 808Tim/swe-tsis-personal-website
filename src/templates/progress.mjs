import { esc, icons } from './helpers.mjs';

// The page contains NO grade data. progress.js fetches the encrypted file and
// decrypts it in the browser only after the visitor enters the password.
export function progress(ctx) {
  const { t } = ctx;
  const p = (k) => esc(t(`progress.${k}`));

  return `<h1 class="page-title">${esc(t('pages.progress.title'))}</h1>
<section class="card vault" aria-labelledby="vault-title"
  data-src="/assets/data/progress.enc.json"
  data-msg-working="${p('working')}"
  data-msg-unlocked="${p('unlocked')}"
  data-msg-locked="${p('locked')}"
  data-msg-empty="${p('emptyPassword')}"
  data-msg-error="${p('error')}"
  data-msg-load="${p('loadError')}"
  data-msg-unsupported="${p('unsupported')}"
  data-label-show="${p('show')}"
  data-label-hide="${p('hide')}"
  data-label-semester="${p('semester')}"
  data-label-gpa="${p('gpa')}"
  data-label-credits="${p('credits')}"
  data-label-short="${p('semesterShort')}">
  <h2 id="vault-title" class="visually-hidden">${esc(t('pages.progress.title'))}</h2>
  <div class="vault-locked">
    <p class="vault-intro">${icons.lock}<span>${p('lockedText')}</span></p>
    <noscript><p class="notice">${p('noJs')}</p></noscript>
    <form class="vault-form" hidden>
      <label for="vault-password">${p('password')}</label>
      <div class="password-row">
        <input id="vault-password" name="password" type="password" autocomplete="current-password" required>
        <button class="btn btn--ghost vault-show" type="button" aria-controls="vault-password" aria-pressed="false">${p('show')}</button>
      </div>
      <button class="btn btn--primary" type="submit">${p('unlock')}</button>
    </form>
  </div>
  <p class="vault-status" id="vault-status" role="status" aria-live="polite"></p>
  <div class="vault-result" hidden>
    <div class="vault-result-head">
      <h2 id="chart-title">${p('chartTitle')}</h2>
      <button class="btn btn--secondary vault-lock" type="button">${icons.lock}<span>${p('lock')}</span></button>
    </div>
    <figure class="chart-figure">
      <svg class="chart" viewBox="0 0 640 320" role="img" aria-labelledby="chart-title"></svg>
    </figure>
    <div class="table-wrap">
      <table class="data-table">
        <caption>${p('tableCaption')}</caption>
        <thead><tr><th scope="col">${p('semester')}</th><th scope="col">${p('gpa')}</th><th scope="col">${p('credits')}</th></tr></thead>
        <tbody></tbody>
      </table>
    </div>
  </div>
</section>`;
}
