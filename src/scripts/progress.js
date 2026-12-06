// Academic progress vault. Fetches the AES-256-GCM ciphertext, derives the key
// from the entered password with PBKDF2-SHA256 and decrypts it in the browser.
// The key and decrypted data live only in memory and are dropped on Lock or
// when the page is left. Data is rendered with DOM APIs only (no innerHTML).
(function () {
  var vault = document.querySelector('.vault');
  if (!vault) return;
  if (!window.crypto || !window.crypto.subtle) {
    // WebCrypto exists only on HTTPS (secure contexts): explain instead of showing nothing.
    var note = vault.querySelector('.vault-status');
    note.textContent = vault.dataset.msgUnsupported;
    note.classList.add('is-error');
    return;
  }

  var d = vault.dataset;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var form = vault.querySelector('.vault-form');
  var input = vault.querySelector('#vault-password');
  var showBtn = vault.querySelector('.vault-show');
  var submitBtn = form.querySelector('button[type="submit"]');
  var lockedBox = vault.querySelector('.vault-locked');
  var result = vault.querySelector('.vault-result');
  var lockBtn = vault.querySelector('.vault-lock');
  var status = vault.querySelector('.vault-status');
  var svg = vault.querySelector('.chart');
  var tbody = vault.querySelector('.data-table tbody');

  form.hidden = false;
  form.noValidate = true; // show the translated message instead of the browser bubble

  function setStatus(message, isError) {
    status.textContent = message || '';
    status.classList.toggle('is-error', Boolean(isError));
    // Link an error to the password field, as the contact form does.
    if (isError) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', status.id);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }

  function fromBase64(text) {
    var bin = atob(text);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function decrypt(blob, password) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
      .then(function (material) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(blob.salt), iterations: blob.iterations },
          material,
          { name: 'AES-GCM', length: 256 },
          false,
          ['decrypt']
        );
      })
      .then(function (key) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(blob.iv) }, key, fromBase64(blob.ciphertext));
      })
      .then(function (plain) {
        return JSON.parse(new TextDecoder().decode(plain));
      });
  }

  function isValidBlob(b) {
    return b && b.v === 1 && typeof b.salt === 'string' && typeof b.iv === 'string' &&
      typeof b.ciphertext === 'string' && Number.isInteger(b.iterations) &&
      b.iterations >= 600000 && b.iterations <= 5000000; // same floor as the build; a cap stops a frozen tab
  }

  function isValidData(data) {
    return data && Array.isArray(data.semesters) && data.semesters.length > 0 &&
      data.semesters.every(function (s) {
        return Number.isFinite(s.n) && Number.isFinite(s.gpa) && s.gpa >= 0 && s.gpa <= (data.scale || 4) &&
          (s.credits === undefined || Number.isFinite(s.credits));
      });
  }

  function el(name, attrs, text) {
    var node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function shortLabel(n) {
    return d.labelShort.replace('{n}', String(n));
  }

  function renderChart(data) {
    var W = 640, H = 320, left = 52, right = 24, top = 24, bottom = 48;
    var scale = data.scale || 4;
    var list = data.semesters;
    var plotW = W - left - right, plotH = H - top - bottom;
    var inset = 32; // keeps the first/last point and its value label away from the axis labels
    var x = function (i) {
      return list.length === 1 ? left + plotW / 2 : left + inset + ((plotW - 2 * inset) * i) / (list.length - 1);
    };
    var y = function (v) { return top + plotH - (plotH * v) / scale; };

    for (var g = 0; g <= scale; g++) {
      svg.appendChild(el('line', { x1: left, x2: W - right, y1: y(g), y2: y(g), class: 'chart-grid' }));
      svg.appendChild(el('text', { x: left - 10, y: y(g) + 4, class: 'chart-axis', 'text-anchor': 'end' }, g.toFixed(1)));
    }
    var points = list.map(function (s, i) { return x(i) + ',' + y(s.gpa); }).join(' ');
    svg.appendChild(el('polyline', { points: points, pathLength: 1, class: 'chart-line' }));
    list.forEach(function (s, i) {
      svg.appendChild(el('circle', { cx: x(i), cy: y(s.gpa), r: 5, class: 'chart-point' }));
      svg.appendChild(el('text', { x: x(i), y: y(s.gpa) - 12, class: 'chart-value', 'text-anchor': 'middle' }, s.gpa.toFixed(2)));
      svg.appendChild(el('text', { x: x(i), y: H - bottom + 24, class: 'chart-axis', 'text-anchor': 'middle' }, shortLabel(s.n)));
    });
  }

  function renderTable(data) {
    data.semesters.forEach(function (s) {
      var row = document.createElement('tr');
      [d.labelSemester + ' ' + s.n, s.gpa.toFixed(2), s.credits === undefined ? '—' : String(s.credits)]
        .forEach(function (value, i) {
          var cell = document.createElement(i === 0 ? 'th' : 'td');
          if (i === 0) cell.setAttribute('scope', 'row');
          cell.textContent = value;
          row.appendChild(cell);
        });
      tbody.appendChild(row);
    });
  }

  function clear() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
  }

  function lock(announce) {
    clear();
    result.hidden = true;
    lockedBox.hidden = false;
    input.value = '';
    if (announce) {
      setStatus(d.msgLocked, false);
      input.focus();
    }
  }

  showBtn.addEventListener('click', function () {
    var visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    showBtn.setAttribute('aria-pressed', String(!visible));
    showBtn.textContent = visible ? d.labelShow : d.labelHide;
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var password = input.value;
    if (!password) {
      setStatus(d.msgEmpty, true);
      input.focus();
      return;
    }
    setStatus(d.msgWorking, false);
    submitBtn.disabled = true;

    fetch(d.src, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('load');
        return res.json();
      })
      .catch(function () { throw new Error('load'); })
      .then(function (blob) {
        if (!isValidBlob(blob)) throw new Error('load');
        return decrypt(blob, password).catch(function () { throw new Error('decrypt'); });
      })
      .then(function (data) {
        if (!isValidData(data)) throw new Error('decrypt');
        clear();
        renderChart(data);
        renderTable(data);
        lockedBox.hidden = true;
        result.hidden = false;
        input.value = '';
        setStatus(d.msgUnlocked, false);
        lockBtn.focus();
      })
      .catch(function (err) {
        setStatus(err && err.message === 'load' ? d.msgLoad : d.msgError, true);
        input.select();
      })
      .then(function () {
        submitBtn.disabled = false;
      });
  });

  lockBtn.addEventListener('click', function () { lock(true); });
  window.addEventListener('pagehide', function () { lock(false); });
})();
