// Study-path building on the Education page. Without this script the drawing
// is static and every semester panel is listed. With it, a floor (in the
// drawing or in the list of buttons) selects one semester and shows its panel.
(function () {
  var root = document.querySelector('.campus');
  if (!root) return;

  var nav = root.querySelector('.floor-nav');
  var buttons = Array.prototype.slice.call(root.querySelectorAll('.floor-btn'));
  var panels = root.querySelectorAll('.floor-panel');
  var floors = root.querySelectorAll('.building .floor, .b3d .f3d');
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

  // 3D model: turn it by dragging (mouse, pen or finger). A drag is not a click.
  var scene = root.querySelector('.b3d-scene');
  var model = scene && scene.querySelector('.b3d');
  var moved = false;
  if (model && window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d')) {
    scene.hidden = false;
    root.querySelector('.campus-drawing').classList.add('is-3d');
    root.querySelector('.b3d-hint').hidden = false;
    var ry = -34;
    var rx = -16;
    var start = null;
    var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
    var apply = function () {
      model.style.setProperty('--ry', ry + 'deg');
      model.style.setProperty('--rx', rx + 'deg');
    };
    scene.addEventListener('pointerdown', function (e) {
      start = { x: e.clientX, y: e.clientY, ry: ry, rx: rx };
      moved = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!start) return;
      var dx = e.clientX - start.x;
      var dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) {
        moved = true;
        scene.classList.add('is-dragging');
      }
      ry = clamp(start.ry + dx * 0.45, -120, 60);
      rx = clamp(start.rx - dy * 0.25, -40, -4);
      apply();
    });
    var stop = function () { start = null; scene.classList.remove('is-dragging'); };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }

  each(floors, function (f) {
    var n = f.getAttribute('data-sem');
    f.addEventListener('click', function () {
      if (moved) { moved = false; return; }
      select(n, true);
    });
    f.addEventListener('mouseenter', function () { hover(n, true); });
    f.addEventListener('mouseleave', function () { hover(n, false); });
  });

  // Nothing is selected at first: the visitor picks a floor.
  select(null, false);
})();
