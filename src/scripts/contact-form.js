// Contact form: validates input with messages in the page language (taken from
// data-* attributes) and then opens the visitor's mail app with a prepared
// message. Nothing is stored or sent by the website itself.
(function () {
  var form = document.querySelector('.contact-form');
  if (!form) return;
  form.noValidate = true; // replace native bubbles with our accessible messages

  var data = form.dataset;
  var status = form.querySelector('.form-status');
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var rules = {
    name: function (v) {
      if (!v) return data.errNameRequired;
      if (v.length < 2 || v.length > 60) return data.errNameLength;
      return '';
    },
    email: function (v) {
      if (!v) return data.errEmailRequired;
      if (v.length > 254 || !EMAIL.test(v)) return data.errEmailInvalid;
      return '';
    },
    message: function (v) {
      if (!v) return data.errMessageRequired;
      if (v.length < 10 || v.length > 2000) return data.errMessageLength;
      return '';
    },
  };

  function showError(input, message) {
    var error = document.getElementById(input.id + '-error');
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
      error.textContent = message;
      error.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      error.textContent = '';
      error.hidden = true;
    }
  }

  function validate() {
    var firstInvalid = null;
    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      var message = rules[name](input.value.trim());
      showError(input, message);
      if (message && !firstInvalid) firstInvalid = input;
    });
    return firstInvalid;
  }

  // Re-check a field when the visitor leaves it after an error was shown.
  form.addEventListener('focusout', function (event) {
    var input = event.target;
    if (rules[input.name] && input.getAttribute('aria-invalid') === 'true') {
      showError(input, rules[input.name](input.value.trim()));
    }
  });

  // Also re-check while typing, so a fixed field loses its error before the visitor
  // taps Send. Otherwise the message disappears on blur, the button moves up and a
  // tap on a phone misses it (found by TC-26).
  form.addEventListener('input', function (event) {
    var input = event.target;
    if (rules[input.name] && input.getAttribute('aria-invalid') === 'true' &&
        !rules[input.name](input.value.trim())) {
      showError(input, '');
    }
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var firstInvalid = validate();
    if (firstInvalid) {
      status.textContent = data.msgSummary;
      status.classList.add('is-error');
      firstInvalid.focus();
      return;
    }
    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    var message = form.elements.message.value.trim();
    var body = message + '\n\n— ' + data.labelName + ': ' + name + '\n— ' + data.labelEmail + ': ' + email;
    var href = 'mailto:' + data.mailto +
      '?subject=' + encodeURIComponent(data.subject) +
      '&body=' + encodeURIComponent(body);
    status.classList.remove('is-error');
    status.textContent = data.msgSuccess + ' ' + data.msgFallback + ' ';
    var link = document.createElement('a');
    link.className = 'mailto-fallback';
    link.href = href;
    link.textContent = data.msgFallbackLink;
    status.appendChild(link);
    window.location.href = href;
  });
})();
