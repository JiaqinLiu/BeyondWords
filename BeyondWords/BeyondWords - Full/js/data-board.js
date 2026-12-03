(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var st = { sketch: null };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function drawUrl(s) { var c = root.BW_SAMPLE || {}; return (c.drawingFolder || 'assets/samples/drawings') + '/' + s.drawing; }
  function avg(a) { a = a.filter(function (v) { return typeof v === 'number'; }); return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function f1(v) { return v == null ? '–' : v.toFixed(1); }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2); }

  function skId(v) { if (v == null || v === '' || v === '?') return null; var n = parseInt(v, 10); return isFinite(n) ? pad2(n) : String(v); }
  var SUBJECTS = [['person', 'People'], ['creature', 'Creatures & ghosts'], ['animal', 'Animals'], ['plant', 'Plants & food'], ['scene', 'Places & scenes'], ['object', 'Objects']];
  function subjectOf(s) { return (root.BW_SAMPLE_SUBJECTS || {})[pad2(s.id)] || null; }
  function subjectLabel(k) { for (var i = 0; i < SUBJECTS.length; i++) if (SUBJECTS[i][0] === k) return SUBJECTS[i][1]; return k; }
  function sessions() {
    return (BW.allSessions ? BW.allSessions() : []).filter(function (s) { return !s.isNew; })
      .map(function (s) { return Object.assign({}, s, { sketch: skId(s.sketch) }); });
  }
  function library() {
    var lib = root.SKETCH_LIBRARY_EMBEDDED || [];
    return lib.map(function (e) { return { id: e.name.replace(/\.\w+$/, ''), src: e.src }; });
  }
  function bar(frac, cls) {
    var b = el('span', { class: 'db-bar' + (cls ? ' ' + cls : '') }, [el('span', { class: 'db-bar-fill' })]);
    b.firstChild.style.width = Math.max(0, Math.min(1, frac)) * 100 + '%';
    return b;
  }

  function renderKpis(list, lib) {
    var host = $('db-kpis'); host.replaceChildren();
    var used = {}; list.forEach(function (s) { if (s.sketch) used[s.sketch] = 1; });
    var withAfter = list.filter(function (s) { return s.afterwards.length; }).length;
    var dates = list.map(function (s) { return s.date; }).sort(function (a, b) { return a - b; });
    var cover = avg(list.map(function (s) { return s.coverage; }));
    [[String(list.length), 'sessions'],
     [dates.length ? day(dates[0]) + ' – ' + day(dates[dates.length - 1]) : '–', 'first – latest', 'is-small'],
     [Object.keys(used).length + ' / ' + lib.length, 'sketches used'],
     [withAfter + ' / ' + list.length, 'with Afterwards'],
     [cover == null ? '–' : Math.round(cover) + '%', 'paper covered, average']
    ].forEach(function (k) {
      host.append(el('div', { class: 'db-kpi' }, [el('span', { class: 'db-kpi-n ' + (k[2] || ''), text: k[0] }), el('span', { class: 'db-kpi-l', text: k[1] })]));
    });
  }

  function renderSketches(list, lib) {
    var host = $('db-sketches'); host.replaceChildren();
    var by = {};
    list.forEach(function (s) { var k = s.sketch || '?'; (by[k] = by[k] || []).push(s); });
    var max = Math.max.apply(null, lib.map(function (l) { return (by[l.id] || []).length; }).concat([1]));
    host.append(el('div', { class: 'db-row db-head' }, [el('span', { text: 'Sketch' }), el('span', { text: 'Times used' }), el('span', { text: '' }),
      el('span', { text: 'Child' }), el('span', { text: 'Guess' })]));
    lib.forEach(function (l) {
      var g = by[l.id] || [];
      var row = el('button', { type: 'button', class: 'db-row' + (st.sketch === l.id ? ' is-on' : '') + (g.length ? '' : ' is-zero'),
        'aria-pressed': String(st.sketch === l.id), 'aria-label': 'Sketch ' + l.id + ', used ' + g.length + ' times' });
      var img = el('img', { alt: '', src: l.src, class: 'db-thumb' });
      row.append(el('span', { class: 'db-sk' }, [img, el('span', { class: 'num', text: l.id })]), bar(g.length / max),
        el('span', { class: 'num db-c', text: String(g.length) }),
        el('span', { class: 'num db-m', text: f1(avg(g.map(function (s) { return s.scores.child.drawing; }))) }),
        el('span', { class: 'num db-m', text: f1(avg(g.map(function (s) { return s.scores.parent.drawing; }))) }));
      row.disabled = !g.length;
      row.addEventListener('click', function () { st.sketch = st.sketch === l.id ? null : l.id; render(); });
      host.append(row);
    });
    var missing = (by['?'] || []).length;
    $('db-sk-note').textContent = (missing ? missing + ' session' + (missing > 1 ? 's have' : ' has') + ' no sketch number. ' : '') +
      'Scores are the drawing moods, 1–5. Whether the paper was turned or flipped while drawing is not recorded yet.';
  }

  function renderOverview(list) {
    var host = $('db-right'); host.replaceChildren();

    var months = {}, keys = [];
    list.forEach(function (s) { var k = s.date.getFullYear() * 12 + s.date.getMonth(); if (!(k in months)) { months[k] = 0; keys.push(k); } months[k]++; });
    keys.sort(function (a, b) { return a - b; });
    var all = []; for (var k = keys[0]; k <= keys[keys.length - 1]; k++) all.push(k);
    var mx = Math.max.apply(null, all.map(function (k) { return months[k] || 0; }).concat([1]));
    var cols = el('div', { class: 'db-cols' });
    all.forEach(function (k) {
      var n = months[k] || 0, c = el('div', { class: 'db-col' }, [el('span', { class: 'num db-col-n', text: n ? String(n) : '' }), el('span', { class: 'db-col-b' }), el('span', { class: 'db-col-l', text: MONTHS[k % 12] })]);
      c.children[1].style.height = (n / mx * 100) + '%';
      cols.append(c);
    });
    host.append(section('Sessions per month', cols));

    var land = list.filter(function (s) { return s.paper[0] >= s.paper[1]; }).length;
    host.append(section('Paper', el('div', { class: 'db-split' }, [
      splitRow('Landscape', land, list.length), splitRow('Portrait', list.length - land, list.length)])));

    function mean(who, what) { return avg(list.map(function (s) { return s.scores[who][what]; })); }
    var gap = avg(list.map(function (s) { var a = s.scores.parent.drawing, b = s.scores.child.drawing; return a != null && b != null ? Math.abs(a - b) : null; }));
    host.append(section('Mood, average of all sessions', el('div', { class: 'db-moods' }, [
      el('div', { class: 'db-mood-h' }, [el('span'), el('span', { text: 'Drawing' }), el('span', { text: 'Chat' })]),
      el('div', {}, [el('span', { text: 'Child' }), el('span', { class: 'num', text: f1(mean('child', 'drawing')) }), el('span', { class: 'num', text: f1(mean('child', 'chat')) })]),
      el('div', {}, [el('span', { text: 'Your guess' }), el('span', { class: 'num', text: f1(mean('parent', 'drawing')) }), el('span', { class: 'num', text: f1(mean('parent', 'chat')) })]),
      el('p', { class: 'db-small', text: 'Average distance between guess and answer (drawing): ' + f1(gap) })
    ])));

    var share = {};
    list.forEach(function (s) { (s.colours || []).forEach(function (c) { share[c[0]] = (share[c[0]] || 0) + c[1]; }); });
    var tot = Object.keys(share).reduce(function (a, k) { return a + share[k]; }, 0) || 1;
    var top = Object.keys(share).sort(function (a, b) { return share[b] - share[a]; }).slice(0, 6);
    var cbox = el('div', { class: 'db-split' });
    top.forEach(function (c) { cbox.append(splitRow(c[0].toUpperCase() + c.slice(1), share[c], tot, 'is-c-' + c)); });
    host.append(section('Colours across all drawings', cbox));

    var subj = {}, tagged = 0;
    list.forEach(function (s) { var k = subjectOf(s); if (k) { subj[k] = (subj[k] || 0) + 1; tagged++; } });
    var sbox = el('div', { class: 'db-split db-split--wide' });
    SUBJECTS.forEach(function (k) { if (subj[k[0]]) sbox.append(splitRow(k[1], subj[k[0]], tagged || 1)); });
    host.append(section('What the drawings became', sbox));
  }
  function becameText(g) {
    var c = {}; g.forEach(function (s) { var k = subjectOf(s); if (k) c[k] = (c[k] || 0) + 1; });
    var parts = Object.keys(c).map(function (k) { return subjectLabel(k).toLowerCase() + (c[k] > 1 ? ' ×' + c[k] : ''); });
    return parts.length ? ' · became ' + parts.join(', ') : '';
  }
  function section(title, body) { return el('section', { class: 'db-sec' }, [el('h2', { class: 'db-h', text: title }), body]); }
  function splitRow(label, n, tot, cls) {
    return el('div', { class: 'db-srow' }, [el('span', { text: label }), bar(n / tot, cls), el('span', { class: 'num', text: Math.round(n / tot * 100) + '%' })]);
  }

  function renderSketch(list, lib) {
    var host = $('db-right'); host.replaceChildren();
    var g = list.filter(function (s) { return s.sketch === st.sketch; });
    var l = lib.filter(function (x) { return x.id === st.sketch; })[0];
    var back = el('button', { type: 'button', class: 'db-back', text: '← All data' });
    back.addEventListener('click', function () { st.sketch = null; render(); });
    host.append(el('div', { class: 'db-sk-head' }, [l ? el('img', { alt: 'Sketch ' + st.sketch, src: l.src, class: 'db-sk-big' }) : '',
      el('div', {}, [el('h2', { class: 'db-h db-h-big', text: 'Sketch ' + st.sketch }), el('p', { class: 'db-small', text: 'Used ' + g.length + (g.length === 1 ? ' time' : ' times') + becameText(g) }), back])]));
    var grid = el('div', { class: 'db-draws' }), H = 205, made = [];
    g.forEach(function (s) {
      var card = BW.galleryCard ? BW.galleryCard(s, { slip: false }) : el('div');
      var r = BW.galleryRatio ? BW.galleryRatio(s) : 1.414;
      card.style.width = Math.round(H * r) + 'px'; card.style.height = H + 'px';
      card.style.setProperty('--rot', ((s.id * 37 % 7) - 3) * 0.45 + 'deg');
      var k = subjectOf(s);
      card.append(el('span', { class: 'db-info' }, [
        el('span', { class: 'num db-info-no', text: 'No. ' + pad2(s.id) + ' · ' + BW.formatDay(s.date) }),
        k ? el('span', { text: subjectLabel(k) }) : '',
        el('span', { text: 'Child ' + (s.scores.child.drawing || '–') + ' · Guess ' + (s.scores.parent.drawing || '–') })]));
      grid.append(card);
      made.push([card, s.id]);
    });
    host.append(grid);
    made.forEach(function (m) { BW.handFrame && BW.handFrame(m[0], m[1]); });
  }

  function render() {
    var list = sessions(), lib = library();
    renderKpis(list, lib); renderSketches(list, lib);
    if (st.sketch) renderSketch(list, lib); else renderOverview(list);
  }

  BW.views.databoard = {
    enter: function () { if (!BW.dev) { BW.show('home'); return; } st.sketch = null; render(); },
    refresh: function () { if (!BW.dev) BW.show('home'); }
  };
  BW.dataBoard = { state: st, render: render };
})(window);
