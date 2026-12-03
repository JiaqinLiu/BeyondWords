(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var core = root.SketchCore, libApp = root.SketchApp;

  var PIXELS_PER_MM = 4;
  var JUDGE_PPM = 5;
  var TOLERANCE_MM = 0.2;
  var INK_ALPHA = 1;
  var THUMB_PPM = 0.42;

  var PAPERS = [
    { id: 'a4h', label: 'A4 ↔', size: [297, 210] },
    { id: 'a4v', label: 'A4 ↕', size: [210, 297] },
    { id: 'a6h', label: 'A6 ↔', size: [148, 105] },
    { id: 'sq', label: 'Square', size: [210, 210] },
    { id: 'wide', label: '16:9', size: [297, 167] }
  ];
  var RUNS = [100, 500, 1000];
  var SHOW_MAX = 100;

  var st = { paper: 'a4h', margin: 10, runs: 100, only: 'all', seed: null, busy: false, results: null };
  var prepared = null, preparing = null, library = null;

  function waitForLibrary() {
    return new Promise(function (resolve, reject) {
      var tries = 0;
      (function check() {
        if (Array.isArray(root.SKETCH_LIBRARY_EMBEDDED) && root.SKETCH_LIBRARY_EMBEDDED.length) {
          libApp.loadLibraryEntries().then(function (r) { resolve(r.entries); }, reject);
        } else if (++tries > 100) reject(new Error('The sketch library could not be loaded (sketches/library-data.js is missing).'));
        else setTimeout(check, 100);
      })();
    });
  }
  function prepareAll(onStep) {
    if (prepared) return Promise.resolve(prepared);
    if (preparing) return preparing;
    preparing = waitForLibrary().then(async function (entries) {
      library = entries;
      var out = [];
      for (var i = 0; i < entries.length; i++) {
        onStep && onStep(i + 1, entries.length);
        out.push(await core.prepareSketch(entries[i]));
        await tick();
      }
      prepared = out;
      return out;
    });
    preparing.catch(function () { preparing = null; });
    return preparing;
  }
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  var jCanvas = null, jCtx = null;
  function paint(ctx, sketch, config, p) {
    var g = p.geometry;
    ctx.translate(p.centerX - g.midpointX * p.scale, p.centerY - g.midpointY * p.scale);
    ctx.rotate(p.angle * Math.PI / 180);
    ctx.scale((p.flip ? -1 : 1) * p.scale, p.scale);
    ctx.drawImage(sketch.canvas, -sketch.referenceX / config.pixelsPerMm, -sketch.referenceY / config.pixelsPerMm,
      sketch.width / config.pixelsPerMm, sketch.height / config.pixelsPerMm);
  }
  function judge(sketch, config, placement) {
    if (!jCanvas) { jCanvas = document.createElement('canvas'); jCtx = jCanvas.getContext('2d', { willReadFrequently: true }); }
    var W = Math.round(config.width * JUDGE_PPM), H = Math.round(config.height * JUDGE_PPM);
    jCanvas.width = W; jCanvas.height = H;
    jCtx.setTransform(JUDGE_PPM, 0, 0, JUDGE_PPM, 0, 0);
    jCtx.clearRect(0, 0, config.width, config.height);
    paint(jCtx, sketch, config, placement);
    jCtx.setTransform(1, 0, 0, 1, 0, 0);
    var m = config.margin * JUDGE_PPM, mi = Math.max(0, Math.floor(m));
    var worst = 0, sides = { top: 0, bottom: 0, left: 0, right: 0 }, inkOut = 0;
    var bands = [
      ['top', 0, 0, W, mi], ['bottom', 0, H - mi, W, mi],
      ['left', 0, mi, mi, H - 2 * mi], ['right', W - mi, mi, mi, H - 2 * mi]
    ];
    bands.forEach(function (b) {
      if (b[3] <= 0 || b[4] <= 0) return;
      var d = jCtx.getImageData(b[1], b[2], b[3], b[4]).data;
      for (var i = 3, k = 0; i < d.length; i += 4, k++) {
        if (d[i] < INK_ALPHA) continue;
        var x = b[1] + (k % b[3]) + 0.5, y = b[2] + Math.floor(k / b[3]) + 0.5;
        var over = Math.max(m - x, x - (W - m), m - y, y - (H - m), 0) / JUDGE_PPM;
        if (over > 0) {
          inkOut++;
          if (over > worst) worst = over;
          var side = (m - y) / JUDGE_PPM === over ? 'top' : (y - (H - m)) / JUDGE_PPM === over ? 'bottom' : (m - x) / JUDGE_PPM === over ? 'left' : 'right';
          if (over > sides[side]) sides[side] = over;
        }
      }
    });
    return { worst: worst, out: worst > TOLERANCE_MM, inkOut: inkOut, sides: sides };
  }

  async function run() {
    if (st.busy) return;
    st.busy = true; st.results = null; render();
    var status = $('pc-status');
    try {
      var sketches = await prepareAll(function (i, n) { status.textContent = 'Reading sketches ' + i + ' / ' + n + ' …'; });
      var pool = st.only === 'all' ? sketches : sketches.filter(function (s) { return s.name === st.only; });
      if (st.seed == null) st.seed = core.createSeed();
      var paper = PAPERS.filter(function (p) { return p.id === st.paper; })[0].size;
      var settings = { paper: paper, pixelsPerMm: PIXELS_PER_MM, margin: st.margin };
      var base = core.createRandomGenerator(st.seed);
      var rows = [], t0 = performance.now();
      for (var i = 0; i < st.runs; i++) {
        var sketch = pool[Math.floor(base() * pool.length)];
        var config = core.buildConfig(sketch, st.seed, settings);
        var rnd = core.createRandomGenerator(Math.floor(base() * 4294967296));
        var row = { i: i + 1, sketch: sketch, config: config };
        try { row.p = core.placeSketch(sketch, config, rnd); row.j = judge(sketch, config, row.p); }
        catch (e) { row.err = e.message; }
        rows.push(row);
        if (i % 10 === 9) { status.textContent = 'Placing and checking ' + (i + 1) + ' / ' + st.runs + ' …'; await tick(); }
      }
      st.results = { rows: rows, ms: performance.now() - t0, seed: st.seed, paper: paper, margin: st.margin, pool: pool.length };
    } catch (e) {
      status.textContent = e.message;
      st.busy = false; render(true);
      return;
    }
    st.busy = false; render();
  }

  function chipRow(label, items, cur, onPick) {
    var row = el('div', { class: 'pc-row' }, [el('span', { class: 'pc-label', text: label })]);
    var g = el('div', { class: 'pc-chips', role: 'radiogroup', 'aria-label': label });
    items.forEach(function (it) {
      var b = el('button', { type: 'button', class: 'pc-chip', role: 'radio', 'aria-checked': String(it.id === cur), text: it.label });
      b.disabled = st.busy;
      b.addEventListener('click', function () { onPick(it.id); });
      g.append(b);
    });
    row.append(g);
    return row;
  }

  function renderControls() {
    var host = $('pc-controls');
    host.replaceChildren();
    host.append(
      chipRow('Paper', PAPERS, st.paper, function (v) { st.paper = v; st.results = null; render(); }),
      chipRow('Safe margin', [5, 10, 15].map(function (n) { return { id: n, label: n + ' mm' }; }), st.margin, function (v) { st.margin = v; st.results = null; render(); }),
      chipRow('Runs', RUNS.map(function (n) { return { id: n, label: String(n) }; }), st.runs, function (v) { st.runs = v; st.results = null; render(); })
    );
    var sel = el('select', { class: 'pc-select', 'aria-label': 'Which sketches' });
    sel.append(el('option', { value: 'all', text: 'All sketches (random, like the printer)' }));
    (prepared || []).forEach(function (s) { sel.append(el('option', { value: s.name, text: 'Only ' + s.name })); });
    if (!prepared) sel.append(el('option', { value: '', text: '(one sketch: run once to load the list)', disabled: 'disabled' }));
    sel.value = st.only; sel.disabled = st.busy;
    sel.addEventListener('change', function () { st.only = sel.value; st.results = null; render(); });
    host.append(el('div', { class: 'pc-row' }, [el('span', { class: 'pc-label', text: 'Sketches' }), sel]));
    // seed
    var seedIn = el('input', { class: 'pc-seed', type: 'text', inputmode: 'numeric', 'aria-label': 'Seed', value: st.seed == null ? '' : String(st.seed), placeholder: 'new' });
    seedIn.disabled = st.busy;
    seedIn.addEventListener('change', function () { var n = parseInt(seedIn.value, 10); st.seed = isFinite(n) ? n >>> 0 : null; st.results = null; render(); });
    var reseed = el('button', { type: 'button', class: 'pc-chip', text: '↻ New' });
    reseed.disabled = st.busy;
    reseed.addEventListener('click', function () { st.seed = core.createSeed(); st.results = null; render(); });
    host.append(el('div', { class: 'pc-row' }, [el('span', { class: 'pc-label', text: 'Seed' }), el('div', { class: 'pc-chips' }, [seedIn, reseed])]));
    var go = el('button', { type: 'button', class: 'btn pc-run', id: 'pc-run', text: st.busy ? 'Running…' : 'Run check' });
    go.disabled = st.busy;
    go.addEventListener('click', run);
    host.append(go);
  }

  function pct(n, d) { return d ? (n / d * 100).toFixed(n && n / d < 0.01 ? 2 : 1) + '%' : '–'; }

  function renderSummary() {
    var host = $('pc-summary');
    host.replaceChildren();
    var r = st.results;
    $('pc-dists').replaceChildren();
    if (!r) {
      host.append(el('p', { class: 'pc-hint', text: 'Pick a paper and press Run check. The printer places one sketch per card, ' +
        'then every inked pixel in the margin is checked on a separate drawing — not with the printer’s own outline maths.' }));
      return;
    }
    var ok = r.rows.filter(function (x) { return x.p; }), out = ok.filter(function (x) { return x.j.out; });
    var errs = r.rows.length - ok.length;
    var worst = ok.reduce(function (m, x) { return Math.max(m, x.j.worst); }, 0);
    var big = el('div', { class: 'pc-big' }, [
      el('p', {}, [el('span', { class: 'num pc-n' + (out.length ? ' is-bad' : ''), text: String(out.length) }), el('span', { text: ' of ' + ok.length + ' out of bounds' })]),
      el('p', {}, [el('span', { class: 'num pc-n2', text: worst.toFixed(2) }), el('span', { class: 'pc-unit', text: 'mm' }), el('span', { text: ' furthest ink past the margin' })])
    ]);
    host.append(big);
    var meta = el('ul', { class: 'pc-meta-list' });
    [['Seed', String(r.seed)], ['Paper', r.paper[0] + ' × ' + r.paper[1] + ' mm, margin ' + r.margin + ' mm'],
     ['Sketches', st.only === 'all' ? 'all ' + r.pool + ', random' : st.only], ['Time', (r.ms / 1000).toFixed(1) + ' s']]
      .concat(errs ? [['Not placed', String(errs)]] : [])
      .forEach(function (kv) { meta.append(el('li', {}, [el('span', { text: kv[0] }), el('span', { text: kv[1] })])); });
    host.append(meta);
    host.append(el('p', { class: 'pc-meta', text: 'Judge: drawn at ' + JUDGE_PPM + ' px/mm, ink = any visible pixel, under ' + TOLERANCE_MM + ' mm counts as touching, not out.' }));

    function bars(title, keys, get, rule) {
      var counts = {}; keys.forEach(function (k) { counts[k] = 0; });
      ok.forEach(function (x) { var k = get(x); counts[k] = (counts[k] || 0) + 1; });
      var box = el('div', { class: 'pc-dist' }, [el('p', { class: 'pc-dist-h' }, [title, rule ? el('span', { class: 'pc-rule', text: rule }) : ''])]);
      keys.forEach(function (k) {
        var bar = el('span', { class: 'pc-bar' }, [el('span', { class: 'pc-bar-fill' })]);
        bar.firstChild.style.width = (ok.length ? counts[k] / ok.length * 100 : 0) + '%';
        box.append(el('div', { class: 'pc-dist-row' }, [el('span', { text: k }), bar, el('span', { class: 'num', text: pct(counts[k], ok.length) })]));
      });
      return box;
    }
    var dh = $('pc-dists'); dh.replaceChildren();
    dh.append(el('div', { class: 'pc-dists-in' }, [
      bars('Angle', ['main', 'diagonal', 'side'], function (x) { return x.p.angleTier; }, 'accept 1 / .66 / .33'),
      bars('Flipped', ['yes', 'no'], function (x) { return x.p.flip ? 'yes' : 'no'; }, '50%'),
      bars('Position', ['center', 'edge', 'corner'], function (x) { return x.p.zone; }, 'corner accept .64')
    ]));
  }

  function renderGrid() {
    var host = $('pc-grid');
    host.replaceChildren();
    var r = st.results;
    if (!r) {
      if (st.busy) host.append(el('p', { class: 'pc-status', id: 'pc-status', text: 'Starting …' }));
      else host.append(el('p', { class: 'pc-status', id: 'pc-status', text: '' }));
      return;
    }
    host.append(el('p', { class: 'pc-status', id: 'pc-status', hidden: 'hidden' }));
    var shown = r.rows.slice(0, SHOW_MAX);
    var extra = r.rows.slice(SHOW_MAX).filter(function (x) { return !x.p || x.j.out; });
    var ratio = r.paper[0] / r.paper[1];
    host.style.setProperty('--pc-cols', ratio >= 1.2 ? 10 : ratio >= 0.9 ? 12 : 14);
    shown.concat(extra).forEach(function (x) {
      var b = el('button', { type: 'button', class: 'pc-cell' + (!x.p ? ' is-err' : x.j.out ? ' is-out' : ''),
        'aria-label': 'Card ' + x.i + (x.p ? (x.j.out ? ', out of bounds' : ', inside') : ', could not be placed') });
      if (x.p) {
        var c = document.createElement('canvas');
        core.drawPage(c, x.sketch, x.config, x.p, THUMB_PPM * (r.paper[0] < 160 ? 1.6 : 1));
        b.append(c);
      } else b.append(el('span', { text: '!' }));
      b.append(el('span', { class: 'pc-i num', text: String(x.i) }));
      b.addEventListener('click', function () { inspect(x, b); });
      host.append(b);
    });
    if (r.rows.length > SHOW_MAX) host.append(el('p', { class: 'pc-more', text: 'Showing the first ' + SHOW_MAX + (extra.length ? ' + every card that went out' : '') + '.' }));
  }

  function inspect(x, opener) {
    var pop = $('pc-inspect');
    pop.replaceChildren();
    var close = el('button', { type: 'button', class: 'pc-close', 'aria-label': 'Close', text: '×' });
    close.addEventListener('click', function () { pop.hidden = true; opener && opener.focus(); });
    pop.append(close, el('h2', { class: 'pc-ins-h', text: 'Card ' + x.i + (x.p ? (x.j.out ? ' · out' : ' · inside') : ' · not placed') }));
    if (!x.p) { pop.append(el('p', { text: x.err })); pop.hidden = false; return; }
    var c = document.createElement('canvas');
    var ppm = Math.min(440 / x.config.width, 380 / x.config.height);
    core.drawPage(c, x.sketch, x.config, x.p, ppm);
    if (x.j.out) {
      var ctx = c.getContext('2d'); ctx.setTransform(ppm, 0, 0, ppm, 0, 0);
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--error').trim() || '#C2373F';
      ctx.lineWidth = 1.2;
      var m = x.config.margin, W = x.config.width, H = x.config.height;
      if (x.j.sides.top) { ctx.beginPath(); ctx.moveTo(m, m); ctx.lineTo(W - m, m); ctx.stroke(); }
      if (x.j.sides.bottom) { ctx.beginPath(); ctx.moveTo(m, H - m); ctx.lineTo(W - m, H - m); ctx.stroke(); }
      if (x.j.sides.left) { ctx.beginPath(); ctx.moveTo(m, m); ctx.lineTo(m, H - m); ctx.stroke(); }
      if (x.j.sides.right) { ctx.beginPath(); ctx.moveTo(W - m, m); ctx.lineTo(W - m, H - m); ctx.stroke(); }
    }
    pop.append(el('div', { class: 'pc-ins-paper' }, [c]));
    var p = x.p, dl = el('dl', { class: 'pc-ins-dl' });
    [['Sketch', x.sketch.name], ['Angle', p.angle + '° (' + p.angleTier + ')'], ['Flipped', p.flip ? 'yes' : 'no'],
     ['Longest edge', p.rotatedLongestMm.toFixed(1) + ' mm'], ['Centre', p.centerX.toFixed(1) + ', ' + p.centerY.toFixed(1) + ' mm (' + p.zone + ')'],
     ['Furthest ink past margin', x.j.worst.toFixed(2) + ' mm'], ['Re-tries inside the printer', String(p.globalRestarts)]
    ].forEach(function (kv) { dl.append(el('dt', { text: kv[0] }), el('dd', { class: 'num', text: kv[1] })); });
    pop.append(dl);
    pop.hidden = false;
  }

  function render() {
    renderControls(); renderSummary(); renderGrid();
    if (st.busy) $('pc-inspect').hidden = true;
  }

  BW.views.printercheck = {
    enter: function () { if (!BW.dev) { BW.show('home'); return; } $('pc-inspect').hidden = true; render(); },
    refresh: function () { if (!BW.dev) BW.show('home'); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('view-printercheck')) return;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && BW.current() === 'printercheck' && !$('pc-inspect').hidden) $('pc-inspect').hidden = true;
    });
  });

  BW.printerCheck = { state: st, run: run, judge: judge };
})(window);
