(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var COLS = 4, MIN_SLOTS = 12, DECO = 7;
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DETAIL = { colLeft: 838, gap: 60, bottom: 958, landW: 680, portH: 610, square: 540,
                 cardTop: 60, cardH: 800, dateGap: 26, datePad: 34 };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  BW.drawingRatio = BW.drawingRatio || {};
  BW.drawingSrc = BW.drawingSrc || {};
  BW.entries = BW.entries || {};

  function drawDir() { var c = root.BW_SAMPLE || {}; return (c.drawingFolder || 'assets/samples/drawings') + '/'; }
  function noteDir() { var c = root.BW_SAMPLE || {}; return (c.notesFolder || 'assets/samples/notes') + '/'; }
  function exts(sample) { return sample.drawingExts || ['jpg', 'png', 'jpeg']; }
  function guessFile(sample, id) { return BW.drawingSrc[id] || pad2(id) + '.' + exts(sample)[0]; }
  function paperOf(id, fallback) {
    var r = BW.drawingRatio[id];
    if (!r) return fallback || [297, 210];
    return r >= 1 ? [210 * r, 210] : [210, 210 / r];
  }

  function parseEntry(text) {
    var e = { notes: [], afterwards: [] }, section = null;
    text.split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line || line.charAt(0) === '#') return;
      var m;
      if (line.charAt(0) === '-' && section) {
        var item = line.replace(/^-\s*/, ''), focus = null;
        var f = item.split(/\s*\|\s*focus:\s*/i);
        if (f.length > 1) { item = f[0]; focus = f[1]; }
        if (!item) return;
        if (section === 'notes') e.notes.push({ text: item, focus: focus });
        else e.afterwards.push(item);
        return;
      }
      if ((m = line.match(/^(notes|afterwards)\s*:\s*$/i))) { section = m[1].toLowerCase(); return; }
      section = null;
      if ((m = line.match(/^date\s*:\s*(\d{4}-\d{1,2}-\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/i))) {
        var d = m[1].split('-');
        e.date = new Date(+d[0], +d[1] - 1, +d[2], m[2] ? +m[2] : 10, m[3] ? +m[3] : 0);
      } else if ((m = line.match(/^sketch\s*:\s*(\d+)/i))) {
        e.sketch = +m[1];
      } else if ((m = line.match(/^(parent|child)\s*:\s*(.*)$/i))) {
        var who = m[1].toLowerCase(), sc = {};
        var dr = m[2].match(/drawing\s*(\d)/i), ch = m[2].match(/chat\s*(\d)/i);
        if (dr) sc.drawing = +dr[1];
        if (ch) sc.chat = +ch[1];
        e.scores = e.scores || { parent: {}, child: {} };
        e.scores[who] = sc;
      }
    });
    return e;
  }
  BW.entry = function (text) {
    var src = (document.currentScript && document.currentScript.src) || '';
    var m = src.match(/(\d+)\.js(?:\?.*)?$/);
    if (!m) return;
    BW.entries[+m[1]] = parseEntry(String(text));
    scheduleRelayout();
  };

  BW.allSessions = function () {
    var sample = root.BW_SAMPLE || { sessions: [] };
    var demo = sample.sessions || [];
    var demoById = {};
    demo.forEach(function (t) { demoById[t.id] = t; });
    var n = sample.drawingCount || demo.length;
    var last = new Date(sample.lastDate || '2026-11-08T14:00');
    var sc = (sample.scenarios || {})[BW.debug.scenario] || null;
    var scan = root.BW_SAMPLE_COLOURS || {};
    var list = [];
    for (var id = 1; id <= n; id++) {
      var real = BW.entries[id];
      var t = real || (sample.useDemoText ? demoById[id] : null) || {};
      var date = t.date ? new Date(t.date) : (function () {
        var d = new Date(last.getTime() - (n - id) * 7 * 864e5);
        d.setHours(10 + ((id * 3) % 8), (id * 23) % 60);
        return d;
      })();
      var scores = (t.scores && (t.scores.parent.drawing || t.scores.child.drawing)) ? t.scores
        : (demo.length ? demo[(id - 1) % demo.length].scores : { parent: {}, child: {} });
      if (sc && sc.drawing) {
        var k = (id - 1) % sc.drawing.length;
        scores = { parent: { drawing: sc.drawing[k][0], chat: sc.chat[k][0] }, child: { drawing: sc.drawing[k][1], chat: sc.chat[k][1] } };
      }
      list.push({ id: id, date: date, drawing: guessFile(sample, id), notes: t.notes || [], paper: paperOf(id, t.paper),
                  afterwards: t.afterwards || [], scores: scores, colours: t.colours || (scan[id] && scan[id].colours) || null, coverage: t.coverage != null ? t.coverage : (scan[id] && scan[id].coverage), sketch: t.sketch || null,
                  isNew: false, hasText: !!real });
    }
    if (sc && sc.keep) list = list.slice(0, sc.keep);
    var tl = BW.lastSession;
    if (tl) {
      list.push({
        id: list.reduce(function (m, s) { return Math.max(m, s.id); }, 0) + 1,
        date: tl.finishedAt || new Date(), drawing: null, paper: tl.paper ? [tl.paper.width, tl.paper.height] : [297, 210],
        notes: tl.notes.map(function (x) { return { text: x.text, focus: x.focus ? tl.focus : null }; }),
        afterwards: tl.finalNotes, scores: tl.scores, isNew: true
      });
    }
    return list;
  };

  var relayoutTimer = 0;
  function scheduleRelayout() {
    clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(function () {
      if (wallAnim) { relayoutPending = true; return; }
      if (BW.current && BW.current() === 'history' && !detailOpen) renderGallery(false);
    }, 150);
  }

  BW.loadSamples = function () {
    var sample = root.BW_SAMPLE;
    if (!sample || !sample.drawingsReady) return;
    var n = sample.drawingCount || 0;
    for (var id = 1; id <= n; id++) (function (id) {
      var known = sample.drawingFiles && sample.drawingFiles[pad2(id)];
      var list = known ? [known.split('.').pop()].concat(exts(sample)) : exts(sample);
      var k = 0;
      function tryNext() {
        if (k >= list.length) return;
        var name = pad2(id) + '.' + list[k++], img = new Image();
        img.onload = function () {
          BW.drawingSrc[id] = name;
          if (img.naturalHeight) BW.drawingRatio[id] = img.naturalWidth / img.naturalHeight;
          scheduleRelayout();
        };
        img.onerror = tryNext;
        img.src = drawDir() + name;
      }
      tryNext();
      var js = document.createElement('script');
      js.src = noteDir() + pad2(id) + '.js';
      js.onerror = function () { js.remove(); };
      document.head.appendChild(js);
    })(id);
  };
  document.addEventListener('DOMContentLoaded', function () { BW.loadSamples(); });

  BW.formatNo = function (id) { return 'No. ' + pad2(id); };
  BW.formatDay = function (d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; };

  var STOP = ('the a an and or but if then than so as of to in on at by for with from into onto over under about before after ' +
    'during while when where who whom what which why how this that these those there here it its is are was were be been being ' +
    'am do does did done have has had having not no nor very just also too only again more most some any all both each every ' +
    'other another such same own my me mine our ours we us you your yours he him his she her hers they them their theirs ' +
    'will would can could should shall may might must said says say got get gets like really quite still even ever never ' +
    'always almost away back down out up off one two first last next time today week whole long little lot much many kept ' +
    'went came come goes going made make makes took take takes put asked told looked used started stopped added chose ' +
    'picked showed turned wanted because through until once').split(' ');
  var STOP_SET = {};
  STOP.forEach(function (w) { STOP_SET[w] = true; });

  BW.wordCounts = function (texts) {
    var words = texts.join(' ').toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z\s-]/g, ' ').split(/[\s-]+/)
      .filter(function (w) { return w.length > 3 && !STOP_SET[w]; });
    var seen = {};
    words.forEach(function (w) { seen[w] = true; });
    var counts = {}, order = [];
    words.forEach(function (w) {
      if (/s$/.test(w) && !/ss$/.test(w) && seen[w.slice(0, -1)]) w = w.slice(0, -1);
      if (!counts[w]) { counts[w] = 0; order.push(w); }
      counts[w]++;
    });
    return order.map(function (w, i) { return { word: w, count: counts[w], i: i }; })
      .sort(function (a, b) { return b.count - a.count || a.i - b.i; });
  };

  function sessionTexts(s) {
    return s.notes.map(function (n) { return n.text; }).concat(s.afterwards);
  }

  function drawingNode(s, cls) {
    var box = el('div', { class: cls + ' drawing' });
    if (s.drawing && root.BW_SAMPLE && root.BW_SAMPLE.drawingsReady) {
      if (BW.drawingSrc[s.id] || s.isNew) {
        box.append(el('img', { src: drawDir() + s.drawing, alt: 'Drawing from ' + BW.formatDay(s.date) }));
      } else {
        box.classList.add('is-placeholder');
      }
    } else {
      box.classList.add('is-placeholder');
    }
    return box;
  }

  function seeded(id) {
    var a = (id * 2654435761) >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  var SLIP_COLOURS = {
    1: ['lilac', 'pink', 'lemon'], 2: ['lilac', 'peach', 'sky'], 3: ['lilac', 'sky', 'lemon'], 4: ['sky', 'mint', 'peach'],
    5: ['sky', 'lemon', 'pink'],   6: ['mint', 'lime', 'lemon'], 7: ['sky', 'lemon', 'peach']
  };
  BW.slip = function (id, text, size) {
    var r = seeded(id), kind = Math.floor(r() * 3);
    var opts = SLIP_COLOURS[((id - 1) % DECO) + 1], pick = opts[Math.floor(r() * opts.length)];
    var pts = [], i, n = 7;
    function j(v) { return (v * (r() - 0.5)).toFixed(1); }
    for (i = 0; i <= n; i++) pts.push((i / n * 100).toFixed(1) + '% ' + (r() * 7).toFixed(1) + '%');
    if (kind === 0 || kind === 1) for (i = 1; i < 5; i++) pts.push((100 - r() * 5).toFixed(1) + '% ' + (i * 20) + '%');
    else pts.push('100% 35%', '93% 50%', '100% 65%');
    for (i = n; i >= 0; i--) pts.push((i / n * 100).toFixed(1) + '% ' + (100 - r() * 7).toFixed(1) + '%');
    if (kind === 0) for (i = 4; i > 0; i--) pts.push((r() * 5).toFixed(1) + '% ' + (i * 20) + '%');
    else if (kind === 2) pts.push('0% 65%', '7% 50%', '0% 35%');
    var outer = el('span', { class: 'slip slip--' + (size || 's') + (kind === 1 ? ' has-tape' : '') });
    outer.style.setProperty('--rot', ((r() - 0.5) * 16).toFixed(1) + 'deg');
    outer.style.setProperty('--slip-bg', 'var(--pastel-' + pick + ')');
    outer.style.setProperty('--dx', Math.round(r() * 34) + 'px');
    outer.style.setProperty('--dy', Math.round(r() * 8) + 'px');
    outer.style.setProperty('--tape-rot', ((r() - 0.5) * 30).toFixed(0) + 'deg');
    var paper = el('span', { class: 'slip-paper num', text: text });
    paper.style.clipPath = 'polygon(' + pts.join(',') + ')';
    outer.append(paper);
    return outer;
  };

  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function layoutOnce(items, seed, opt){
    opt=Object.assign({lanes:3, vary:0.6, maxStretch:0.35},opt||{});
    const rnd=mulberry32(seed), N=opt.lanes, end=new Array(N).fill(0), out=[];let lastBig=-9;
    const laneCards=Array.from({length:N},()=>[]);
    const align=(l,X)=>{let d=X-end[l]; if(d<=1e-9)return true;
      const L=laneCards[l];
      for(let k=L.length-1;k>=0&&d>1e-9;k--){const c=L[k];if(c.span!==1)break;
        const room=c.base*(c.empty?1.0:0.18)-(c.w-c.base);const add=Math.max(0,Math.min(room,d));
        c.w+=add;d-=add;
        for(let m=k+1;m<L.length;m++)L[m].x+=add;}
      end[l]=X;return d<=1e-9};
    const bestPair=()=>{let b=0,bv=Infinity;for(let a=0;a<N-1;a++){const v=Math.max(end[a],end[a+1])+Math.abs(end[a]-end[a+1])*.5;if(v<bv){bv=v;b=a}}return b};
    const nReal=items.filter(t=>!t.empty).length;
    items.forEach(({no,ratio,empty},i)=>{
      const newest=i===nReal-1, jit=0.92+rnd()*0.16;
      let span=1;
      if(N>=2){
        if(newest)span=2;
        else if(!empty&&i>2&&i<nReal-6&&i-lastBig>4&&rnd()<opt.vary*0.16){const a=bestPair();if(Math.abs(end[a]-end[a+1])<=opt.maxStretch)span=2}
      }
      if(span===2)lastBig=i;
      let lane,x;
      if(span===2){
        lane=bestPair();x=Math.max(end[lane],end[lane+1]);
        align(lane,x);align(lane+1,x);
      }else{
        lane=0;for(let l=1;l<N;l++)if(end[l]<end[lane]-1e-9)lane=l;
        x=end[lane];
      }
      const w=span*ratio*jit;
      const c={no,ratio,empty:!!empty,lane,span,x,w,newest,
        base:span*ratio*jit, rot:rnd()*2-1, jx:rnd()*2-1, jy:rnd()*2-1, tape:Math.floor(rnd()*4), tr:(rnd()*2-1)*6, nr:(rnd()*2-1)*5, s:1-rnd()*0.06*opt.vary};
      out.push(c);
      for(let l=lane;l<lane+span;l++){end[l]=x+w;laneCards[l].push(c)}
    });
    const W=Math.max(...end);
    for(let l=0;l<N;l++)align(l,W);
    let holes=0;const per=Array.from({length:N},()=>[]);
    out.forEach(c=>{for(let l=c.lane;l<c.lane+c.span;l++)per[l].push(c)});
    per.forEach(Lc=>{Lc.sort((a,b)=>a.x-b.x);let e=0;Lc.forEach(c=>{if(c.x>e)holes+=c.x-e;e=Math.max(e,c.x+c.w)});holes+=W-e});
    return {cards:out,width:W,holes};
  }
  function layoutWallLanes(items, seed, opt){
    const r0=mulberry32(seed^0x9E3779B9);
    const vary=0.35+r0()*0.55, tilt=0.8+r0()*2.2;
    const nEmpty=(opt&&opt.empties)||6;
    const list=items.map(([no,ratio])=>({no,ratio}))
      .concat(Array.from({length:nEmpty},(_,k)=>({no:"e"+(k+1),ratio:r0()<0.6?0.707:1.414,empty:true})));
    const o=Object.assign({lanes:3},opt,{vary});
    let best=null;
    for(let k=0;k<40;k++){
      const r=layoutOnce(list,(seed*40503+k*7919)>>>0,o);
      if(!best||r.holes<best.holes)best=r;
      if(best.holes<0.01)break;
    }
    best.vary=vary;best.tilt=tilt;
    return best;
  }

  var WALL = { rows: 3, rowH: 200, gapY: 38, minRatio: 0.72, maxRatio: 1.8, empties: 6 };
  BW.galleryCard = function (s, opt) {
    opt = opt || {};
    var node = el('button', { type: 'button', class: 'g-card g-card--loose', 'data-id': String(s.id), 'aria-label': BW.formatNo(s.id) + ', ' + BW.formatDay(s.date) });
    node.style.setProperty('--frame', 'var(--deco-' + (((s.id - 1) % DECO) + 1) + ')');
    node.append(drawingNode(s, 'g-drawing'));
    if (opt.slip !== false) node.append(BW.slip(s.id, BW.formatNo(s.id)));
    node.addEventListener('click', function () { BW.openDetail(s.id, node, opt.backLabel); });
    return node;
  };
  BW.galleryRatio = function (s) { return Math.min(WALL.maxRatio, Math.max(WALL.minRatio, s.paper[0] / s.paper[1])); };

  var wallSeed = null, wallAnim = null, relayoutPending = false;
  BW.wallSeed = function () { return wallSeed; };

  function renderGallery(enter) {
    var grid = $('gallery-grid');
    if (wallAnim) wallAnim.finish();
    if (enter || wallSeed == null) wallSeed = Math.floor(Math.random() * 1e6);
    grid.replaceChildren();
    var wall = el('div', { class: 'g-wall' });
    grid.append(wall);
    var list = BW.allSessions();
    var items = list.map(function (s) {
      return [s.id, Math.min(WALL.maxRatio, Math.max(WALL.minRatio, s.paper[0] / s.paper[1]))];
    });
    var L = layoutWallLanes(items, wallSeed, { lanes: WALL.rows, empties: WALL.empties });
    var U = WALL.rowH + WALL.gapY, nodes = [], lastCard = null, newCard = null;

    L.cards.forEach(function (c, k) {
      var node;
      if (c.empty) {
        node = el('div', { class: 'g-card is-empty', 'aria-hidden': 'true' });
      } else {
        var s = list[k];
        node = el('button', { type: 'button', class: 'g-card', 'data-id': String(s.id),
          'aria-label': BW.formatNo(s.id) + ', ' + BW.formatDay(s.date) + (s.isNew ? ', new' : '') });
        node.style.setProperty('--frame', 'var(--deco-' + (((s.id - 1) % DECO) + 1) + ')');
        node.append(drawingNode(s, 'g-drawing'));
        node.append(BW.slip(s.id, BW.formatNo(s.id)));
        if (s.isNew) { node.append(BW.highlight(el('span', { class: 'g-new', text: 'New' }))); newCard = node; }
        (function (id, n) { n.addEventListener('click', function () { BW.openDetail(id, n); }); })(s.id, node);
        if (c.newest) { node.classList.add('is-last'); lastCard = node; }
      }
      var h = c.span * U - WALL.gapY;
      var ratio = c.empty ? c.ratio : items[k][1];
      var w = Math.min(c.w * U - WALL.gapY * 0.6, h * ratio * (c.base / (c.span * c.ratio)));
      if (c.empty) w = Math.max(w, c.w * U - WALL.gapY);
      node.style.left = Math.round(c.x * U + (c.w * U - w) / 2) + 'px';
      node.style.top = Math.round(c.lane * U) + 'px';
      node.style.width = Math.round(w) + 'px';
      node.style.height = Math.round(h) + 'px';
      node.style.setProperty('--rot', (c.rot * L.tilt).toFixed(2) + 'deg');
      node.style.setProperty('--jy', (c.jy * 4).toFixed(1) + 'px');
      node._x = c.x * U;
      wall.append(node);
      nodes.push(node);
      BW.handFrame(node, c.empty ? k + 3 : list[k].id);
    });
    wall.style.width = Math.round(L.width * U - WALL.gapY * 0.6) + 'px';
    wall.style.height = WALL.rows * U - WALL.gapY + 'px';

    var endLeft = Math.max(0, grid.scrollWidth - grid.clientWidth);
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enter || reduce) { grid.scrollLeft = endLeft; return; }

    wall.classList.add('is-entering');
    grid.scrollLeft = 0;
    var order = nodes.filter(function (n) { return !n.classList.contains('is-empty') && n !== lastCard; })
      .sort(function (a, b) { return a._x - b._x; });
    var empties = nodes.filter(function (n) { return n.classList.contains('is-empty'); });
    var T = 0, t0 = 0, i = 0, raf = 0, timers = [];
    function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    wallAnim = {
      finish: function () {
        cancelAnimationFrame(raf); timers.forEach(clearTimeout);
        nodes.forEach(function (n) { n.classList.add('in'); });
        wall.classList.remove('is-entering');
        grid.scrollLeft = Math.max(0, grid.scrollWidth - grid.clientWidth);
        wallAnim = null;
        if (relayoutPending) { relayoutPending = false; scheduleRelayout(); }
      }
    };
    function frame(t) {
      if (!grid.clientWidth) { raf = requestAnimationFrame(frame); return; }
      endLeft = Math.max(0, grid.scrollWidth - grid.clientWidth);
      if (!t0) { t0 = t; T = Math.min(2800, Math.max(1600, endLeft * 0.4)); }
      var p = Math.min(1, (t - t0) / T), left = endLeft * ease(p);
      grid.scrollLeft = left;
      var edge = left + grid.clientWidth * 0.96;
      while (i < order.length && order[i]._x < edge) order[i++].classList.add('in');
      if (p < 1) { raf = requestAnimationFrame(frame); return; }
      while (i < order.length) order[i++].classList.add('in');
      timers.push(setTimeout(function () { if (lastCard) lastCard.classList.add('in'); }, 150));
      empties.forEach(function (n, j) { timers.push(setTimeout(function () { n.classList.add('in'); }, 800 + j * 90)); });
      timers.push(setTimeout(function () { if (wallAnim) wallAnim.finish(); }, 800 + empties.length * 90 + 600));
    }
    raf = requestAnimationFrame(frame);
    ['pointerdown', 'wheel', 'keydown'].forEach(function (ev) {
      grid.addEventListener(ev, function stop() { grid.removeEventListener(ev, stop); if (wallAnim) wallAnim.finish(); }, { once: true, passive: true });
    });
    if (newCard) newCard.classList.add('is-today');
  }

  var FEEL = ['laughed', 'laughing', 'laugh', 'smiled', 'smiling', 'smile', 'giggled', 'hummed', 'humming', 'proud', 'excited',
    'enjoyed', 'fun', 'happy', 'happier', 'calm', 'relaxed', 'upset', 'angry', 'cried', 'crying', 'frustrated', 'tired', 'sad',
    'scared', 'worried', 'nervous', 'bored', 'hesitated', 'did not want', "didn't want", 'refused', 'stared', 'quietly', 'shy'];
  var FEEL_RE = new RegExp('\\b(' + FEEL.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b', 'gi');
  function feelText(text) {
    var span = el('span', { class: 'd-text' }), last = 0, m;
    FEEL_RE.lastIndex = 0;
    while ((m = FEEL_RE.exec(text))) {
      span.append(text.slice(last, m.index), el('mark', { class: 'd-feel', text: m[0] }));
      last = m.index + m[0].length;
    }
    span.append(text.slice(last));
    return span;
  }

  var detailOpen = false, returnFocus = null;

  function feltRow(label, scores) {
    var row = el('p', { class: 'felt-row' });
    row.append(el('span', { class: 'felt-who', text: label }));
    [['drawing', 'Drawing', ','], ['chat', 'Chat', '']].forEach(function (k) {
      var v = scores[k[0]];
      row.insertAdjacentHTML('beforeend', BW.faceSvg(v || 0));
      row.append(el('span', { class: 'sr-only', text: v ? v + ' out of 5' : 'no answer' }));
      row.append(el('span', { class: 'felt-when', html: 'during <strong>' + k[1] + '</strong>' + k[2] }));
    });
    return row;
  }

  BW.openDetail = function (id, opener, backLabel) {
    var s = BW.allSessions().filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    returnFocus = opener || document.activeElement;

    var date = $('detail-date');
    date.replaceChildren(
      el('span', { class: 'd-line' }, [el('span', { class: 'd-num num', text: String(s.date.getDate()) }), ' ' + MONTHS[s.date.getMonth()]]),
      el('span', { class: 'd-line d-line--time' }, [DAYS[s.date.getDay()] + ' · ',
        el('span', { class: 'd-num num', text: (s.date.getHours() % 12 || 12) + ':' + pad2(s.date.getMinutes()) }),
        el('span', { class: 'd-ampm', text: s.date.getHours() < 12 ? ' am' : ' pm' })])
    );
    var box = $('detail-drawing'), ratio = s.paper[0] / s.paper[1], bw, bh;
    if (ratio > 1.05) { bw = DETAIL.landW; bh = Math.round(bw / ratio); }
    else if (ratio < 0.95) { bh = DETAIL.portH; bw = Math.round(bh * ratio); }
    else { bw = bh = DETAIL.square; }
    var right = DETAIL.colLeft - DETAIL.gap, topY = DETAIL.bottom - bh;
    box.style.width = bw + 'px'; box.style.height = bh + 'px';
    box.style.left = (right - bw) + 'px'; box.style.top = topY + 'px';
    date.style.top = 'auto';
    date.style.bottom = (DETAIL.cardH - (topY - DETAIL.dateGap - DETAIL.cardTop)) + 'px';
    box._frameCanvas = null;
    box.replaceChildren(drawingNode(s, 'd-drawing-inner'));
    var oldSlip = document.querySelector('.detail-card > .slip'); if (oldSlip) oldSlip.remove();
    var dslip = BW.slip(s.id, BW.formatNo(s.id), 'l');
    dslip.style.setProperty('--frame', 'var(--deco-' + (((s.id - 1) % DECO) + 1) + ')');
    document.querySelector('.detail-card').append(dslip);
    $('detail-drawing').style.setProperty('--frame', 'var(--deco-' + (((s.id - 1) % DECO) + 1) + ')');
    BW.handFrame($('detail-drawing'), s.id);

    var col = $('detail-col');
    col.replaceChildren();
    col.scrollTop = 0;

    col.append(el('h2', { text: 'Notes During Activity:' }));
    var list = el('ol', { class: 'd-notes' });
    s.notes.forEach(function (note, i) {
      var li = el('li');
      if (note.focus) li.append(el('span', { class: 'd-focus', text: 'Focus: ' + note.focus }));
      li.append(el('span', { class: 'd-n num', text: (i + 1) + '.' }), feelText(note.text));
      list.append(li);
    });
    col.append(list);

    if (s.afterwards.length) {
      col.append(el('h2', { text: 'Afterwards Notes:' }));
      var after = el('ol', { class: 'd-notes' });
      s.afterwards.forEach(function (t, i) {
        after.append(el('li', {}, [el('span', { class: 'd-n num', text: (i + 1) + '.' }), feelText(t)]));
      });
      col.append(after);
    }

    col.append(el('h2', { text: 'How it felt:' }));
    col.append(feltRow('Estimated', s.scores.parent));
    col.append(feltRow('Actually', s.scores.child));

    $('detail-back').lastChild.textContent = backLabel || 'Back to Gallery';

    var detail = $('detail');
    detail.hidden = false;
    if (date.offsetTop < DETAIL.datePad) { date.style.bottom = 'auto'; date.style.top = DETAIL.datePad + 'px'; }
    detailOpen = true;
    detail.classList.remove('is-in');
    void detail.offsetWidth;
    detail.classList.add('is-in');
    BW.redrawFrames(detail);
    $('detail-back').focus();
  };

  BW.closeDetail = function () {
    if (!detailOpen) return;
    detailOpen = false;
    $('detail').hidden = true;
    if (returnFocus && returnFocus.focus && document.contains(returnFocus)) returnFocus.focus();
  };

  BW.views.history = {
    enter: function (params) { $('detail').hidden = true; detailOpen = false; renderGallery(!(params && params.noAnim)); },
    leave: function () { BW.closeDetail(); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    $('detail-back').addEventListener('click', BW.closeDetail);
    $('detail').addEventListener('click', function (e) {
      if (!e.target.closest('.detail-card, .detail-drawing, .detail-actions')) BW.closeDetail();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') BW.closeDetail(); });
    (function () {
      var grid = $('gallery-grid'), startX = 0, startLeft = 0, id = null, moved = false, suppress = 0;
      grid.addEventListener('click', function (ev) { if (Date.now() < suppress) { ev.stopPropagation(); ev.preventDefault(); } }, true);
      grid.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        id = e.pointerId; startX = e.clientX; startLeft = grid.scrollLeft; moved = false;
      });
      grid.addEventListener('pointermove', function (e) {
        if (id !== e.pointerId) return;
        var zoom = grid.getBoundingClientRect().width / grid.offsetWidth || 1;
        var dx = (e.clientX - startX) / zoom;
        if (!moved && Math.abs(dx) > 6) { moved = true; grid.classList.add('is-dragging'); grid.setPointerCapture(id); }
        if (moved) grid.scrollLeft = startLeft - dx;
      });
      function end(e) {
        if (id !== e.pointerId) return;
        id = null;
        if (moved) {
          grid.classList.remove('is-dragging');
          suppress = Date.now() + 80;
          moved = false;
        }
      }
      grid.addEventListener('pointerup', end);
      grid.addEventListener('pointercancel', end);
      grid.addEventListener('dragstart', function (e) { e.preventDefault(); });
    })();

    $('gallery-grid').addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      this.scrollLeft += e.deltaY;
    }, { passive: false });
  });
})(window);

(function () { window.BW.views.history.refresh = function () { window.BW.closeDetail(); window.BW.views.history.enter({ noAnim: true }); }; })();
