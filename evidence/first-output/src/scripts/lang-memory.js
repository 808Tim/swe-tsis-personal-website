// Remembers the visitor's language choice and, on the site root, redirects to
// the stored language, else the first supported browser language, else Kazakh.
(function () {
  var KEY = 'lang';
  var SUPPORTED = ['kk', 'ru', 'en'];
  var FALLBACK = 'kk';

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function remember(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) { /* storage blocked: nothing to remember */ }
  }

  function detect() {
    var saved = read();
    if (SUPPORTED.indexOf(saved) !== -1) return saved;
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).toLowerCase().split('-')[0];
      if (SUPPORTED.indexOf(code) !== -1) return code;
    }
    return FALLBACK;
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-lang]');
    if (link) remember(link.getAttribute('data-lang'));
  });

  if (document.body && document.body.hasAttribute('data-root')) {
    window.location.replace('/' + detect() + '/');
  }
})();
