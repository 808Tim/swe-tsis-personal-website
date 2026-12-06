// Study-path building on the Education page. Without this script the drawing
// is static and every semester panel is listed. With it, a floor (in the
// drawing or in the list of buttons) selects one semester and shows its panel.
(function () {
  var root = document.querySelector('.campus');
  if (!root) return;

  var nav = root.querySelector('.floor-nav');
  var buttons = Array.prototype.slice.call(root.querySelectorAll('.floor-btn'));
  var panels = root.querySelectorAll('.floor-panel');
  var floors = root.querySelectorAll('.building .floor');
  var hint = root.querySelector('.floor-hint');

  nav.hidden = false;
  root.classList.add('is-interactive');

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  function select(n, focusButton) {
    each(buttons, function (b) {
      var on = b.getAttribute('data-sem') === n;
      b.setAttribute('aria-pressed', String(on));
      if (on && focusButton) b.focus();
    });
    each(panels, function (p) { p.hidden = p.getAttribute('data-sem') !== n; });
    each(floors, function (f) { f.classList.toggle('is-selected', f.getAttribute('data-sem') === n); });
    hint.hidden = n !== null;
  }

  // Hovering a button points at its floor, and the other way round.
  function hover(n, on) {
    each(floors, function (f) { f.classList.toggle('is-hover', on && f.getAttribute('data-sem') === n); });
    each(buttons, function (b) { b.classList.toggle('is-hover', on && b.getAttribute('data-sem') === n); });
  }

  each(buttons, function (b, i) {
    var n = b.getAttribute('data-sem');
    b.addEventListener('click', function () { select(n, false); });
    b.addEventListener('mouseenter', function () { hover(n, true); });
    b.addEventListener('mouseleave', function () { hover(n, false); });
    b.addEventListener('focus', function () { hover(n, true); });
    b.addEventListener('blur', function () { hover(n, false); });
    // Up and down arrows move between floors, like going up and down the building.
    b.addEventListener('keydown', function (e) {
      var next = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
      if (next < 0 || next >= buttons.length) return;
      e.preventDefault();
      buttons[next].focus();
    });
  });

  each(floors, function (f) {
    var n = f.getAttribute('data-sem');
    f.addEventListener('click', function () { select(n, true); });
    f.addEventListener('mouseenter', function () { hover(n, true); });
    f.addEventListener('mouseleave', function () { hover(n, false); });
  });

  // Nothing is selected at first: the visitor picks a floor.
  select(null, false);
})();
