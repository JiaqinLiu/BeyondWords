(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var core = root.SketchCore, libApp = root.SketchApp;

  var PIXELS_PER_MM = 4;
  var MARGIN_MM = 10;         // Default (Printer setting)
  var CUSTOM_MIN = 50, CUSTOM_MAX = 420;
  var DISABLED_SKETCHES = [];

  var PAPERS = [
    { id: 'a4', label: 'A4 (210 * 297 mm)', size: [210, 297] },
    { id: 'a6', label: 'A6 (105 * 148 mm)', size: [105, 148] },
    { id: 'square', label: 'Square (210 * 210 mm)', size: [210, 210] },
    { id: 'wide', label: '16:9 (297 * 167 mm)', size: [297, 167] },
    { id: 'four3', label: '4:3 (280 * 210 mm)', size: [280, 210] },
    { id: 'custom', label: 'Personalize Size', size: null }
  ];
  var DIRECTIONS = [{ id: 'h', label: 'Horizontal' }, { id: 'v', label: 'Vertical' }];
  var MARGINS = [{ id: 'default', label: 'Default (Printer setting)' }];

  var CHEVRON = '<svg viewBox="0 0 22 22" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8l7 7 7-7"/></svg>';

  var state, dds = {};

  function freshState() {
    return { paper: 'a4', paperTouched: false, dir: 'h', dirTouched: false, generated: false, busy: false, results: null };
  }

  function buildDropdown(host, opts) {
    var id = host.id;
    host.replaceChildren();
    var label = el('span', { class: 'dd-label', id: id + '-label', text: opts.label });
    var value = el('span', { class: 'dd-value' });
    var btn = el('button', { type: 'button', class: 'dd-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false',
      'aria-labelledby': id + '-label ' + id + '-value' });
    value.id = id + '-value';
    btn.append(value);
    btn.insertAdjacentHTML('beforeend', CHEVRON);
    var list = el('ul', { class: 'dd-list', role: 'listbox', 'aria-labelledby': id + '-label' });
    list.hidden = true;
    opts.options.forEach(function (o) {
      var b = el('button', { type: 'button', class: 'dd-opt', role: 'option', 'data-id': o.id, text: o.label });
      b.addEventListener('click', function () { close(); opts.onPick(o.id); btn.focus(); });
      list.append(el('li', { role: 'presentation' }, [b]));
    });
    host.append(label, el('div', { class: 'dd-box' }, [btn, list]));

    function open() {
      if (state.generated || state.busy) return;
      Object.keys(dds).forEach(function (k) { if (dds[k] !== api) dds[k].close(); });
      host.classList.add('is-open'); list.hidden = false; btn.setAttribute('aria-expanded', 'true');
      refresh();
    }
    function close() {
      if (list.hidden) return;
      host.classList.remove('is-open'); list.hidden = true; btn.setAttribute('aria-expanded', 'false');
      refresh();
    }
    btn.addEventListener('click', function () { list.hidden ? open() : close(); });
    host.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !list.hidden) { close(); btn.focus(); }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !list.hidden) {
        e.preventDefault();
        var items = Array.prototype.slice.call(list.querySelectorAll('.dd-opt'));
        var i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });

    var api = {
      close: close,
      isOpen: function () { return !list.hidden; },
      set: function (text, isDefault, selectedId) {
        value.textContent = text;
        value.classList.toggle('is-default', !!isDefault);
        Array.prototype.forEach.call(list.querySelectorAll('.dd-opt'), function (b) {
          b.setAttribute('aria-selected', String(b.getAttribute('data-id') === selectedId));
        });
      },
      lock: function (locked) { host.classList.toggle('is-locked', locked); btn.disabled = locked; }
    };
    return api;
  }

  function readCustom() {
    var w = Number($('sk-w').value.trim()), h = Number($('sk-h-in').value.trim());
    var okW = $('sk-w').value.trim() !== '' && Number.isFinite(w) && w >= CUSTOM_MIN && w <= CUSTOM_MAX;
    var okH = $('sk-h-in').value.trim() !== '' && Number.isFinite(h) && h >= CUSTOM_MIN && h <= CUSTOM_MAX;
    return { w: w, h: h, okW: okW, okH: okH, ok: okW && okH };
  }

  function paperMm() {
    var size;
    if (state.paper === 'custom') {
      var c = readCustom();
      if (!c.ok) return null;
      size = [c.w, c.h];
    } else {
      size = PAPERS.filter(function (p) { return p.id === state.paper; })[0].size;
    }
    var long = Math.max(size[0], size[1]), short = Math.min(size[0], size[1]);
    return state.dir === 'h' ? [long, short] : [short, long];
  }

  function refresh() {
    var paper = PAPERS.filter(function (p) { return p.id === state.paper; })[0];
    dds.paper.set(state.paperTouched ? paper.label : 'Default (A4)', !state.paperTouched, state.paper);
    var dir = DIRECTIONS.filter(function (d) { return d.id === state.dir; })[0];
    dds.direction.set(state.dirTouched ? dir.label : 'Default (Horizontal)', !state.dirTouched, state.dirTouched ? state.dir : null);
    dds.margin.set('Default (Printer setting)', true, 'default');

    $('sk-custom').hidden = state.paper !== 'custom';

    var anyOpen = Object.keys(dds).some(function (k) { return dds[k].isOpen(); });
    var locked = state.generated || state.busy;
    $('sk-generate').disabled = locked || anyOpen;
    $('sk-decide').disabled = locked;
    $('sk-print').disabled = !state.generated;
    Object.keys(dds).forEach(function (k) { dds[k].lock(locked); });
    $('sk-w').disabled = $('sk-h-in').disabled = locked;
    $('view-sketch').classList.toggle('is-generated', state.generated);

    var mm = paperMm() || [297, 210];
    var portrait = mm[0] < mm[1];
    var view = $('view-sketch'), wasPortrait = view.classList.contains('is-portrait');
    view.classList.toggle('is-portrait', portrait);
    if (wasPortrait !== portrait) setTimeout(function () { BW.redrawFrames($('sk-grid')); }, 520);
    var grid = $('sk-grid');
    var cell = grid.querySelector('.sk-cell');
    var cellRatio = cell.clientWidth && cell.clientHeight ? cell.clientWidth / cell.clientHeight : 1.4;
    Array.prototype.forEach.call(grid.querySelectorAll('.sk-frame'), function (f) {
      f.style.setProperty('--paper-ratio', mm[0] + ' / ' + mm[1]);
      f.classList.toggle('is-wide', mm[0] / mm[1] > cellRatio);
    });
    Array.prototype.forEach.call(grid.querySelectorAll('.sk-frame'), function (f, i) { BW.handFrame(f, i + 2); });
  }

  function clearErrors() {
    [$('sk-w'), $('sk-h-in')].forEach(function (i) { i.removeAttribute('aria-invalid'); i.placeholder = ''; });
    $('sk-range').hidden = true;
  }

  function status(text, isError) {
    var s = $('sk-status');
    s.textContent = text || '';
    s.classList.toggle('is-error', !!isError);
  }

  function drawPage(canvas, item) {
    var config = item.config, placement = item.placement, sketch = item.sketch;
    var px = Math.min(6, 900 / Math.max(config.width, config.height));
    canvas.width = Math.round(config.width * px);
    canvas.height = Math.round(config.height * px);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    ctx.fillRect(0, 0, config.width, config.height);
    var g = placement.geometry;
    ctx.translate(placement.centerX - g.midpointX * placement.scale, placement.centerY - g.midpointY * placement.scale);
    ctx.rotate(placement.angle * Math.PI / 180);
    ctx.scale((placement.flip ? -1 : 1) * placement.scale, placement.scale);
    ctx.drawImage(sketch.canvas,
      -sketch.referenceX / config.pixelsPerMm, -sketch.referenceY / config.pixelsPerMm,
      sketch.width / config.pixelsPerMm, sketch.height / config.pixelsPerMm);
  }

  function waitForLibrary() {
    return new Promise(function (resolve, reject) {
      var tries = 0;
      (function check() {
        if (Array.isArray(root.SKETCH_LIBRARY_EMBEDDED) && root.SKETCH_LIBRARY_EMBEDDED.length) {
          libApp.loadLibraryEntries().then(function (r) { resolve(r.entries); }, reject);
        } else if (++tries > 100) {
          reject(new Error('The sketch library could not be loaded.'));
        } else setTimeout(check, 100);
      })();
    });
  }

  async function runPlacement(settings, opts) {
    opts = opts || {};
    var library = (await waitForLibrary()).filter(function (e) { return DISABLED_SKETCHES.indexOf(e.name) < 0; });
    if (library.length < 4) throw new Error('At least 4 sketches are required.');
    var selected = opts.names
      ? opts.names.map(function (n) { return library.filter(function (e) { return e.name === n; })[0]; })
      : core.selectRandomImages(library, 4);
    var seed = opts.seed != null ? opts.seed : core.createSeed();
    var baseRandom = core.createRandomGenerator(seed);
    var out = [];
    for (var i = 0; i < selected.length; i++) {
      var sketch = await core.prepareSketch(selected[i]);
      var config = core.buildConfig(sketch, seed, settings);
      var random = core.createRandomGenerator(Math.floor(baseRandom() * 4294967296));
      var placement = core.placeSketch(sketch, config, random);
      out.push({ sketch: sketch, config: config, placement: placement });
    }
    return { seed: seed, items: out };
  }

  async function generate(opts) {
    if (state.generated || state.busy) return;
    clearErrors();

    if (state.paper === 'custom') {
      var c = readCustom();
      if (!c.ok) {
        [[$('sk-w'), c.okW], [$('sk-h-in'), c.okH]].forEach(function (p) {
          if (p[1]) return;
          p[0].setAttribute('aria-invalid', 'true');
          if (p[0].value.trim() === '') p[0].placeholder = 'Required';
        });
        if ((!c.okW && $('sk-w').value.trim() !== '') || (!c.okH && $('sk-h-in').value.trim() !== '')) $('sk-range').hidden = false;
        return;
      }
    }

    var mm = paperMm();
    state.busy = true; refresh(); status('Generating…');
    try {
      var result = await runPlacement({ paper: mm, pixelsPerMm: PIXELS_PER_MM, margin: MARGIN_MM }, opts);
      var canvases = $('sk-grid').querySelectorAll('.sk-frame > canvas:not(.hand-frame)');
      result.items.forEach(function (item, i) { drawPage(canvases[i], item); });
      state.results = result;
      state.generated = true;
      BW.session.paper = { width: mm[0], height: mm[1] };
      status('');
    } catch (err) {
      console.error(err);
      status(err.message, true);
    } finally {
      state.busy = false; refresh();
      if (state.generated) $('sk-print').focus();
    }
  }

  function decide() {
    if (state.generated || state.busy) return;
    var fixed = PAPERS.filter(function (p) { return p.size; });
    state.paper = fixed[Math.floor(Math.random() * fixed.length)].id;
    state.dir = Math.random() < 0.5 ? 'h' : 'v';
    state.paperTouched = state.dirTouched = true;
    clearErrors(); refresh();
  }

  function wire() {
    dds.paper = buildDropdown($('dd-paper'), { label: 'Paper Size', options: PAPERS,
      onPick: function (id) { state.paper = id; state.paperTouched = true; clearErrors(); refresh(); } });
    dds.direction = buildDropdown($('dd-direction'), { label: 'Direction', options: DIRECTIONS,
      onPick: function (id) { state.dir = id; state.dirTouched = true; refresh(); } });
    dds.margin = buildDropdown($('dd-margin'), { label: 'Margin', options: MARGINS, onPick: function () { refresh(); } });

    [$('sk-w'), $('sk-h-in')].forEach(function (input) {
      input.addEventListener('input', function () {
        input.value = input.value.replace(/[^\d]/g, '');
        input.removeAttribute('aria-invalid'); input.placeholder = '';
        if (!$('sk-w').hasAttribute('aria-invalid') && !$('sk-h-in').hasAttribute('aria-invalid')) $('sk-range').hidden = true;
        refresh();
      });
    });
    $('sk-decide').addEventListener('click', decide);
    $('sk-generate').addEventListener('click', function () { generate(); });
    $('sk-print').addEventListener('click', function () { BW.show('guide', { step: 2 }); });
    document.addEventListener('pointerdown', function (e) {
      if (BW.current() !== 'sketch' || e.target.closest('.dd')) return;
      Object.keys(dds).forEach(function (k) { dds[k].close(); });
    });
  }

  var wired = false;
  BW.views.sketch = {
    enter: function () {
      if (!wired) { state = freshState(); wire(); wired = true; }
      state = freshState();
      $('sk-w').value = $('sk-h-in').value = '';
      clearErrors(); status('');
      refresh();
    }
  };

  BW.sketchDebug = {
    runPlacement: runPlacement,
    generateWith: function (opts) { return generate(opts); },
    state: function () { return state; }
  };
})(window);
