(function (root) {
  'use strict';
  var BW = root.BW, $ = BW.$, el = BW.el;
  var DIR = 'assets/onboard/';
  var META = {"ob-home": {"ratio": 1.383, "boxes": {"start": [9.23, 55.11, 65.49, 10.85]}}, "ob-sketch": {"ratio": 1.4062, "boxes": {"settings": [2.36, 27.54, 22.22, 41.25], "decide": [2.36, 62.93, 19.44, 5.86], "generate": [2.36, 90.82, 19.44, 5.86], "print": [77.92, 18.36, 19.44, 5.86]}}, "ob-notes": {"ratio": 1.2305, "boxes": {"add": [18.25, 53.32, 60.63, 8.59]}}, "ob-history": {"ratio": 1.4062, "boxes": {}}, "ob-gallery-start": {"ratio": 1.4062, "boxes": {"card6": [18.84, 22.06, 21.14, 19.74]}}, "ob-detail": {"ratio": 1.4062, "boxes": {}}, "ob-dashboard": {"ratio": 1.4062, "boxes": {"range": [2.43, 72.48, 25.0, 9.06], "chat": [81.17, 13.28, 15.91, 4.69]}}, "ob-words": {"ratio": 0.9167, "boxes": {"choice": [1.59, 73.02, 43.42, 4.17], "word": [16.08, 22.4, 18.87, 6.06]}}, "ob-words-pop": {"ratio": 0.8801, "boxes": {"word": [30.79, 5.39, 36.61, 11.29]}}};

  var PAGES = [
    { h: 'What BeyondWords is',
      text: ['BeyondWords is something to do together: your child draws from a line sketch, and afterwards the two of you talk about the drawing.',
             'A voice guides you through every session, so please turn your sound on. It works best when you can both hear it.',
             'All the line sketches are already included.'] },
    { h: 'Start a session',
      text: ['Start New Session begins a new activity with your child.',
             'The voice plays by itself. For now you can’t replay it or leave a session halfway, so start when you both have time to finish.'],
      shot: 'ob-home', marks: [{ box: 'start' }] },
    { h: 'Prepare today’s sketches',
      text: ['In step 1, press Generate and the Sketch Library opens. If you don’t, it opens by itself 5 seconds after the voice ends.',
             'Here you make today’s sketch cards and print them.'],
      side: ['Generate'],
      shot: 'ob-sketch', marks: [
        { box: 'settings', n: 1, note: { text: 'Set the paper size and direction, or let it decide for you.', x: 27, y: 50, w: 36 } },
        { box: 'generate', n: 2, note: { text: 'Generate Cards shows today’s four sketches. After that, the paper settings are locked.', x: 25, y: 78, w: 44 } },
        { box: 'print', n: 3, note: { text: 'Print them out, and the session carries on.', x: 66, y: 26, w: 30 } }] },
    { h: 'Draw, watch, take notes',
      text: ['Start Notetaking opens your note page. It also opens by itself 5 seconds after the voice ends.',
             'Write down at least two things you noticed, then press Drawing & Notes Done to go on.',
             'Not sure what to ask? More Questions gives you a few ideas.'],
      side: ['Start Notetaking', 'Drawing & Notes Done', 'More Questions'],
      shot: 'ob-notes', marks: [
        { box: 'add', n: 1, note: { text: 'Noticed more? Add a fourth note here.', x: 20, y: 64, w: 56 } }] },
    { h: 'Your History Gallery',
      text: ['When a session ends, you land in the History Gallery. You can also open it from the homepage.',
             'Every drawing is kept with its date and time, so you don’t need to write them down.'],
      shot: 'ob-history', marks: [] },
    { h: 'Open a drawing',
      text: ['Click any drawing to open its card: your notes, what your child said afterwards, and how it felt for both of you.'],
      pair: ['ob-gallery-start', 'ob-detail'], marks: [{ box: 'card6', n: 1, on: 0 }] },
    { h: 'Reflection: guesses and answers',
      text: ['Reflection looks back over your sessions: how your guesses compared with what your child said, the words you wrote most often, and ideas for next time.'],
      shot: 'ob-dashboard', marks: [
        { box: 'range', n: 1, note: { text: 'Choose which sessions to look at: the last few, the last months, or all of them.', x: 29, y: 63, w: 34 } },
        { box: 'chat', n: 2, note: { text: 'Switch to Discussion for the talk afterwards.', x: 69, y: 21, w: 28 } }] },
    { h: 'Reflection: words that keep coming up',
      text: ['Word Trend shows the words that appear most in your notes. Click a word to see every note it was in.'],
      shot: 'ob-words', inset: 'ob-words-pop', marks: [
        { box: 'word', n: 2 },
        { box: 'choice', n: 1, note: { text: 'Pick something to focus on next time. It will be waiting on your note page.', x: 3, y: 80, w: 62 } }] },
    { h: 'That’s the tour',
      text: ['You can come back here any time from the homepage.', 'Have a good time drawing together!'] }
  ];

  var idx = 0, dir = 1;

  function boxEl(b, n) {
    var r = el('span', { class: 'ob-mark', 'aria-hidden': 'true' });
    r.style.left = (b[0] - 0.8) + '%'; r.style.top = (b[1] - 1.2) + '%'; r.style.width = (b[2] + 1.6) + '%'; r.style.height = (b[3] + 2.4) + '%';
    if (n) r.append(el('span', { class: 'ob-n', text: '①②③④'.charAt(n - 1) }));
    return r;
  }
  function noteEl(m) {
    var c = el('span', { class: 'ob-note' + (m.note.align === 'right' ? ' is-right' : '') }, [el('span', { class: 'ob-n-in', text: '①②③④'.charAt(m.n - 1) }), ' ' + m.note.text]);
    c.style.left = m.note.x + '%'; c.style.top = m.note.y + '%'; c.style.width = m.note.w + '%';
    return c;
  }
  function shotEl(name, marks, cls) {
    var m = META[name];
    var box = el('div', { class: 'ob-shot ' + (cls || '') });
    box.style.aspectRatio = String(m.ratio);
    box.append(el('img', { src: DIR + name + '.jpg', alt: '', draggable: 'false' }));
    (marks || []).forEach(function (k) { if (m.boxes[k.box]) box.append(boxEl(m.boxes[k.box], k.n)); if (k.note) box.append(noteEl(k)); });
    return box;
  }

  function render() {
    var p = PAGES[idx], body = $('ob-body');
    var page = el('div', { class: 'ob-page' + (p.side ? ' has-side' : '') + (p.shot || p.pair ? '' : ' is-text-only') });
    page.append(el('h2', { class: 'ob-h sr-only', text: p.h }));
    var txt = el('div', { class: 'ob-text' });
    p.text.forEach(function (t, i) {
      txt.append(el('p', { text: t }));
      if (p.side) {
        var cell = el('div', { class: 'ob-side-cell', 'aria-hidden': 'true' });
        if (p.side[i]) cell.append(el('span', { class: 'ob-side-mark' }, [el('span', { class: 'btn ob-fake', text: p.side[i] })]));
        txt.append(cell);
      }
    });
    page.append(txt);
    if (p.shot || p.pair) {
      var vis = el('div', { class: 'ob-vis' });
      if (p.shot) vis.append(shotEl(p.shot, p.marks));
      if (p.inset) { vis.classList.add('has-inset'); vis.append(shotEl(p.inset, [{ box: 'word', n: 2 }], 'ob-inset')); }
      if (p.pair) {
        vis.classList.add('is-pair');
        vis.append(shotEl(p.pair[0], p.marks, 'ob-pair-a'), shotEl(p.pair[1], [], 'ob-pair-b'));
        vis.append(el('span', { class: 'ob-arrow', 'aria-hidden': 'true' }));
      }
      page.append(vis);
    }

    Array.prototype.forEach.call(body.querySelectorAll('.ob-page.is-leaving'), function (n) { n.remove(); });
    var old = body.querySelector('.ob-page');
    if (old && !BW.reducedMotion()) {
      old.classList.remove('is-in-left', 'is-in-right');
      old.classList.add('is-leaving', dir > 0 ? 'is-out-left' : 'is-out-right');
      page.classList.add(dir > 0 ? 'is-in-right' : 'is-in-left');
      setTimeout(function () { if (old.parentNode) old.remove(); }, 300);
    } else if (old) old.remove();
    body.append(page);
    if (vis) fit(vis, p);

    $('ob-prev').disabled = idx === 0;
    $('ob-next').disabled = idx === PAGES.length - 1;
    Array.prototype.forEach.call($('ob-dots').children, function (li, i) {
      li.classList.toggle('is-done', i < idx); li.classList.toggle('is-now', i === idx);
      li.firstChild.setAttribute('aria-current', i === idx ? 'step' : 'false');
    });
    $('ob-count').textContent = (idx + 1) + ' of ' + PAGES.length;
  }

  function size(node, w, h) { node.style.width = Math.floor(w) + 'px'; node.style.height = Math.floor(h) + 'px'; }
  function fit(vis, p) {
    var W = vis.clientWidth, H = vis.clientHeight, h;
    if (p.pair) {
      var ra = META[p.pair[0]].ratio, rb = META[p.pair[1]].ratio;
      h = Math.min(H, W * 0.6 / (0.76 * ra), W * 0.64 / (0.8 * rb));
      var a = vis.querySelector('.ob-pair-a'), b = vis.querySelector('.ob-pair-b');
      size(a, 0.76 * h * ra, 0.76 * h); size(b, 0.8 * h * rb, 0.8 * h);
      var inner = 0.76 * h * ra * 0.42 + 0.8 * h * rb;
      var left = Math.max(0, (W - inner) / 2);
      a.style.left = left + 'px'; a.style.top = Math.max(0, (H - h) / 2) + 'px';
      b.style.left = (left + inner - 0.8 * h * rb) + 'px'; b.style.top = (Math.max(0, (H - h) / 2) + 0.2 * h) + 'px';
      placeArrow(vis);
      return;
    }
    var r = META[p.shot].ratio, shot = vis.querySelector('.ob-shot');
    if (p.inset) {
      var ri = META[p.inset].ratio, gap = 36;
      h = Math.min(H, (W - gap) / (r + 0.88 * ri));
      size(shot, h * r, h); size(vis.querySelector('.ob-inset'), 0.88 * h * ri, 0.88 * h);
      return;
    }
    h = Math.min(H, W / r);
    size(shot, h * r, h);
  }

  function placeArrow(vis) {
    var a = vis.querySelector('.ob-pair-a .ob-mark'), b = vis.querySelector('.ob-pair-b'), ar = vis.querySelector('.ob-arrow');
    if (!a || !b || !ar) return;
    var V = vis.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), s = V.width / vis.offsetWidth || 1;
    var x = (A.left + A.width / 2 - V.left) / s, y = (A.bottom - V.top) / s, x2 = (B.left - V.left) / s, y2 = (B.top + B.height * 0.62 - V.top) / s;
    ar.style.left = x + 'px'; ar.style.top = y + 'px'; ar.style.width = Math.max(10, x2 - x) + 'px'; ar.style.height = Math.max(10, y2 - y) + 'px';
  }

  function go(i) {
    if (i < 0 || i >= PAGES.length || i === idx) return;
    dir = i > idx ? 1 : -1; idx = i; render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('view-onboard')) return;
    var dots = $('ob-dots');
    PAGES.forEach(function (p, i) {
      var b = el('button', { type: 'button', 'aria-label': 'Page ' + (i + 1) + ': ' + p.h });
      b.addEventListener('click', function () { go(i); });
      dots.append(el('li', {}, [b]));
    });
    $('ob-prev').addEventListener('click', function () { go(idx - 1); });
    $('ob-next').addEventListener('click', function () { go(idx + 1); });
    document.addEventListener('keydown', function (e) {
      if (BW.current() !== 'onboard' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    });
  });

  BW.views.onboard = {
    enter: function () { idx = 0; dir = 1; $('ob-body').textContent = ''; render(); }
  };
  BW.onboard = { go: go, pages: PAGES };
})(window);
