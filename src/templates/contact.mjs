import { esc, each, icons } from './helpers.mjs';

function field(ctx, { id, name, type, label, autocomplete, rules, textarea = false }) {
  const control = textarea
    ? `<textarea id="${id}" name="${name}" rows="6" ${rules}></textarea>`
    : `<input id="${id}" name="${name}" type="${type}" autocomplete="${autocomplete}" ${rules}>`;
  return `<div class="field">
        <label for="${id}">${esc(label)}</label>
        ${control}
        <p id="${id}-error" class="field-error" hidden></p>
      </div>`;
}

export function contact(ctx) {
  const { t, profile } = ctx;
  const e = (k) => esc(t(`contact.errors.${k}`));

  return `<h1 class="page-title">${esc(t('pages.contact.title'))}</h1>
<p class="lead">${esc(t('contact.intro'))}</p>
<div class="layout-grid">
  <div class="main-col">
    <section class="card reveal" aria-labelledby="form-title">
      <h2 id="form-title">${esc(t('contact.formTitle'))}</h2>
      <form class="contact-form" action="mailto:${esc(profile.email)}" method="post" enctype="text/plain"
        data-mailto="${esc(profile.email)}"
        data-subject="${esc(t('contact.mailSubject'))}"
        data-label-name="${esc(t('contact.mailName'))}"
        data-label-email="${esc(t('contact.mailEmail'))}"
        data-err-name-required="${e('nameRequired')}"
        data-err-name-length="${e('nameLength')}"
        data-err-email-required="${e('emailRequired')}"
        data-err-email-invalid="${e('emailInvalid')}"
        data-err-message-required="${e('messageRequired')}"
        data-err-message-length="${e('messageLength')}"
        data-msg-summary="${esc(t('contact.summary'))}"
        data-msg-success="${esc(t('contact.success'))}"
        data-msg-fallback="${esc(t('contact.fallback'))}"
        data-msg-fallback-link="${esc(t('contact.fallbackLink'))}">
      ${field(ctx, { id: 'cf-name', name: 'name', type: 'text', label: t('contact.name'), autocomplete: 'name', rules: 'required minlength="2" maxlength="60"' })}
      ${field(ctx, { id: 'cf-email', name: 'email', type: 'email', label: t('contact.email'), autocomplete: 'email', rules: 'required maxlength="254"' })}
      ${field(ctx, { id: 'cf-message', name: 'message', label: t('contact.message'), rules: 'required minlength="10" maxlength="2000"', textarea: true })}
        <p class="form-status" role="status" aria-live="polite"></p>
        <button class="btn btn--primary" type="submit">${icons.mail}<span>${esc(t('contact.send'))}</span></button>
        <p class="muted small">${esc(t('contact.hint'))}</p>
      </form>
    </section>
  </div>

  <aside class="side-col">
    <section class="card reveal" aria-labelledby="links-title">
      <h2 id="links-title">${esc(t('contact.linksTitle'))}</h2>
      <ul class="link-list">
        <li><a href="mailto:${esc(profile.email)}">${icons.mail}<span>${esc(t('contact.emailLabel'))}: ${esc(profile.email)}</span></a></li>
        ${each(profile.links, (l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${icons.link}<span>${esc(l.label)}</span><span class="visually-hidden"> ${esc(t('a11y.newTab'))}</span></a></li>`)}
      </ul>
    </section>

    <section id="privacy" class="card reveal" aria-labelledby="privacy-title" tabindex="-1">
      <h2 id="privacy-title">${esc(t('privacy.title'))}</h2>
      <p>${esc(t('privacy.text'))}</p>
    </section>
  </aside>
</div>`;
}
