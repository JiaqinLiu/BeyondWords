(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var NS = 'http://www.w3.org/2000/svg';
  var W = 844, H = 590;
  var CARD_W = 306;

  var NAME = { G: 'What it looks like', C: 'Colours', L: 'Lines & paper', P: 'Pace & pauses', X: 'Changes', S: 'What they say & do', M: 'How they seemed' };
  var ORDER = 'GCLPXSM'.split('');
  var PAL = { G: ['#86E3CE', '#A7E8C4'], C: ['#CCABD8', '#D9B8E6'], L: ['#A8D8EA', '#B9CFF0'], P: ['#D0E6A5', '#E2EBA0'],
              X: ['#FA897B', '#FBA48C'], S: ['#FFDD94', '#FFE7A6'], M: ['#A8AFD6', '#BDB3E0'] };
  var DEEP = { G: '#2E8F78', C: '#7E5596', L: '#3C7FA0', P: '#6C8A2E', X: '#C2493A', S: '#A87A12', M: '#4E5799' };
  var DIM = 0.45;

  var FOCUS = {
    C: ['the colour they reach for first', 'the colour they never use', 'how often they switch colours', 'the colour of the last line they draw'],
    L: ['where on the paper they start', 'what happens at the edges of the paper', 'how they hold the pen', 'the longest line they draw', 'the tiniest detail they add'],
    P: ['the moment they pause', 'how fast they start', 'when they speed up', 'when they slow down', "how they decide they're finished"],
    X: ['something that changed halfway', 'something they added at the very end', 'something they drew twice', 'something they covered up'],
    S: ['the words they say to themselves', 'the sounds they make while drawing', 'the first thing they say about the drawing', 'the names they give to things', 'when they show me something', 'what makes them laugh', "the part they're proudest of"],
    G: ['the names they give to things', 'the first thing they say about the drawing', 'the story behind one small detail'],
    M: ['what makes them laugh', 'the moment they pause', 'when they show me something']
  };

  var WONDER = /\?|\b(maybe|looks? like|looks? a bit|look a bit|seems?|seemed|probably|perhaps|not sure|kind of|some kind|like a|like she|like it|like blood)\b/i;
  var RULES = [
    ['S', /\b(said|says|asked|told|showed me|laughed|laugh|hummed|sang|named|called it)\b/i],
    ['X', /\b(at the (very )?end|turned into|became|changed|at first|started as|added|covered|again|twice)\b/i],
    ['P', /\b(fast|quick(ly)?|slow(ly)?|long time|pause[sd]?|finished|hesitat\w*|concentrated|eager|impatient)\b/i],
    ['L', /\b(lines?|strokes?|pressed|edges?|corner|page|paper|pen|details?|tiny)\b/i],
    ['C', /\b(colou?rs?|colou?ring|purple|green|red|blue|yellow|black|white|pink|orange|brown|pale|dark)\b/i],
    ['M', /\b(mood|happy|sad|upset|tired|sleepy|nervous|bored|calm|excited|proud|frustrated)\b/i]
  ];
  function classify(text) {
    for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(text)) return RULES[i][0];
    return 'G';
  }

  function S(tag, a, txt) { var n = document.createElementNS(NS, tag); for (var k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; }
  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function mix(hex, t, to) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, T = to || [255, 255, 255];
    return 'rgb(' + Math.round(r + (T[0] - r) * t) + ',' + Math.round(g + (T[1] - g) * t) + ',' + Math.round(b + (T[2] - b) * t) + ')';
  }
  var INK = [31, 85, 166];

  function counted(list) {
    if ((root.BW_SAMPLE || {}).attentionMapIncludeNew) return list;
    return list.filter(function (s) { return !s.isNew; });
  }

  function records(list) {
    var tags = root.BW_WT_TAGS || {}, out = [];
    list.forEach(function (s) {
      var t = !s.isNew && tags[s.id];
      s.notes.forEach(function (n, i) {
        var tg = (t && t[i]) || classify(n.text);
        out.push({ s: s, id: s.id, date: s.date, text: n.text, type: tg.charAt(0), all: tg, w: WONDER.test(n.text) });
      });
    });
    return out;
  }

  function arrange(cnt, ov, rOf) {
    var live = ORDER.filter(function (k) { return cnt[k] > 0; });
    var hero = live.slice().sort(function (a, b) { return cnt[b] - cnt[a]; })[0], P = {};
    var ring = ['C', 'L', 'X', 'P', 'M', 'S', 'G'].filter(function (k) { return k !== hero && live.indexOf(k) >= 0; });
    live.forEach(function (k) { P[k] = { r: rOf(k) }; });
    P[hero].x = 0; P[hero].y = 0;
    ring.forEach(function (k, i) {
      var a = -Math.PI * .75 + i / Math.max(1, ring.length) * Math.PI * 2;
      P[k].x = Math.cos(a) * (P[hero].r + P[k].r) * 1.1; P[k].y = Math.sin(a) * (P[hero].r + P[k].r) * .9;
    });
    for (var it = 0; it < 700; it++) for (var i = 0; i < live.length; i++) for (var j = i + 1; j < live.length; j++) {
      var ka = live[i], kb = live[j], a = P[ka], b = P[kb], o = ov(ka, kb), target = (a.r + b.r) * (1.06 - .12 * o) + 6;
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (o === 0 && d > target) continue;
      var f = (d - target) * .05, wa = ka === hero ? 0 : (kb === hero ? 1 : .5), wb = kb === hero ? 0 : (ka === hero ? 1 : .5);
      a.x += dx / d * f * wa; a.y += dy / d * f * wa; b.x -= dx / d * f * wb; b.y -= dy / d * f * wb;
    }
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    live.forEach(function (k) { var p = P[k]; x0 = Math.min(x0, p.x - p.r); x1 = Math.max(x1, p.x + p.r); y0 = Math.min(y0, p.y - p.r); y1 = Math.max(y1, p.y + p.r); });
    var s = Math.min(1.5, (W - 150) / (x1 - x0), (H - 160) / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    live.forEach(function (k) { var p = P[k]; p.x = W / 2 + (p.x - cx) * s; p.y = H / 2 + (p.y - cy) * s; p.r *= s; });
    P._s = s; P._live = live;
    return P;
  }

  function inset(poly, g) {
    var P = poly.slice(0, -1), n = P.length, A = 0, i;
    for (i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
    var sg = A > 0 ? 1 : -1, L = [];
    for (i = 0; i < n; i++) {
      var p = P[i], q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
      L.push([p[0] - dy / len * sg * g, p[1] + dx / len * sg * g, dx, dy]);
    }
    var out = [];
    for (i = 0; i < n; i++) {
      var l1 = L[(i - 1 + n) % n], l2 = L[i], den = l1[2] * l2[3] - l1[3] * l2[2];
      if (Math.abs(den) < 1e-6) { out.push([l2[0], l2[1]]); continue; }
      var t = ((l2[0] - l1[0]) * l2[3] - (l2[1] - l1[1]) * l2[2]) / den;
      out.push([l1[0] + l1[2] * t, l1[1] + l1[3] * t]);
    }
    var A2 = 0;
    for (i = 0; i < n; i++) { var c = out[i], d = out[(i + 1) % n]; A2 += c[0] * d[1] - d[0] * c[1]; }
    return (A2 * A <= 0 || Math.abs(A2) < 40) ? null : out;
  }
  function roundPoly(P, r) {
    if (!P) return null;
    var n = P.length, d = '';
    for (var i = 0; i < n; i++) {
      var a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
      var l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      var r1 = Math.min(r, l1 / 2.2) / l1, r2 = Math.min(r, l2 / 2.2) / l2;
      var p1 = [b[0] + (a[0] - b[0]) * r1, b[1] + (a[1] - b[1]) * r1], p2 = [b[0] + (c[0] - b[0]) * r2, b[1] + (c[1] - b[1]) * r2];
      d += (i ? ' L' : 'M') + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' Q' + b[0].toFixed(1) + ',' + b[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d + 'Z';
  }

  var V = null, cur = null, recs = [], sessCount = 0, choice = null, host = null;

  function build(list) {
    host = $('rf-wtb-stage');
    host.replaceChildren();
    recs = records(list); sessCount = list.length;
    var cnt = {}, sets = {};
    ORDER.forEach(function (k) { cnt[k] = 0; sets[k] = {}; });
    recs.forEach(function (r) { cnt[r.type]++; r.all.split('').forEach(function (k) { if (sets[k]) sets[k][r.id] = 1; }); });
    V = { cnt: cnt, tiles: {}, tags: {}, clusters: {} };
    ORDER.forEach(function (k) { V.tiles[k] = []; });
    if (!recs.length) { host.append(el('p', { class: 'rf-none wtb-empty', text: 'No notes in this range yet.' })); return; }

    function ov(a, b) {
      var A = sets[a], B = sets[b], i = 0, na = 0, nb = 0, x;
      for (x in A) { na++; if (B[x]) i++; }
      for (x in B) nb++;
      var m = Math.min(na, nb); return m ? i / m : 0;
    }
    var N = recs.length, d = Math.max(26, Math.min(78, Math.sqrt(.42 * (W - 80) * (H - 120) / N)));
    var P = arrange(cnt, ov, function (k) { return .56 * d * Math.sqrt(cnt[k]) + d * .55; });
    var dd = d * P._s, GOLD = Math.PI * (3 - Math.sqrt(5)), seeds = [];
    P._live.forEach(function (k) {
      var mine = recs.filter(function (r) { return r.type === k; }).sort(function (a, b) { return a.w - b.w; });
      mine.forEach(function (r, i) {
        var rr = dd * .55 * Math.sqrt(i + .5), a = i * GOLD + ORDER.indexOf(k);
        seeds.push({ x: P[k].x + rr * Math.cos(a), y: P[k].y + rr * Math.sin(a), k: k, r: r });
      });
    });
    var R = rnd(77), EX = [-420, -320, 1680, 1240];
    for (var gy = EX[1]; gy < EX[3]; gy += dd * 1.12) for (var gx = EX[0]; gx < EX[2]; gx += dd * 1.12) {
      var x = gx + R() * dd * .8, y = gy + R() * dd * .8, ok = true;
      for (var i = 0; i < seeds.length; i++) { var s0 = seeds[i]; if (s0.k && (s0.x - x) * (s0.x - x) + (s0.y - y) * (s0.y - y) < dd * dd * 1.05) { ok = false; break; } }
      if (ok) seeds.push({ x: x, y: y });
    }
    var vor = root.d3.Delaunay.from(seeds, function (s) { return s.x; }, function (s) { return s.y; }).voronoi([EX[0], EX[1], EX[0] + EX[2], EX[1] + EX[3]]);

    var svg = S('svg', { class: 'wtb-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'group', 'aria-label': 'Your notes as a stained-glass window. Each piece of glass is one line you wrote.' });
    var defs = S('defs');
    defs.innerHTML = '<filter id="wtb-rim" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feMorphology in="SourceAlpha" operator="erode" radius="5" result="er"/><feComposite in="SourceAlpha" in2="er" operator="out" result="edge"/>' +
      '<feGaussianBlur in="edge" stdDeviation="2.4" result="eb"/><feComposite in="SourceGraphic" in2="eb" operator="in" result="ec"/>' +
      '<feComponentTransfer in="ec" result="ecd"><feFuncR type="linear" slope=".72"/><feFuncG type="linear" slope=".72"/><feFuncB type="linear" slope=".8"/><feFuncA type="linear" slope=".55"/></feComponentTransfer>' +
      '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="ecd"/></feMerge></filter>';
    svg.append(defs);
    var cam = S('g', { class: 'wtb-cam' }), gBack = S('g'), gFill = S('g', { filter: 'url(#wtb-rim)' });
    cam.append(gBack, gFill); svg.append(cam);
    var gTags = S('g', { class: 'wtb-tags' }); svg.append(gTags);
    host.append(svg);
    V.cam = cam; V.P = P;

    var gap = Math.max(3.5, dd * .1), corner = Math.max(3, dd * .12);
    function grad(id, a, b, R2) {
      var lg = S('linearGradient', { id: id, x1: '0', y1: R2().toFixed(2), x2: '1', y2: (1 - R2()).toFixed(2) });
      lg.append(S('stop', { offset: '0', 'stop-color': a }), S('stop', { offset: '1', 'stop-color': b }));
      defs.append(lg);
      return 'url(#' + id + ')';
    }
    seeds.forEach(function (s, i) {
      var poly = vor.cellPolygon(i); if (!poly) return;
      var dpath = roundPoly(inset(poly, gap / 2), corner); if (!dpath) return;
      var path = S('path', { d: dpath, class: s.k ? 'wtb-tile' : 'wtb-tile is-bg' });
      if (s.k) {
        var pc = PAL[s.k], R2 = rnd(i * 31 + 7), t = s.r.w ? .5 + R2() * .08 : R2() * .12;
        path._fill = grad('wtb-g' + i, mix(pc[0], t), mix(pc[1], t + .06), R2);
        path._fillF = s.r.w ? grad('wtb-f' + i, mix(pc[0], .3), mix(pc[1], .36), R2)
                            : grad('wtb-f' + i, mix(pc[0], .2, INK), mix(pc[1], .14, INK), R2);
        path.style.fill = path._fill;
        path._rec = s.r;
        V.tiles[s.k].push(path);
        path.addEventListener('click', function (e) { e.stopPropagation(); open(s.k); });
        tip(path, s.r);
        gFill.append(path);
      } else {
        path.style.fill = 'rgba(236,226,206,' + (.16 + rnd(i * 13 + 1)() * .2).toFixed(2) + ')';
        path.addEventListener('click', function (e) { e.stopPropagation(); if (cur) close(); });
        gBack.append(path);
      }
    });

    var cx0 = 0, cy0 = 0, nl = 0;
    P._live.forEach(function (k) {
      var pts = seeds.filter(function (s) { return s.k === k; }), mx = 0, my = 0;
      pts.forEach(function (s) { mx += s.x; my += s.y; }); mx /= pts.length; my /= pts.length;
      var rr = 0; pts.forEach(function (s) { rr = Math.max(rr, Math.hypot(s.x - mx, s.y - my)); });
      V.clusters[k] = { x: mx, y: my, r: rr + dd * .55, n: pts.length };
      cx0 += mx; cy0 += my; nl++;
    });
    cx0 /= nl; cy0 /= nl;
    var hero = P._live.slice().sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
    P._live.forEach(function (k) {
      var c = V.clusters[k], dx = c.x - cx0, dy = c.y - cy0, dl = Math.hypot(dx, dy);
      if (k === hero || dl < 20) {
        var best = -1e9;
        for (var a = 0; a < 12; a++) {
          var ang = a / 12 * Math.PI * 2, vx = Math.cos(ang), vy = Math.sin(ang);
          var px = c.x + vx * (c.r + 40), py = c.y + vy * (c.r + 30), score = 1e9;
          P._live.forEach(function (q) { if (q !== k) score = Math.min(score, Math.hypot(px - V.clusters[q].x, py - V.clusters[q].y) - V.clusters[q].r); });
          if (px < 90 || px > W - 90 || py < 30 || py > H - 50) score -= 400;
          if (score > best) { best = score; dx = vx; dy = vy; }
        }
        dl = 1;
      }
      var ux = dx / dl, uy = dy / dl;
      var g = S('g', { class: 'wtb-tag', tabindex: '0', role: 'button', 'aria-label': NAME[k] + ', ' + cnt[k] + ' lines. Look closer.' });
      var anchor = ux > .35 ? 'start' : ux < -.35 ? 'end' : 'middle';
      var ln = S('line', { stroke: DEEP[k] });
      var t1 = S('text', { class: 'wtb-t1', 'text-anchor': anchor, fill: DEEP[k] }, NAME[k]);
      var t2 = S('text', { class: 'wtb-t2', 'text-anchor': anchor, fill: DEEP[k] }, cnt[k] + (cnt[k] === 1 ? ' line' : ' lines'));
      g.append(ln, t1, t2); gTags.append(g);
      g.addEventListener('click', function (e) { e.stopPropagation(); open(k); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(k); } });
      V.tags[k] = { g: g, ln: ln, t1: t1, t2: t2, k: k, ux: ux, uy: uy, anchor: anchor, w: Math.max(t1.getComputedTextLength(), t2.getComputedTextLength()), h: 40 };
    });
    var dead = ORDER.filter(function (k) { return !cnt[k]; });
    if (dead.length) {
      var note = el('p', { class: 'wtb-dead' });
      note.append('Nothing yet about: ');
      dead.forEach(function (k, i) { note.append(el('span', { text: NAME[k].toLowerCase() }), i < dead.length - 1 ? ', ' : ''); });
      host.append(note);
    }
    var card = el('aside', { class: 'wtb-card', id: 'rf-wtb-card', 'aria-live': 'polite' });
    host.append(card);
    host.append(el('p', { class: 'wtb-hint', id: 'rf-wtb-hint' }));
    host.onclick = function () { if (cur) close(); };
    place();
  }

  function layoutTags(z, tx, ty, only) {
    var T = Object.keys(V.tags).map(function (k) { return V.tags[k]; }).filter(function (t) { return !only || t.k === only; });
    T.forEach(function (t) {
      var c = V.clusters[t.k], R = c.r * z, cx = c.x * z + tx, cy = c.y * z + ty;
      t.ex = cx + t.ux * (R - 4); t.ey = cy + t.uy * (R - 4);
      t.x = cx + t.ux * (R + 26); t.y = cy + t.uy * (R + 18) + (t.uy > .5 ? 14 : 0);
      t.cxo = t.anchor === 'start' ? t.w / 2 : t.anchor === 'end' ? -t.w / 2 : 0;
    });
    for (var it = 0; it < 150; it++) for (var i = 0; i < T.length; i++) for (var j = i + 1; j < T.length; j++) {
      var a = T[i], b = T[j], ox = (a.w + b.w) / 2 + 10 - Math.abs(a.x + a.cxo - b.x - b.cxo), oy = (a.h + b.h) / 2 + 4 - Math.abs(a.y - b.y);
      if (ox > 0 && oy > 0) { var sy = a.y < b.y ? -1 : 1; a.y += sy * oy / 2; b.y -= sy * oy / 2; }
    }
    var maxX = cur ? W - CARD_W - 30 : W - 12;
    T.forEach(function (t) {
      var left = t.anchor === 'end' ? t.w : t.anchor === 'middle' ? t.w / 2 : 0, right = t.w - left;
      t.x = Math.max(12 + left, Math.min(maxX - right, t.x)); t.y = Math.max(26, Math.min(H - 40, t.y));
      [t.t1, t.t2].forEach(function (n) { n.setAttribute('x', t.x.toFixed(1)); });
      t.t1.setAttribute('y', t.y.toFixed(1)); t.t2.setAttribute('y', (t.y + 18).toFixed(1));
      var lx = t.anchor === 'start' ? t.x - 6 : t.anchor === 'end' ? t.x + 6 : t.x;
      var ly = t.anchor === 'middle' ? (t.y < t.ey ? t.y + 24 : t.y - 20) : t.y - 6;
      t.ln.setAttribute('x1', t.ex.toFixed(1)); t.ln.setAttribute('y1', t.ey.toFixed(1));
      t.ln.setAttribute('x2', lx.toFixed(1)); t.ln.setAttribute('y2', ly.toFixed(1));
    });
  }

  function place() {
    if (!V || !V.cam) return;
    host.classList.toggle('is-detail', !!cur);
    $('rf-wtb-hint').textContent = cur ? 'Tap another colour to switch, or the clear glass to see everything.'
      : 'Each piece of glass is one line you wrote. Tap a colour to look closer.';
    ORDER.forEach(function (k) {
      V.tiles[k].forEach(function (t) {
        t.classList.toggle('is-dim', !!cur && k !== cur);
        t.style.fill = cur === k ? t._fillF : t._fill;
      });
      if (V.tags[k]) V.tags[k].g.classList.toggle('is-hidden', !!cur);
    });
    clearTimeout(V.tagTimer);
    if (!cur) {
      V.cam.style.transform = 'translate(0px,0px) scale(1)';
      layoutTags(1, 0, 0);
      card();
      return;
    }
    var c = V.clusters[cur], z = Math.max(1.12, Math.min(1.7, 150 / c.r)), tx = (W - CARD_W - 20) / 2 - c.x * z, ty = H / 2 - c.y * z;
    V.cam.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + z.toFixed(3) + ')';
    V.tagTimer = setTimeout(function () {
      if (!cur) return;
      layoutTags(z, tx, ty, cur);
      V.tags[cur].g.classList.remove('is-hidden');
    }, BW.reducedMotion() ? 0 : 900);
    card(cur);
  }

  function card(k) {
    var c = $('rf-wtb-card');
    if (!c) return;
    c.replaceChildren();
    if (!k) return;
    var mine = recs.filter(function (r) { return r.type === k; }).slice().reverse();
    var Wd = mine.filter(function (r) { return r.w; }), Ob = mine.filter(function (r) { return !r.w; });
    var all = el('button', { type: 'button', class: 'wtb-all', text: 'All' });
    all.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    var h = el('h3', { class: 'wtb-card-h', text: NAME[k] }); h.style.color = DEEP[k];
    c.append(all, h, el('p', { class: 'wtb-card-sub', text: 'Deeper glass in the middle: what you noticed. Lighter glass around it: what you wondered about.' }));
    [['I noticed', Ob, mix(PAL[k][0], .2, INK)], ['I wondered', Wd, mix(PAL[k][0], .3)]].forEach(function (g) {
      var head = el('p', { class: 'wtb-gh' });
      var sw = el('span', { class: 'wtb-sw' }); sw.style.background = g[2];
      head.append(sw, g[0], el('span', { class: 'wtb-n num', text: String(g[1].length) }));
      c.append(head);
      if (!g[1].length) { c.append(el('p', { class: 'wtb-none', text: 'Nothing here in this range yet.' })); return; }
      g[1].slice(0, 3).forEach(function (r) {
        var b = el('button', { type: 'button', class: 'wtb-li' });
        b.append(el('span', { class: 'wtb-when num', text: BW.formatNo(r.id) }), el('span', { class: 'wtb-txt', text: r.text }));
        var tile = V.tiles[k].filter(function (t) { return t._rec === r; })[0];
        b.addEventListener('pointerenter', function () { if (tile) tile.classList.add('is-hot'); });
        b.addEventListener('pointerleave', function () { if (tile) tile.classList.remove('is-hot'); });
        b.addEventListener('click', function (e) { e.stopPropagation(); BW.openDetail(r.id, b, 'Back to Reflection'); });
        c.append(b);
      });
    });
  }

  var tipEl = null;
  function tip(node, r) {
    node.addEventListener('pointerenter', function (e) {
      if (cur !== r.type) return;
      if (!tipEl) { tipEl = el('div', { class: 'wtb-tip' }); document.body.append(tipEl); }
      tipEl.replaceChildren(el('b', { text: BW.formatNo(r.id) + ' · ' + BW.formatDay(r.date) + ' · ' + (r.w ? 'wondered' : 'noticed') }), el('br'), document.createTextNode(r.text));
      tipEl.classList.add('is-on'); move(e);
    });
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerleave', function () { if (tipEl) tipEl.classList.remove('is-on'); });
    function move(e) { if (!tipEl) return; tipEl.style.left = Math.min(innerWidth - 340, e.clientX + 14) + 'px'; tipEl.style.top = (e.clientY + 16) + 'px'; }
  }

  function lastEver(k, list) {
    var last = null;
    records(list).forEach(function (r) { if (r.type === k) last = r; });
    return last;
  }
  function reason(k) {
    var c = V.cnt, all = counted(BW.allSessions()), le = lastEver(k, all);
    if (k === 'G') return 'most notes are about this';
    if (k === 'M') return 'something you can see, not guess';
    if (!c[k] && le) return 'last noted in ' + BW.formatNo(le.id);
    if (!c[k]) return 'nothing noted yet';
    return c[k] + ' of ' + recs.length + ' lines';
  }
  function renderFocus() {
    var hostC = $('rf-wtb-choices'), opts;
    if (cur) {
      var lib = FOCUS[cur], o0 = (sessCount * 3) % lib.length;
      opts = [0, 1, 2].map(function (i) { return { t: lib[(o0 + i) % lib.length], why: i === 0 ? reason(cur) : '' }; });
      $('rf-wtb-ctx').textContent = 'Ideas for ' + NAME[cur].toLowerCase();
    } else {
      var c = V ? V.cnt : {}, all = counted(BW.allSessions());
      var ks = 'CLPXS'.split('').sort(function (a, b) {
        if ((c[a] || 0) !== (c[b] || 0)) return (c[a] || 0) - (c[b] || 0);
        var la = lastEver(a, all), lb = lastEver(b, all); return (la ? la.id : 0) - (lb ? lb.id : 0);
      }).slice(0, 3);
      opts = ks.map(function (k, i) { return { t: FOCUS[k][(sessCount + i) % FOCUS[k].length], why: V ? reason(k) : '' }; });
      $('rf-wtb-ctx').textContent = 'Picked from the parts you noted least';
    }
    opts.push({ t: null, why: '' });
    hostC.replaceChildren();
    opts.forEach(function (o, i) {
      var val = o.t || '__none__';
      var b = el('button', { type: 'button', class: 'choice', role: 'radio', 'aria-checked': String(choice === val) });
      b.append(el('span', { class: 'choice-box', 'aria-hidden': 'true' }),
        el('span', { text: o.t ? o.t.charAt(0).toUpperCase() + o.t.slice(1) + '.' : 'Maybe next time.' }));
      if (o.why) b.append(el('span', { class: 'wtb-why', text: o.why }));
      b.tabIndex = (choice == null ? i === 0 : choice === val) ? 0 : -1;
      b.addEventListener('click', function () { choice = val; $('rf-wtb-msg').hidden = true; renderFocus(); });
      hostC.append(b);
    });
    $('rf-wtb-save').disabled = choice == null;
  }

  function open(k) { if (cur === k) return; cur = k; choice = null; place(); renderFocus(); }
  function close() { if (!cur) return; cur = null; choice = null; place(); renderFocus(); }

  BW.wtBeta = {
    render: function (list) { cur = null; choice = null; $('rf-wtb-msg').hidden = true; build(counted(list)); renderFocus(); },
    reset: function () { cur = null; choice = null; },
    isOpen: function () { return !!cur; },
    close: close
  };

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('rf-wtb-save')) return;
    $('rf-wtb-save').addEventListener('click', function () {
      if (choice == null) return;
      var btn = $('rf-wtb-save'), msg = $('rf-wtb-msg');
      BW.savedFocus = choice === '__none__' ? null : choice;
      btn.classList.add('is-saving'); msg.hidden = true;
      setTimeout(function () {
        btn.classList.remove('is-saving');
        msg.textContent = choice === '__none__' ? 'Saved. No focus for next time.' : 'Saved. You’ll see it in your next notes.';
        msg.hidden = false;
      }, BW.CFG.SAVE_MS);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && cur && BW.current() === 'reflection' && $('detail').hidden) close();
    });
  });
})(window);
