/*
 * Reflection › Inspiration › Beta: "One sketch, many drawings".
 * Overview: every sketch in one block, sortable. Pick one to see every drawing that started from it, as large as
 * the page allows. All drawings are on the same A6 paper, so every sheet on the wall shares one long edge:
 * portrait and landscape drawings are always the same size.
 */
(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;

  // Photo wall area (px) and spacing. The long edge is the largest that fits the area, up to MAX_EDGE.
  var WALL = { w: 824, h: 600, gapX: 34, gapY: 26, caption: 48, minEdge: 120, maxEdge: 420 };

  var CHEVRON = '<svg viewBox="0 0 22 22" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8l7 7 7-7"/></svg>';
  var SORTS = [
    { id: 'most', label: 'Most drawn' },
    { id: 'recent', label: 'Recently drawn' },
    { id: 'least', label: 'Least drawn' },
    { id: 'number', label: 'Sketch number' }
  ];

  var st = { sketch: null, saved: null, sort: 'most', sortTouched: false };
  var waitTimer = 0;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function skId(v) { if (v == null || v === '' || v === '?') return null; var n = parseInt(v, 10); return isFinite(n) ? pad2(n) : String(v); }
  var SUBJECTS = { person: 'Person', creature: 'Creature', animal: 'Animal', plant: 'Plant or food', scene: 'Place or scene', object: 'Object' };
  function subjectOf(s) { return SUBJECTS[(root.BW_SAMPLE_SUBJECTS || {})[pad2(s.id)]] || ''; }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function longDay(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

  function sessions() {
    return BW.allSessions().filter(function (s) { return !s.isNew && s.drawing; })
      .map(function (s) { return Object.assign({}, s, { sketch: skId(s.sketch) }); });
  }
  function library() {
    return (root.SKETCH_LIBRARY_EMBEDDED || []).map(function (e) { return { id: e.name.replace(/\.\w+$/, ''), src: e.src }; });
  }
  function groups(list) {
    var by = {};
    list.forEach(function (s) { if (s.sketch) (by[s.sketch] = by[s.sketch] || []).push(s); });
    return by;
  }
  function drawn(n) { return n + (n === 1 ? ' drawing' : ' drawings'); }
  function latest(g) { return g.reduce(function (m, s) { return Math.max(m, s.date.getTime()); }, 0); }

  /* ---------- sort control for the overview (same markup and look as the other dropdowns) ---------- */
  function buildSort() {
    var host = el('div', { class: 'dd lb-sort', id: 'lb-sort' });
    var pick = SORTS.filter(function (o) { return o.id === st.sort; })[0];
    var label = el('span', { class: 'dd-label', id: 'lb-sort-label', text: 'Sort by' });
    var value = el('span', { class: 'dd-value', id: 'lb-sort-value', text: st.sortTouched ? pick.label : 'Default (' + pick.label + ')' });
    var btn = el('button', { type: 'button', class: 'dd-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-labelledby': 'lb-sort-label lb-sort-value' });
    btn.append(value); btn.insertAdjacentHTML('beforeend', CHEVRON);
    var list = el('ul', { class: 'dd-list', role: 'listbox', 'aria-labelledby': 'lb-sort-label' });
    list.hidden = true;
    SORTS.forEach(function (o) {
      var b = el('button', { type: 'button', class: 'dd-opt', role: 'option', 'aria-selected': String(o.id === st.sort), text: o.label });
      b.addEventListener('click', function () {
        st.sort = o.id; st.sortTouched = true;
        render(); var nb = document.querySelector('#lb-sort .dd-btn'); if (nb) nb.focus();
      });
      list.append(el('li', { role: 'presentation' }, [b]));
    });
    function setOpen(open) { list.hidden = !open; host.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function () { setOpen(list.hidden); });
    host.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !list.hidden) { setOpen(false); btn.focus(); }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !list.hidden) {
        e.preventDefault();
        var items = Array.prototype.slice.call(list.querySelectorAll('.dd-opt'));
        var i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });
    host.addEventListener('focusout', function (e) { if (!host.contains(e.relatedTarget)) setOpen(false); });
    host.append(label, el('div', { class: 'dd-box' }, [btn, list]));
    return host;
  }

  /* ---------- overview: every sketch in one block ---------- */
  function renderOverview(host, list, lib) {
    var by = groups(list);
    var used = lib.filter(function (l) { return (by[l.id] || []).length; }).length;
    host.append(
      el('p', { class: 'rf-beta-tag', text: 'Beta' }),
      el('h2', { class: 'rf-beta-h', text: 'One sketch, many drawings' }),
      el('p', { class: 'rf-beta-text lb-text', text: 'Every drawing starts from one of these sketches. Pick one to see what it became.' }),
      buildSort()
    );
    var rows = lib.map(function (l) { var g = by[l.id] || []; return { l: l, n: g.length, last: latest(g), num: parseInt(l.id, 10) || 0 }; });
    rows.sort(function (a, b) {
      if (st.sort === 'most') return b.n - a.n || a.num - b.num;
      if (st.sort === 'least') return a.n - b.n || a.num - b.num;
      if (st.sort === 'recent') return b.last - a.last || a.num - b.num;
      return a.num - b.num;
    });
    var grid = el('div', { class: 'lb-grid' });
    rows.forEach(function (r) {
      var l = r.l, n = r.n;
      var tile = el('button', { type: 'button', class: 'lb-tile' + (n ? '' : ' is-zero'),
        'aria-label': 'Sketch ' + l.id + ', ' + (n ? drawn(n) : 'not drawn yet') });
      tile.style.setProperty('--stack', String(Math.min(n, 3)));
      tile.append(el('span', { class: 'lb-paper' }, [el('img', { src: l.src, alt: '', draggable: 'false' })]),
        el('span', { class: 'lb-cap' }, [el('span', { class: 'num lb-no', text: l.id }),
          el('span', { class: 'lb-count', text: n ? drawn(n) : 'Not drawn yet' })]));
      if (n) tile.addEventListener('click', function () { st.sketch = l.id; render(); });
      else tile.disabled = true;
      grid.append(tile);
    });
    host.append(el('div', { class: 'lb-block' }, [grid]),
      el('p', { class: 'lb-foot', text: used + ' of ' + lib.length + ' sketches drawn so far · ' + drawn(list.length) + ' in total' }));
  }

  /* ---------- one sketch: its drawings, as large as the area allows ---------- */
  function ratio(s) { return s.paper[0] / s.paper[1]; }
  function size(r, edge) { return r >= 1 ? [edge, Math.round(edge / r)] : [Math.round(edge * r), edge]; }
  // Rows the wall would wrap into at this edge, and its total height.
  function pack(ratios, edge) {
    var rows = [], row = [], w = 0;
    ratios.forEach(function (r) {
      var iw = size(r, edge)[0];
      if (row.length && w + WALL.gapX + iw > WALL.w) { rows.push(row); row = []; w = 0; }
      w += (row.length ? WALL.gapX : 0) + iw; row.push(r);
    });
    if (row.length) rows.push(row);
    var h = rows.reduce(function (t, rw) {
      return t + Math.max.apply(null, rw.map(function (r) { return size(r, edge)[1]; })) + WALL.caption;
    }, 0) + WALL.gapY * (rows.length - 1);
    return { rows: rows.length, h: h };
  }
  function bestEdge(ratios) {
    for (var e = WALL.maxEdge; e > WALL.minEdge; e -= 2) if (pack(ratios, e).h <= WALL.h) return e;
    return WALL.minEdge;
  }

  function renderDetail(host, list, lib) {
    var l = lib.filter(function (x) { return x.id === st.sketch; })[0];
    var g = list.filter(function (s) { return s.sketch === st.sketch; }).sort(function (a, b) { return a.date - b.date; });
    var span = g.length > 1 ? longDay(g[0].date) + ' – ' + longDay(g[g.length - 1].date) : longDay(g[0].date);
    host.append(
      el('p', { class: 'rf-beta-tag', text: 'Beta' }),
      el('h2', { class: 'rf-beta-h', text: 'Sketch ' + st.sketch }),
      el('p', { class: 'rf-beta-text lb-text', text: drawn(g.length) + ', ' + span + '. All on A6 paper, shown at the same size.' })
    );
    if (l) {
      host.append(el('figure', { class: 'lb-ref' }, [
        el('span', { class: 'lb-ref-sheet' }, [el('img', { src: l.src, alt: 'Sketch ' + st.sketch, draggable: 'false' })]),
        el('figcaption', { text: 'The sketch' })]));
    }

    var edge = bestEdge(g.map(ratio));
    var wall = el('div', { class: 'lb-wall' });
    wall.style.setProperty('--edge', edge + 'px');
    var cards = [];
    g.forEach(function (s) {
      var card = BW.galleryCard(s, { slip: false, backLabel: 'Back to Reflection' });
      card.classList.add('lb-card');
      var wh = size(ratio(s), edge);
      card.style.width = wh[0] + 'px'; card.style.height = wh[1] + 'px';
      card.style.setProperty('--rot', ((s.id * 37 % 7) - 3) * 0.35 + 'deg');
      var sub = subjectOf(s);
      var fig = el('figure', { class: 'lb-item' }, [card,
        el('figcaption', {}, [el('span', { class: 'num lb-cap-no', text: BW.formatNo(s.id) }), ' · ' + BW.formatDay(s.date) + (sub ? ' · ' + sub : '')])]);
      var img = card.querySelector('img');
      if (img) img.addEventListener('load', function () {
        if (!img.naturalWidth) return;
        var nw = size(img.naturalWidth / img.naturalHeight, edge);
        if (Math.abs(nw[0] - card.offsetWidth) > 1 || Math.abs(nw[1] - card.offsetHeight) > 1) {
          card.style.width = nw[0] + 'px'; card.style.height = nw[1] + 'px'; BW.handFrame(card, s.id);
        }
      });
      wall.append(fig);
      cards.push([card, s.id]);
    });
    host.append(el('div', { class: 'lb-area' }, [wall]));

    var back = el('button', { type: 'button', class: 'btn btn--long lb-back', text: 'Back to sketches' });
    back.addEventListener('click', function () { st.sketch = null; render(); });
    var save = el('button', { type: 'button', class: 'btn btn--long rf-corner lb-save', text: 'Talk about these next time' });
    var msg = el('p', { class: 'rf-msg lb-msg', role: 'status', text: 'Saved. You can look through these together next time.' });
    msg.hidden = st.saved !== st.sketch;
    save.addEventListener('click', function () {
      BW.savedLookBack = { sketch: st.sketch, sessions: g.map(function (s) { return s.id; }) };
      st.saved = st.sketch;
      save.classList.add('is-saving'); msg.hidden = true;
      setTimeout(function () { save.classList.remove('is-saving'); msg.hidden = false; }, BW.CFG.SAVE_MS);
    });
    host.append(back, msg, save);
    cards.forEach(function (c) { BW.handFrame(c[0], c[1]); });
  }

  /* ---------- render ---------- */
  function render() {
    var host = $('rf-insp-beta');
    if (!host) return;
    clearTimeout(waitTimer);
    host.replaceChildren();
    var lib = library();
    if (!lib.length) {
      host.append(el('p', { class: 'rf-beta-tag', text: 'Beta' }), el('h2', { class: 'rf-beta-h', text: 'One sketch, many drawings' }),
        el('p', { class: 'rf-beta-text', text: 'Loading the sketches…' }));
      waitTimer = setTimeout(function () { if (!host.hidden) render(); }, 250);
      return;
    }
    var list = sessions();
    if (st.sketch && !list.some(function (s) { return s.sketch === st.sketch; })) st.sketch = null;
    if (st.sketch) renderDetail(host, list, lib); else renderOverview(host, list, lib);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !st.sketch || BW.current() !== 'reflection' || !$('detail').hidden) return;
    var host = $('rf-insp-beta');
    if (!host || host.hidden) return;
    st.sketch = null; render();
  });

  BW.linesBeta = {
    render: render,
    reset: function () { st.sketch = null; },
    isOpen: function () { return !!st.sketch; }
  };
})(window);
