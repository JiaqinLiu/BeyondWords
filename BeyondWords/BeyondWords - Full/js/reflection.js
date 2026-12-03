(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var RANGES = [
    { id: 'r5', label: 'Recent 5 Records', n: 5 },
    { id: 'r10', label: 'Recent 10 Records', n: 10 },
    { id: 'r15', label: 'Recent 15 Records', n: 15 },
    { id: 'week', label: 'Records within this week', since: 'week' },
    { id: 'month', label: 'Records within this month', since: 'month' },
    { id: 'm3', label: 'Records within recent 3 months', since: 'm3' },
    { id: 'all', label: 'All Records', all: true }
  ];
  function rangeStart(kind) {
    var now = new Date(), d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (kind === 'week') { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
    if (kind === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
    d.setMonth(d.getMonth() - 3); return d;
  }
  var st = { tab: 'dashboard', sub: null, range: 'r5', rangeTouched: false, domain: 'drawing',
             focusPicks: null, focusChoice: null, newChoice: null };

  function inRange() {
    var all = BW.allSessions();
    var r = RANGES.filter(function (x) { return x.id === st.range; })[0];
    if (r.all) return all;
    if (r.since) { var t0 = rangeStart(r.since); return all.filter(function (s) { return s.date >= t0; }); }
    return all.slice(Math.max(0, all.length - r.n));
  }
  BW.rfInRange = inRange;

  function svg(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }

  function summarise(list, domain) {
    var what = domain === 'drawing' ? 'drawing' : 'talking about their drawings';
    var rows = list.filter(function (s) { return s.scores.parent[domain] && s.scores.child[domain]; })
      .map(function (s) { return { s: s, p: s.scores.parent[domain], c: s.scores.child[domain], d: s.scores.parent[domain] - s.scores.child[domain] }; });
    if (rows.length < 3) return [{ text: 'Come back after a few more sessions — patterns take time.' }];

    var out = [];
    var recent = rows.slice(-3), before = rows.slice(0, -3);

    var big = rows.slice().sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); })[0];
    if (Math.abs(big.d) >= 2) out.push({ pre: 'The biggest difference was in ', link: big.s, post: '. What was different that day?' });

    if (rows.length >= 4) {
      var gapNow = mean(recent.map(function (r) { return Math.abs(r.d); }));
      var gapBefore = mean(before.map(function (r) { return Math.abs(r.d); }));
      if (gapNow < gapBefore) out.push({ text: 'Your guesses and your child’s answers have been getting closer lately.' });
    }

    if (before.length) {
      var shift = mean(recent.map(function (r) { return r.c; })) - mean(before.map(function (r) { return r.c; }));
      if (shift >= 0.8) out.push({ text: 'Your child has been choosing happier faces for ' + what + ' recently.' });
      else if (shift <= -0.8) out.push({ text: 'Your child has been choosing less happy faces for ' + what + ' recently.' });
    }

    var bias = mean(rows.map(function (r) { return r.d; }));
    if (bias >= 0.8) out.push({ text: 'You often guessed a bit happier than your child said.' });
    else if (bias <= -0.8) out.push({ text: 'You often guessed a bit less happy than your child said.' });

    if (!out.length) {
      var close = rows.filter(function (r) { return Math.abs(r.d) <= 1; }).length;
      out.push({ text: 'Your guesses were close to your child’s answers in ' + close + ' of ' + rows.length + ' sessions.' });
    }
    return out.slice(0, 2);
  }
  BW.summarise = summarise;

  function openFromReflection(s, opener) { BW.openDetail(s.id, opener, 'Back to Reflection'); }

  var CH = { w: 844, top: 40, step: 98, left: 44, right: 800, labelY: 478 };
  function levelY(v) { return CH.top + (5 - v) * CH.step; }

  function faceInSvg(level, cx, cy, size) {
    var holder = document.createElementNS(SVG_NS, 'g');
    holder.innerHTML = BW.faceSvg(level);
    var face = holder.firstChild;
    face.setAttribute('x', cx - size / 2); face.setAttribute('y', cy - size / 2);
    face.setAttribute('width', size); face.setAttribute('height', size);
    return face;
  }

  function renderDashboard() {
    var list = inRange(), domain = st.domain;
    setDomainTitle();

    var sum = $('rf-summary');
    sum.replaceChildren();
    summarise(list, domain).forEach(function (line) {
      var p = el('p');
      if (line.link) {
        var b = el('button', { type: 'button', class: 'rf-link' });
        b.append(el('span', { class: 'num', text: BW.formatNo(line.link.id) }), ' (' + BW.formatDay(line.link.date) + ')');
        b.addEventListener('click', function () { openFromReflection(line.link, b); });
        p.append(line.pre, b, line.post);
      } else p.textContent = line.text;
      sum.append(p);
    });

    var chart = $('rf-chart');
    chart.replaceChildren();
    var nPts = list.filter(function (s) { return s.scores.child[domain]; }).length;
    var MIN_STEP = 92;
    var W = Math.max(844, CH.left * 2 + (nPts - 1) * MIN_STEP);
    CH.w = W; CH.right = W - CH.left;
    chart.setAttribute('viewBox', '0 0 ' + W + ' 520');
    chart.style.width = W + 'px';
    for (var v = 1; v <= 5; v++) chart.append(svg('line', { class: 'ch-level', x1: 20, x2: CH.w - 10, y1: levelY(v), y2: levelY(v) }));

    var pts = list.filter(function (s) { return s.scores.child[domain]; });
    var many = false, size = pts.length > 6 ? 58 : 72;
    var xs = pts.map(function (s, i) { return pts.length === 1 ? CH.w / 2 : CH.left + i * (CH.right - CH.left) / (pts.length - 1); });

    var colW = pts.length > 1 ? Math.min(76, (CH.right - CH.left) / (pts.length - 1) * 0.78) : 76;
    var cols = pts.map(function (s, i) {
      var top = CH.top - size / 2 - 12, bottom = CH.labelY + (many ? 14 : 38);
      var r = svg('rect', { class: 'ch-col', x: xs[i] - colW / 2, y: top, width: colW, height: bottom - top, rx: Math.min(colW / 2, 24) });
      chart.append(r);
      return r;
    });

    pts.forEach(function (s, i) {
      var p = s.scores.parent[domain], c = s.scores.child[domain];
      if (p && p !== c) chart.append(svg('line', { class: 'ch-gap', x1: xs[i], x2: xs[i], y1: levelY(c), y2: levelY(p) }));
    });
    if (pts.length > 1) {
      chart.append(svg('polyline', { class: 'ch-line', points: pts.map(function (s, i) { return xs[i] + ',' + levelY(s.scores.child[domain]); }).join(' ') }));
    }
    pts.forEach(function (s, i) {
      var p = s.scores.parent[domain], c = s.scores.child[domain];
      var g = svg('g', { class: 'ch-point', tabindex: '0', role: 'button',
        'aria-label': BW.formatNo(s.id) + ', ' + BW.formatDay(s.date) + ': your child chose ' + c + ' of 5' + (p ? ', your guess was ' + p + ' of 5' : '') + '. Open this session.' });
      if (p && p !== c) g.append(svg('circle', { class: 'ch-guess', cx: xs[i], cy: levelY(p), r: size * 0.3 }));
      var faceG = svg('g', { class: 'ch-face' });
      faceG.append(faceInSvg(c, xs[i], levelY(c), size));
      if (p && p === c) faceG.append(svg('circle', { class: 'ch-guess is-ring', cx: xs[i], cy: levelY(c), r: size * 0.62 }));
      g.append(faceG);
      var label = svg('text', { class: 'ch-label num', x: xs[i], y: CH.labelY, 'text-anchor': 'middle' });
      label.append(svg('tspan', { x: xs[i] }, BW.formatNo(s.id)));
      if (!many) label.append(svg('tspan', { x: xs[i], dy: 24 }, BW.formatDay(s.date)));
      g.append(label);
      [g, cols[i]].forEach(function (t) {
        t.addEventListener('pointerenter', function () { cols[i].classList.add('is-on'); });
        t.addEventListener('pointerleave', function () { cols[i].classList.remove('is-on'); });
      });
      cols[i].addEventListener('click', function () { openFromReflection(s, g); });
      g.addEventListener('focus', function () { if (g.matches(':focus-visible')) cols[i].classList.add('is-focus'); });
      g.addEventListener('blur', function () { cols[i].classList.remove('is-focus'); });
      g.addEventListener('click', function () { openFromReflection(s, g); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFromReflection(s, g); } });
      chart.append(g);
    });
    $('rf-empty').hidden = pts.length > 0;
    var wrap = $('rf-chart-wrap');
    wrap.classList.toggle('is-scroll', W > 844);
    stopGlide(); wrap.scrollLeft = W;
  }

  function setDomainTitle() {
    var d = st.domain;
    $('rf-dom').setAttribute('data-mode', d);
    $('rf-dom-h').textContent = d === 'drawing' ? 'Drawing' : 'Discussion';
    [['drawing', $('rf-word-drawing')], ['chat', $('rf-word-chat')]].forEach(function (p) {
      var cur = p[0] === d;
      p[1].classList.toggle('is-big', cur);
      p[1].classList.toggle('is-small', !cur);
      p[1].setAttribute('aria-label', cur ? 'Showing ' + p[1].textContent + '. Switch view' : 'Switch to ' + p[1].textContent);
    });
  }

  function swapDomain() {
    st.domain = st.domain === 'drawing' ? 'chat' : 'drawing';
    setDomainTitle();
    var panel = $('rf-dashboard');
    if (BW.reducedMotion()) { renderDashboard(); return; }
    panel.classList.add('is-swapping');
    setTimeout(function () { renderDashboard(); panel.classList.remove('is-swapping'); }, 220);
  }

  var CLOUD = { w: 844, h: 590 };
  var CLOUD_COLOURS = ['var(--deco-7)', 'var(--deco-1)', 'var(--deco-6)', 'var(--deco-4)', 'var(--deco-2)'];

  function seeded(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  var picked = null;
  function closeWord() {
    var host = $('rf-cloud');
    host.classList.remove('has-pick');
    Array.prototype.forEach.call(host.querySelectorAll('.cloud-word.is-picked'), function (n) { n.classList.remove('is-picked'); n.setAttribute('aria-expanded', 'false'); });
    var pop = host.querySelector('.cloud-pop');
    if (pop) pop.remove();
    picked = null;
  }

  function pickWord(word, node) {
    if (picked === word) { closeWord(); return; }
    closeWord();
    picked = word;
    var host = $('rf-cloud');
    host.classList.add('has-pick');
    node.classList.add('is-picked');
    node.setAttribute('aria-expanded', 'true');

    var re = new RegExp('\\b(' + word + ')(e?s)?\\b', 'i');
    var hits = [];
    inRange().slice().reverse().forEach(function (s) {
      var line = s.notes.map(function (n) { return n.text; }).concat(s.afterwards).filter(function (t) { return re.test(t); })[0];
      if (line) hits.push({ s: s, line: line });
    });

    var pop = el('div', { class: 'cloud-pop', role: 'dialog', 'aria-label': 'Notes with ' + word });
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    pop.append(el('p', { class: 'cloud-pop-h' }, ['“' + word + '” · in ', el('span', { class: 'num', text: String(hits.length) }),
      hits.length === 1 ? ' session' : ' sessions']));
    var ul = el('ul', { class: 'cloud-hits' });
    hits.slice(0, 4).forEach(function (h) {
      var b = el('button', { type: 'button', class: 'cloud-hit' });
      var m = h.line.match(re), at = m ? m.index : 0;
      var snip = el('span', { class: 'cloud-snip' }, [h.line.slice(0, at), el('mark', { text: m ? m[0] : '' }), h.line.slice(at + (m ? m[0].length : 0))]);
      b.append(el('span', { class: 'cloud-hit-id' }, [el('span', { class: 'num', text: BW.formatNo(h.s.id) }), ' · ' + BW.formatDay(h.s.date)]), snip);
      b.addEventListener('click', function () { openFromReflection(h.s, b); });
      ul.append(el('li', {}, [b]));
    });
    pop.append(ul);
    if (hits.length > 4) pop.append(el('p', { class: 'cloud-more', text: '+ ' + (hits.length - 4) + ' more in this range' }));
    host.append(pop);

    var W = host.clientWidth, H = host.clientHeight, pw = pop.offsetWidth, ph = pop.offsetHeight;
    var nx = node.offsetLeft, ny = node.offsetTop, nw = node.offsetWidth, nh = node.offsetHeight;
    var left = Math.max(0, Math.min(W - pw, nx + nw / 2 - pw / 2));
    var below = ny + nh + 10, above = ny - ph - 10;
    pop.style.left = left + 'px';
    pop.style.top = (below + ph <= H + 60 || above < -40 ? below : above) + 'px';
    pop.classList.add(below + ph <= H + 60 || above < -40 ? 'is-below' : 'is-above');
    var first = pop.querySelector('.cloud-hit');
    if (first && document.documentElement.classList.contains('kbd')) first.focus();
  }

  function renderCloud() {
    var host = $('rf-cloud');
    picked = null;
    host.replaceChildren();
    host.classList.remove('is-tags');
    var texts = [];
    inRange().forEach(function (s) {
      s.notes.forEach(function (n) { texts.push(n.text); });
      s.afterwards.forEach(function (t) { texts.push(t); });
    });
    var words = BW.wordCounts(texts).slice(0, 36);
    if (!words.length) { host.append(el('p', { class: 'rf-none', text: 'No notes in this range yet.' })); return; }
    var max = words[0].count;

    if (words.length < 12) {
      host.classList.add('is-tags');
      words.forEach(function (w, i) {
        var t = el('button', { type: 'button', class: 'cloud-word', text: w.word });
        t.style.color = CLOUD_COLOURS[i % CLOUD_COLOURS.length];
        t.addEventListener('click', function (e) { e.stopPropagation(); pickWord(w.word, t); });
        host.append(t);
      });
      return;
    }

    var ctx = document.createElement('canvas').getContext('2d');
    var rand = seeded(20261113), placed = [];
    words.forEach(function (w, i) {
      var fs = max === 1 ? 32 : Math.round(24 + (w.count - 1) / (max - 1) * 60);
      ctx.font = '600 ' + fs + 'px Fredoka';
      var bw = ctx.measureText(w.word).width + 14, bh = fs * 1.12;
      var a0 = rand() * Math.PI * 2;
      for (var t = 0; t < 900; t++) {
        var ang = a0 + t * 0.32, rad = 3.2 * t * 0.32;
        var x = CLOUD.w / 2 + Math.cos(ang) * rad * 1.75 - bw / 2;
        var y = CLOUD.h / 2 + Math.sin(ang) * rad - bh / 2;
        if (x < 6 || y < 6 || x + bw > CLOUD.w - 6 || y + bh > CLOUD.h - 6) continue;
        var hit = placed.some(function (r) { return x < r.x + r.w && x + bw > r.x && y < r.y + r.h && y + bh > r.y; });
        if (hit) continue;
        placed.push({ x: x, y: y, w: bw, h: bh });
        var node = el('button', { type: 'button', class: 'cloud-word', text: w.word });
        node.addEventListener('click', function (e) { e.stopPropagation(); pickWord(w.word, node); });
        node.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + bw.toFixed(1) + 'px;height:' + bh.toFixed(1) +
          'px;font-size:' + fs + 'px;color:' + CLOUD_COLOURS[i % CLOUD_COLOURS.length] + ';opacity:' + (0.5 + 0.5 * w.count / max).toFixed(2);
        node.title = w.count + (w.count === 1 ? ' time' : ' times');
        host.append(node);
        break;
      }
    });
  }

  function buildChoices(host, options, current, onPick) {
    host.replaceChildren();
    options.forEach(function (o, i) {
      var b = el('button', { type: 'button', class: 'choice', role: 'radio', 'aria-checked': String(current === o.value) });
      b.append(el('span', { class: 'choice-box', 'aria-hidden': 'true' }), el('span', { text: o.label }));
      b.tabIndex = (current == null ? i === 0 : current === o.value) ? 0 : -1;
      b.addEventListener('click', function () { onPick(o.value); });
      host.append(b);
    });
    host.onkeydown = function (e) {
      var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var items = Array.prototype.slice.call(host.children), i = items.indexOf(document.activeElement);
      var next = options[(i + d + options.length) % options.length];
      onPick(next.value);
      host.children[options.indexOf(next)].focus();
    };
  }

  function savedFlash(btn, msgEl, text) {
    btn.classList.add('is-saving');
    msgEl.hidden = true;
    setTimeout(function () { btn.classList.remove('is-saving'); msgEl.textContent = text; msgEl.hidden = false; }, BW.CFG.SAVE_MS);
  }

  var NONE = '__none__';
  function pickFocusOptions() {
    var lib = (root.BW_FOCUS_LIBRARY || []).slice();
    var used = [BW.savedFocus, root.BW_SAMPLE && root.BW_SAMPLE.nextFocus];
    BW.allSessions().slice(-1).forEach(function (s) { s.notes.forEach(function (n) { if (n.focus) used.push(n.focus); }); });
    lib = lib.filter(function (t) { return used.indexOf(t) < 0; });
    var picks = [];
    while (picks.length < 3 && lib.length) picks.push(lib.splice(Math.floor(Math.random() * lib.length), 1)[0]);
    return picks;
  }

  function renderFocus() {
    if (!st.focusPicks) st.focusPicks = pickFocusOptions();
    var options = st.focusPicks.map(function (t) { return { value: t, label: t.charAt(0).toUpperCase() + t.slice(1) + '.' }; });
    options.push({ value: NONE, label: 'Maybe next time.' });
    buildChoices($('rf-focus-choices'), options, st.focusChoice, function (v) {
      st.focusChoice = v; $('rf-focus-msg').hidden = true; renderFocus();
    });
    $('rf-focus-save').disabled = st.focusChoice == null;
  }

  function moreIdeas() {
    var old = st.focusPicks || [];
    var next = pickFocusOptions().filter(function (t) { return old.indexOf(t) < 0; });
    if (next.length < 3) next = pickFocusOptions();
    st.focusPicks = next.slice(0, 3);
    if (st.focusChoice !== NONE) st.focusChoice = null;
    $('rf-focus-msg').hidden = true;
    var host = $('rf-focus-choices');
    if (BW.reducedMotion()) { renderFocus(); return; }
    host.classList.add('is-swapping');
    setTimeout(function () { renderFocus(); host.classList.remove('is-swapping'); }, 200);
  }

  function renderDiary() {
    var host = $('rf-diary');
    host.replaceChildren();
    var list = inRange(), hex = (root.BW_SAMPLE && root.BW_SAMPLE.colourHex) || {};
    var withColours = list.filter(function (s) { return s.colours; });

    var seen = {}, order = [];
    withColours.forEach(function (s) {
      s.colours.forEach(function (c) { if (!seen[c[0]]) { seen[c[0]] = 0; order.push(c[0]); } seen[c[0]]++; });
    });
    var top = order.slice().sort(function (a, b) { return seen[b] - seen[a]; })[0];
    var line = el('p', { class: 'diary-line' });
    if (top && withColours.length >= 2) {
      line.append(top.charAt(0).toUpperCase() + top.slice(1) + ' showed up in ',
        el('span', { class: 'num', text: String(seen[top]) }), ' of ' + (/^r\d/.test(st.range) ? 'your last ' : 'the '),
        el('span', { class: 'num', text: String(withColours.length) }), /^r\d/.test(st.range) ? ' drawings.' : ' drawings in this range.');
    } else line.textContent = 'Not enough drawings in this range yet.';
    host.append(line);

    var head = el('div', { class: 'diary-row is-head' }, [el('span'), el('span', { text: 'Colours, most to least' }), el('span', { text: 'How much of the paper was filled' })]);
    host.append(head);
    var rows = el('div', { class: 'diary-rows' });
    list.slice().reverse().forEach(function (s) {
      var row = el('div', { class: 'diary-row' });
      var id = el('button', { type: 'button', class: 'rf-link diary-id' });
      id.append(el('span', { class: 'num', text: BW.formatNo(s.id) }), ' · ' + BW.formatDay(s.date));
      id.addEventListener('click', function () { openFromReflection(s, id); });
      row.append(id);
      if (!s.colours) { row.append(el('span', { class: 'diary-none', text: 'Not scanned yet' }), el('span')); rows.append(row); return; }
      var sw = el('span', { class: 'swatches' });
      s.colours.forEach(function (c) {
        var chip = el('span', { class: 'swatch', title: c[0], role: 'img', 'aria-label': c[0] });
        chip.style.background = hex[c[0]] || 'transparent';
        chip.style.flexGrow = String(c[1]);
        sw.append(chip);
      });
      var bar = el('span', { class: 'cover', role: 'img', 'aria-label': 'About ' + Math.round(s.coverage / 10) + ' tenths of the paper filled' });
      var fill = el('span', { class: 'cover-fill' });
      fill.style.width = s.coverage + '%';
      bar.append(fill);
      row.append(sw, bar);
      rows.append(row);
    });
    host.append(rows);
  }

  function renderNewChoice() {
    buildChoices($('rf-new-choices'),
      [{ value: 'yes', label: 'Yes, that sounds fun.' }, { value: 'no', label: 'Not this time.' }],
      st.newChoice, function (v) { st.newChoice = v; $('rf-new-msg').hidden = true; renderNewChoice(); });
    $('rf-new-save').disabled = st.newChoice == null;
  }

  function renderInspBeta() { if (BW.linesBeta) BW.linesBeta.render(); }

  function render() {
    if (!BW.dev) st.sub = null;
    Array.prototype.forEach.call(document.querySelectorAll('.rf-tab'), function (t) {
      var on = t.getAttribute('data-tab') === st.tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-current', on && !st.sub ? 'page' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.rf-subs'), function (g) {
      g.hidden = !BW.dev || g.getAttribute('data-for') !== st.tab;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.rf-subtab'), function (b) {
      var on = b.getAttribute('data-sub') === st.sub;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    var panel = st.sub === 'glass' ? 'words-beta' : st.sub ? 'insp-beta' : st.tab;
    ['dashboard', 'words', 'insp', 'words-beta', 'insp-beta'].forEach(function (id) { $('rf-' + id).hidden = id !== panel; });
    $('view-reflection').classList.toggle('wtb-on', panel === 'words-beta');
    $('rf-range').hidden = panel === 'insp-beta';
    if (panel === 'dashboard') renderDashboard();
    else if (panel === 'words') { renderCloud(); renderFocus(); }
    else if (panel === 'insp') { renderDiary(); renderNewChoice(); }
    else if (panel === 'words-beta') { if (BW.wtBeta) BW.wtBeta.render(inRange()); }
    else renderInspBeta();
    renderRange();
    if (panel !== lastPanel || replay) reveal(panel, lastPanel === null ? ENTER_OFFSET : 0);
    lastPanel = panel; replay = false;
  }

  var RV = {
    frame: 0,
    content: 300,
    wave: 1000,
    lines: 120,
    linesAfter: 0.55
  };
  var ENTER_OFFSET = 260;
  var lastPanel = null, revealTimer = 0, replay = false, stopGlide = function () {};
  var LINE_SEL = '.rf-summary > *, .rf-legend li, .diary-line, .diary-row, .rf-q, .wtb-ctx, .rf-more-ideas, .choice, .rf-tail, .rf-corner, ' +
    '.rf-beta-tag, .rf-beta-h, .rf-beta-text, .wtb-hint, .wtb-dead, .lb-ref, .lb-sort, .lb-foot, .lb-back';

  function reveal(panel, offset) {
    var p = $('rf-' + panel);
    if (!p || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    Array.prototype.forEach.call(p.querySelectorAll('.rv-frame, .rv-pop, .rv-glass, .rv-tile, .rv-line'), function (n) {
      n.classList.remove('rv-frame', 'rv-pop', 'rv-glass', 'rv-tile', 'rv-line'); n.style.removeProperty('--d');
    });
    p.classList.remove('is-revealing'); void p.offsetWidth;
    function at(n, cls, ms) { n.classList.add(cls); n.style.setProperty('--d', Math.round(offset + ms) + 'ms'); }
    var t0 = RV.frame, tc = RV.content, end = tc + RV.wave;

    Array.prototype.forEach.call(p.querySelectorAll('.rf-box, .wtb-stage, .rf-chart-wrap, .rf-beta-soon, .lb-block, .lb-area'), function (n) { at(n, 'rv-frame', t0); });

    var words = Array.prototype.slice.call(p.querySelectorAll('.cloud-word'));
    if (words.length) {
      var box = p.querySelector('.rf-cloud').getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      var info = words.map(function (n, i) {
        var r = n.getBoundingClientRect();
        return { n: n, rank: i / Math.max(1, words.length - 1), dist: Math.hypot(r.left + r.width / 2 - cx, (r.top + r.height / 2 - cy) * 1.5) };
      });
      var maxD = Math.max.apply(null, info.map(function (o) { return o.dist; })) || 1;
      info.forEach(function (o) { at(o.n, 'rv-pop', tc + (0.35 * o.rank + 0.65 * o.dist / maxD) * RV.wave); });
    }

    var svgEl = p.querySelector('.wtb-svg');
    if (svgEl) {
      at(svgEl, 'rv-glass', tc);
      var tiles = Array.prototype.slice.call(svgEl.querySelectorAll('.wtb-tile:not(.is-bg)'));
      var vb = svgEl.viewBox.baseVal, gx = vb.width / 2, gy = vb.height / 2, far = Math.hypot(gx, gy);
      tiles.forEach(function (n) {
        var b; try { b = n.getBBox(); } catch (e) { return; }
        var d = Math.hypot(b.x + b.width / 2 - gx, b.y + b.height / 2 - gy) / far;
        at(n, 'rv-tile', tc + 120 + d * RV.wave * 0.9);
      });
      Array.prototype.forEach.call(svgEl.querySelectorAll('.wtb-tag'), function (n, i) { at(n, 'rv-pop', end + 80 * i); });
    }

    var lines = Array.prototype.slice.call(p.querySelectorAll(LINE_SEL)).filter(function (n) { return n.offsetParent !== null; });
    lines.sort(function (a, b) {
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return Math.round(ra.top) - Math.round(rb.top) || ra.left - rb.left;
    });
    var hasContent = words.length || svgEl;
    var lt = hasContent ? tc + RV.wave * RV.linesAfter : tc;
    lines.forEach(function (n, i) { at(n, 'rv-line', lt + i * RV.lines); });

    p.classList.add('is-revealing');
    clearTimeout(revealTimer);
    revealTimer = setTimeout(function () { p.classList.remove('is-revealing'); }, offset + Math.max(end + 900, lt + lines.length * RV.lines + 700));
  }

  function renderRange() {
    var cur = RANGES.filter(function (r) { return r.id === st.range; })[0];
    var val = $('rf-range-value');
    val.textContent = st.rangeTouched ? cur.label : 'Default (Recent 5 Records)';
    val.classList.toggle('is-default', !st.rangeTouched);
    Array.prototype.forEach.call($('rf-range-list').querySelectorAll('.dd-opt'), function (b) {
      b.setAttribute('aria-selected', String(b.getAttribute('data-id') === st.range));
    });
  }

  function wire() {
    Array.prototype.forEach.call(document.querySelectorAll('.rf-tab'), function (t) {
      t.addEventListener('click', function () { st.tab = t.getAttribute('data-tab'); st.sub = null; render(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.rf-subtab'), function (b) {
      b.addEventListener('click', function () {
        st.sub = b.getAttribute('data-sub');
        if (st.sub === 'lines' && BW.linesBeta) BW.linesBeta.reset();
        render();
      });
    });
    $('rf-word-drawing').addEventListener('click', swapDomain);
    $('rf-word-chat').addEventListener('click', swapDomain);
    BW.highlight($('rf-word-drawing').firstChild); BW.highlight($('rf-word-chat').firstChild);
    Array.prototype.forEach.call(document.querySelectorAll('.rf-tab'), function (t) {
      t.innerHTML = '<span class="rf-tab-t">' + t.innerHTML + '</span>';
      BW.highlight(t.firstChild);
    });
    $('rf-to-words').addEventListener('click', function () { st.tab = 'words'; st.sub = null; render(); });

    var dd = $('rf-range'), list = $('rf-range-list'), btn = $('rf-range-btn');
    RANGES.forEach(function (r) {
      var b = el('button', { type: 'button', class: 'dd-opt', role: 'option', 'data-id': r.id, text: r.label });
      b.addEventListener('click', function () { st.range = r.id; st.rangeTouched = true; toggle(false); replay = true; render(); btn.focus(); });
      list.append(el('li', { role: 'presentation' }, [b]));
    });
    function toggle(open) {
      list.hidden = !open; dd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open));
    }
    btn.addEventListener('click', function () { toggle(list.hidden); });
    dd.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !list.hidden) { toggle(false); btn.focus(); e.stopPropagation(); } });
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest('#rf-range')) toggle(false); });

    $('rf-focus-more').addEventListener('click', moreIdeas);
    document.addEventListener('pointerdown', function (e) { if (picked && !e.target.closest('.cloud-pop, .cloud-word')) closeWord(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && picked && BW.current() === 'reflection') closeWord(); });
    BW.dragScroll && BW.dragScroll($('rf-chart-wrap'));

    var wrap = $('rf-chart-wrap'), target = null, raf = 0;
    function glide() {
      var d = target - wrap.scrollLeft;
      if (Math.abs(d) < 0.6) { wrap.scrollLeft = target; target = null; raf = 0; return; }
      wrap.scrollLeft += d * 0.2;
      raf = requestAnimationFrame(glide);
    }
    stopGlide = function () { if (raf) cancelAnimationFrame(raf); raf = 0; target = null; };
    $('view-reflection').addEventListener('wheel', function (e) {
      if (BW.current() !== 'reflection' || $('rf-dashboard').hidden || !$('detail').hidden) return;
      if (!$('rf-range-list').hidden || e.ctrlKey) return;
      var max = wrap.scrollWidth - wrap.clientWidth;
      if (max <= 0) return;
      var unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? wrap.clientWidth : 1;
      var delta = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
      e.preventDefault();
      if (BW.reducedMotion()) { wrap.scrollLeft = Math.max(0, Math.min(max, wrap.scrollLeft + delta)); return; }
      target = Math.max(0, Math.min(max, (target == null ? wrap.scrollLeft : target) + delta * 1.2));
      if (!raf) raf = requestAnimationFrame(glide);
    }, { passive: false });
    $('rf-focus-save').addEventListener('click', function () {
      if (st.focusChoice == null) return;
      BW.savedFocus = st.focusChoice === NONE ? null : st.focusChoice;
      savedFlash($('rf-focus-save'), $('rf-focus-msg'),
        st.focusChoice === NONE ? 'Saved. No focus for next time.' : 'Saved. You’ll see it in your next notes.');
    });
    $('rf-new-save').addEventListener('click', function () {
      if (st.newChoice == null) return;
      BW.somethingNew = st.newChoice === 'yes';
      savedFlash($('rf-new-save'), $('rf-new-msg'), 'Saved.');
    });
  }

  BW.views.reflection = {
    enter: function () {
      st.tab = 'dashboard'; st.sub = null; st.domain = 'drawing'; lastPanel = null;
      st.focusPicks = null; st.focusChoice = null; st.newChoice = null;
      $('rf-focus-msg').hidden = $('rf-new-msg').hidden = true;
      $('rf-range-list').hidden = true; $('rf-range').classList.remove('is-open');
      render();
    },
    refresh: function () { render(); }
  };

  document.addEventListener('DOMContentLoaded', wire);
})(window);
