// Subtle fade-in of cards when they scroll into view. Content is hidden only
// after this script has started (class "reveal-ready"), and never when the
// visitor prefers reduced motion, so a failing script cannot hide content.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  var items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  document.documentElement.classList.add('reveal-ready');

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });

  items.forEach(function (item) { observer.observe(item); });
})();
