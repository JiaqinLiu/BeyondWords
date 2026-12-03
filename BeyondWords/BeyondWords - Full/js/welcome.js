(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$;

  var CUES = {
    female: {
      w1: { end: 7.84, at: { d1: 0.42, d2: 3.4, d3: 4.81 } },
      w2: { end: 14.05, at: { o1: 0.05, o2: 2.65, o3: 4.86, o4: 7.1, o5: 9.06 } },
      w3: { end: 12.83, at: { right1: 0.4, right2: 3.6, mis: 5.52, simply1: 7.68, simply2: 9.5 } }
    },
    male: {
      w1: { end: 7.84, at: { d1: 0.1, d2: 3.5, d3: 4.77 } },
      w2: { end: 14.76, at: { o1: 0.37, o2: 2.9, o3: 5.02, o4: 7.3, o5: 9.43 } },
      w3: { end: 13.37, at: { right1: 0.45, right2: 3.8, mis: 5.74, simply1: 8.07, simply2: 11.0 } }
    }
  };
  // Voice preview: a short general line from the guidance clips (no instructions). The first click on each
  // voice plays the first line; later clicks pick at random, never the same one twice in a row. [clip, from s, to s]
  //   01 "Now, let's get started."   04 "Have you both finished? Wonderful!"   05 "All done with the conversation? Great!"
  var PREVIEWS = {
    female: [['01', 0.10, 2.06], ['04', 0.08, 3.15], ['05', 0.22, 3.07]],
    male:   [['01', 0.00, 1.83], ['04', 0.19, 2.85], ['05', 0.17, 2.86]]
  };
  var lastPreview = { female: -1, male: -1 }, previewRaf = 0;
  var LINE_BASE_MS = 300, PER_CHAR_MS = 50;
  function readMs(els) { return LINE_BASE_MS + els.reduce(function (n, el) { return n + el.textContent.trim().length; }, 0) * PER_CHAR_MS; }
  var ERASE_MS = 1700;
  var GAP_AFTER_CLIP_MS = 900;
  var fast = BW.debug && BW.debug.fast;

  var view, audio = new Audio(), timers = [], clip = null, tested = false;
  audio.preload = 'auto';

  function later(fn, ms) { var t = setTimeout(fn, fast ? ms * 0.3 : ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function setStep(s) { view.setAttribute('data-step', s); }
  function voiceSet() { return BW.CFG.VOICE_SET === 'male' ? 'male' : 'female'; }
  function src(n) { return 'audio/' + voiceSet() + '/welcome/0' + n + '.mp3'; }
  function line(scope, key) { return scope.querySelector('.wl-line[data-k="' + key + '"]'); }
  // Lines that belong to one sentence (same data-s) are revealed together.
  function sentence(el) {
    var s = el.getAttribute('data-s');
    return s ? Array.prototype.slice.call(el.parentNode.querySelectorAll('.wl-line[data-s="' + s + '"]')) : [el];
  }
  function show(el) { if (el) sentence(el).forEach(function (n) { n.classList.add('is-in'); }); }

  function playClip(n, handlers, onEnd) {
    stopClip();
    var table = CUES[voiceSet()]['w' + n];
    var cues = Object.keys(table.at).map(function (k) { return { t: table.at[k], k: k }; })
      .sort(function (a, b) { return a.t - b.t; });
    var me = clip = { cues: cues, i: 0, end: table.end, t0: performance.now(), mode: 'timer', done: false, raf: 0 };

    function now() {
      if (me.mode === 'audio') return audio.currentTime;
      return (performance.now() - me.t0) / 1000 * (fast ? 3 : 1);
    }
    function fire(upTo) {
      while (me.i < cues.length && cues[me.i].t <= upTo) {
        var c = cues[me.i++];
        try { (handlers[c.k] || handlers.line)(c.k); } catch (e) { console.warn(e); }
      }
    }
    me.finish = function () {
      if (me.done) return;
      me.done = true; fire(Infinity);
      cancelAnimationFrame(me.raf);
      if (clip === me) clip = null;
      if (onEnd) onEnd();
    };
    me.now = now;
    function tick() {
      if (me.done) return;
      var t = now();
      fire(t);
      if (me.mode === 'timer' && t >= me.end) { me.finish(); return; }
      me.raf = requestAnimationFrame(tick);
    }

    if (!fast) {
      audio.onended = function () { if (clip === me) me.finish(); };
      audio.onerror = function () { if (clip === me && me.mode === 'audio') { me.t0 = performance.now() - audio.currentTime * 1000; me.mode = 'timer'; } };
      audio.src = src(n);
      try {
        var p = audio.play();
        if (p && p.then) p.then(function () {
          if (clip !== me) return;
          me.mode = 'audio';
        }).catch(function () { if (clip === me) armJoin(); });
      } catch (e) { armJoin(); }
    }
    me.raf = requestAnimationFrame(tick);
  }

  function stopClip() {
    if (clip) { cancelAnimationFrame(clip.raf); clip.done = true; clip = null; }
    audio.onended = audio.onerror = audio.ontimeupdate = null;
    cancelAnimationFrame(previewRaf);
    try { audio.pause(); } catch (e) { }
  }

  var joinArmed = false;
  function armJoin() {
    if (joinArmed) return;
    joinArmed = true;
    function join() {
      joinArmed = false;
      document.removeEventListener('pointerdown', join, true);
      document.removeEventListener('keydown', join, true);
      var me = clip;
      if (!me || me.mode !== 'timer') return;
      var t = me.now();
      if (t > me.end - 0.6) return;
      try {
        audio.currentTime = t;
        var p = audio.play();
        if (p && p.then) p.then(function () { if (clip === me) me.mode = 'audio'; }).catch(function () {});
      } catch (e) { }
    }
    document.addEventListener('pointerdown', join, true);
    document.addEventListener('keydown', join, true);
  }

  function eraser(run) {
    var cvs = $('wl-eraser'), word = view.querySelector('.wl-word'), hello = view.querySelector('.wl-hello');
    var l = Math.min(word.offsetLeft, hello.offsetLeft) - 40;
    var t = Math.min(word.offsetTop, hello.offsetTop) - 30;
    var r = Math.max(word.offsetLeft + word.offsetWidth, hello.offsetLeft + hello.offsetWidth) + 50;
    var b = word.offsetTop + word.offsetHeight + 40;
    var W = Math.round(r - l), H = Math.round(b - t);
    cvs.style.left = l + 'px'; cvs.style.top = t + 'px';
    cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
    cvs.width = W; cvs.height = H;
    cvs.classList.remove('is-gone');
    var ctx = cvs.getContext('2d');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = getComputedStyle(view).getPropertyValue('--bg').trim() || '#FDF5E5';
    ctx.fillRect(0, 0, W, H);
    if (!run) return;

    ctx.globalCompositeOperation = 'destination-out';
    var R = H * 0.3, amp = H / 2 - R * 0.35, cycles = 6.5;
    function at(p) {
      return [-R + p * (W + 2 * R), H / 2 - amp * Math.cos(p * cycles * 2 * Math.PI)];
    }
    function dab(x, y) {
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      ctx.beginPath(); ctx.ellipse(x, y, R * 0.55, R * 0.95, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.4)';
      ctx.lineCap = 'round';
      for (var k = 0; k < 9; k++) {
        var oy = (Math.random() * 2 - 1) * R * 1.05, ox = (Math.random() * 2 - 1) * R * 0.3, len = 8 + Math.random() * 22;
        ctx.lineWidth = 2 + Math.random() * 7;
        ctx.beginPath(); ctx.moveTo(x + ox - len, y + oy); ctx.lineTo(x + ox + len, y + oy + (Math.random() - 0.5) * 3); ctx.stroke();
      }
    }
    var start = performance.now(), last = 0, dur = fast ? ERASE_MS * 0.3 : ERASE_MS;
    function ease(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
    function frame(n) {
      var u = Math.min(1, (n - start) / dur), p = ease(u);
      var a = at(last), z = at(p), steps = Math.max(1, Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / 4));
      for (var i = 1; i <= steps; i++) { var q = at(last + (p - last) * i / steps); dab(q[0], q[1]); }
      last = p;
      if (u < 1) requestAnimationFrame(frame);
      else cvs.classList.add('is-gone');
    }
    requestAnimationFrame(frame);
  }

  function reset() {
    clearTimers(); stopClip(); tested = false; lastPreview = { female: -1, male: -1 };
    setStep('s1');
    Array.prototype.forEach.call(view.querySelectorAll('.is-in'), function (el) { el.classList.remove('is-in'); });
    Array.prototype.forEach.call(view.querySelectorAll('[data-voice]'), function (b) {
      b.setAttribute('aria-pressed', 'false'); b.classList.remove('is-picked');
    });
    Array.prototype.forEach.call(view.querySelectorAll('.wl-page'), function (p) { p.classList.remove('is-on'); });
  }

  function intro() {
    var reduced = BW.reducedMotion();
    eraser(false);
    if (reduced) $('wl-eraser').classList.add('is-gone');
    var t = 400;
    later(function () { show(view.querySelector('.wl-hello')); if (!reduced) eraser(true); }, t);
    t += ERASE_MS + 250;
    later(function () { setStep('s2'); }, t);
    t += 200;
    t = cascade($('wl-voice').querySelectorAll('.wl-line'), t);
    later(toTest, t + GAP_AFTER_CLIP_MS);
  }

  function cascade(lines, t) {
    var done = [];
    Array.prototype.forEach.call(lines, function (el, i) {
      if (done.indexOf(el) >= 0) return;
      var group = sentence(el);
      done = done.concat(group);
      if (i && (el.classList.contains('wl-gap') || el.classList.contains('wl-para'))) t += 300;
      later(function () { show(el); }, t);
      t += readMs(group);
    });
    return t;
  }

  function toTest() {
    setStep('s3');
    var t = cascade($('wl-test').querySelectorAll('.wl-line'), 500);
    later(function () { $('wl-voices').classList.add('is-in'); }, t);
  }

  function pickVoice(btn) {
    var set = btn.getAttribute('data-voice');
    BW.setVoice(set);
    Array.prototype.forEach.call(view.querySelectorAll('[data-voice]'), function (b) {
      var on = b === btn;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-picked', on);
    });
    stopClip();
    var list = PREVIEWS[set], last = lastPreview[set], i = 0;
    if (last >= 0) {
      i = Math.floor(Math.random() * list.length);
      if (list.length > 1 && i === last) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    }
    lastPreview[set] = i;
    var seg = list[i].slice(1);
    audio.src = 'audio/' + set + '/guidance/' + list[i][0] + '.mp3';
    // check every frame (timeupdate fires only every ~250 ms) so the next guidance sentence never starts
    var stopAtEnd = function () {
      if (audio.currentTime >= seg[1]) { audio.pause(); return; }
      if (!audio.paused || audio.currentTime < seg[1]) previewRaf = requestAnimationFrame(stopAtEnd);
    };
    var go = function () {
      try { audio.currentTime = seg[0]; } catch (e) {}
      audio.play().catch(function () {});
      cancelAnimationFrame(previewRaf); previewRaf = requestAnimationFrame(stopAtEnd);
    };
    if (audio.readyState >= 1) go(); else audio.onloadedmetadata = function () { audio.onloadedmetadata = null; go(); };
    if (!tested) {
      tested = true;
      later(function () { setStep('s4'); }, 450);
      later(function () { $('wl-allset').classList.add('is-in'); }, 450 + 700);
    }
  }

  function toPage(id) {
    stopClip(); clearTimers();
    setStep(id);
    Array.prototype.forEach.call(view.querySelectorAll('.wl-page'), function (p) { p.classList.toggle('is-on', p.getAttribute('data-page') === id); });
    var page = view.querySelector('.wl-page[data-page="' + id + '"]');
    var lines = page.querySelectorAll('.wl-line'), row = page.querySelector('.wl-row');
    var n = { p5: 1, p6: 2, p7: 3 }[id];
    playClip(n, { line: function (k) { show(line(page, k)); } }, function () { later(function () { row.classList.add('is-in'); }, 300); });
  }

  BW.views.welcome = {
    enter: function () { view = $('view-welcome'); reset(); intro(); },
    leave: function () { clearTimers(); stopClip(); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    view = $('view-welcome');
    if (!view) return;
    view.addEventListener('click', function (e) {
      var v = e.target.closest('[data-voice]');
      if (v) { pickVoice(v); return; }
      if (e.target.closest('#wl-allset-btn')) { toPage('p5'); return; }
      var soon = e.target.closest('[data-tip]');
      if (soon) { soon.classList.add('is-tip'); clearTimeout(soon._tip); soon._tip = setTimeout(function () { soon.classList.remove('is-tip'); }, 1600); return; }
      var n = e.target.closest('[data-next]');
      if (n) {
        if (n.hasAttribute('data-observe')) BW.observeMode = n.getAttribute('data-observe') === 'on';
        toPage(n.getAttribute('data-next')); return;
      }
      if (e.target.closest('#wl-start')) { stopClip(); BW.show('home'); }
    });
    document.addEventListener('keydown', function (e) {
      if (BW.current() !== 'welcome' || !e.shiftKey || e.key !== 'ArrowRight') return;
      if (clip) { try { audio.pause(); } catch (x) {} clip.finish(); }
    });
  });
})(window);
