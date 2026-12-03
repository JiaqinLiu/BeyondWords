(function (root) {
  'use strict';

  var BW = (root.BW = root.BW || {});
  var $ = function (id) { return document.getElementById(id); };
  BW.$ = $;

  BW.CFG = {
    AUTO_OPEN_MS: 8000,
    NUDGE_MS: 5000,
    SAVE_MS: 1000,
    LINGER_1_MS: 5 * 60 * 1000,
    LINGER_2_MS: 10 * 60 * 1000,
    NOTE_MAX: 100,
    VOICE_START_TIMEOUT_MS: 4000,
    VOICE_SET: 'female',
    VOICE: {}
  };
  BW.setVoice = function (set) {
    BW.CFG.VOICE_SET = set;
    for (var i = 1; i <= 8; i++) {
      BW.CFG.VOICE[i] = 'audio/' + set + '/guidance/' + (i < 10 ? '0' : '') + i + '.mp3';
    }
  };
  BW.setVoice(BW.CFG.VOICE_SET);

  BW.debug = {
    fast: /[?&]debug=fast\b/.test(root.location.search),
    scenario: null,
    hasLastFocus: false
  };

  function newSession() {
    return {
      startedAt: new Date(),
      paper: null,                 // { width, height } mm
      focus: null,
      notes: [],                   // [{ text, focus: bool }]
      scores: { parent: { drawing: null, chat: null }, child: { drawing: null, chat: null } },
      finalNotes: [],
      finished: false
    };
  }
  BW.session = newSession();
  BW.lastSession = null;

  BW.views = {};                   // name -> { enter(params), leave() }
  var current = 'home';

  BW.show = function (name, params) {
    var prev = BW.views[current];
    if (prev && prev.leave) prev.leave();
    BW.voice.stop();
    BW.linger.stop();
    if (BW.closeDetail) BW.closeDetail();

    var target = $('view-' + name), prevEl = $('view-' + current);
    var drawer = !BW.reducedMotion() && target && target.getAttribute('data-enter') === 'drawer' && prevEl && prevEl !== target;
    clearTimeout(BW._underTimer);
    Array.prototype.forEach.call(document.querySelectorAll('.view'), function (el) {
      var on = el.id === 'view-' + name;
      el.classList.toggle('is-on', on);
      el.classList.remove('is-entering', 'is-under');
      if (on && !BW.reducedMotion()) { void el.offsetWidth; el.classList.add('is-entering'); }
    });
    if (drawer) {
      prevEl.classList.add('is-under');
      BW._underTimer = setTimeout(function () {
        prevEl.classList.remove('is-under');
        if (BW.current() === name) BW.setDigit(null);
      }, 760);
    }
    current = name;
    if (!drawer) BW.setDigit(null);

    var view = BW.views[name];
    if (view && view.enter) view.enter(params || {});
    var el = $('view-' + name);
    if (el) el.focus({ preventScroll: true });
  };
  BW.current = function () { return current; };

  BW.dragScroll = function (box) {
    var startX = 0, startLeft = 0, id = null, moved = false, suppress = 0;
    box.addEventListener('click', function (ev) { if (Date.now() < suppress) { ev.stopPropagation(); ev.preventDefault(); } }, true);
    box.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0 || box.scrollWidth <= box.clientWidth) return;
      id = e.pointerId; startX = e.clientX; startLeft = box.scrollLeft; moved = false;
    });
    box.addEventListener('pointermove', function (e) {
      if (id !== e.pointerId) return;
      var zoom = box.getBoundingClientRect().width / box.offsetWidth || 1, dx = (e.clientX - startX) / zoom;
      if (!moved && Math.abs(dx) > 6) { moved = true; box.classList.add('is-dragging'); box.setPointerCapture(id); }
      if (moved) box.scrollLeft = startLeft - dx;
    });
    function end(e) { if (id !== e.pointerId) return; id = null; if (moved) { box.classList.remove('is-dragging'); suppress = Date.now() + 80; moved = false; } }
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  };

  document.addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key.indexOf('Arrow') === 0) document.documentElement.classList.add('kbd'); }, true);
  document.addEventListener('pointerdown', function () { document.documentElement.classList.remove('kbd'); }, true);

  BW.setDigit = function (n) {
    var d = $('digit');
    var changed = d.textContent !== (n == null ? '' : String(n));
    d.hidden = n == null;
    d.textContent = n == null ? '' : String(n);
    d.setAttribute('data-n', n == null ? '' : String(n));
    if (changed && n != null && !BW.reducedMotion()) { d.classList.remove('is-entering'); void d.offsetWidth; d.classList.add('is-entering'); }
  };

  function fit() {
    var s = Math.min(root.innerWidth / 1440, root.innerHeight / 1024, 1.25);
    $('stage').style.zoom = String(Math.max(0.2, s));
  }
  root.addEventListener('resize', fit);

  BW.voice = (function () {
    var audio, token = 0, finish = null, watchdog = 0;

    function done(reason) {
      clearTimeout(watchdog);
      var f = finish; finish = null;
      if (f) f(reason);
    }

    function play(step, onDone) {
      audio = audio || $('voice');
      stop();
      var my = ++token;
      finish = function (reason) { if (my === token) onDone(reason); };

      var src = BW.CFG.VOICE[step];
      if (!src) { setTimeout(function () { done('none'); }, 300); return; }
      if (BW.debug.fast) { watchdog = setTimeout(function () { done('fast'); }, 600); return; }

      audio.onended = function () { done('ended'); };
      audio.onerror = function () { console.warn('[BW voice] Could not load ' + src + ' (continuing without it)'); done('error'); };
      audio.onplaying = function () { clearTimeout(watchdog); };
      audio.src = src;
      audio.currentTime = 0;
      watchdog = setTimeout(function () { done('timeout'); }, BW.CFG.VOICE_START_TIMEOUT_MS);

      var p;
      try { p = audio.play(); } catch (e) { done('blocked'); return; }
      if (p && p.catch) {
        p.catch(function () { if (my === token) done('blocked'); });
      }
    }

    function stop() {
      clearTimeout(watchdog);
      finish = null; token++;
      if (audio) { audio.onended = audio.onerror = audio.onplaying = null; audio.pause(); }
    }

    function skip() { if (audio) audio.pause(); done('skipped'); }

    return { play: play, stop: stop, skip: skip };
  })();

  BW.linger = (function () {
    var t1 = 0, t2 = 0, btn = null, stage = 0, on = false;
    var EVENTS = ['pointerdown', 'keydown', 'wheel', 'input', 'touchstart'];

    function clear() {
      clearTimeout(t1); clearTimeout(t2);
      stage = 0;
      var line = $('linger');
      line.hidden = true; line.classList.remove('is-strong');
      if (btn) btn.classList.remove('is-breathing');
    }
    function arm() {
      clear();
      t1 = setTimeout(function () { level(1); }, BW.CFG.LINGER_1_MS);
      t2 = setTimeout(function () { level(2); }, BW.CFG.LINGER_2_MS);
    }
    function level(n) {
      stage = n;
      var line = $('linger');
      line.hidden = false;
      if (btn) btn.classList.add('is-breathing');
      if (n >= 2) { line.classList.add('is-strong'); chime(); }
    }
    function activity(e) {
      if (e.type === 'keydown' && e.shiftKey) return;
      if (on) arm();
    }
    function chime() {
      try {
        var AC = root.AudioContext || root.webkitAudioContext;
        var ctx = new AC(), osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = 660;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 0.75);
        osc.onended = function () { ctx.close(); };
      } catch (e) { }
    }

    return {
      start: function (continueBtn) {
        btn = continueBtn; on = true; arm();
        EVENTS.forEach(function (n) { document.addEventListener(n, activity, true); });
      },
      stop: function () {
        if (!on) return;
        on = false; clear(); btn = null;
        EVENTS.forEach(function (n) { document.removeEventListener(n, activity, true); });
      },
      bump: function () { if (on) { clearTimeout(t1); clearTimeout(t2); level(Math.min(2, stage + 1)); } }
    };
  })();

  BW.el = function (tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.append(c); });
    return node;
  };
  BW.reducedMotion = function () {
    return root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  var introPlayed = false;
  BW.views.home = {
    enter: function () {
      var home = $('view-home');
      home.classList.toggle('is-intro', !introPlayed);
      introPlayed = true;
      activate(home.querySelector('[data-default]'));
    }
  };

  function activate(entry) {
    Array.prototype.forEach.call(document.querySelectorAll('.entry'), function (e) {
      e.classList.toggle('is-active', e === entry);
    });
  }

  function wireHome() {
    var nav = document.querySelector('.entries');
    var fallback = nav.querySelector('[data-default]');
    Array.prototype.forEach.call(nav.querySelectorAll('.entry'), function (entry) {
      entry.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') activate(entry); });
      entry.addEventListener('focus', function () { activate(entry); });
    });
    nav.addEventListener('pointerleave', function () {
      if (!nav.contains(document.activeElement) || !document.activeElement.matches(':focus-visible')) activate(fallback);
    });
    nav.addEventListener('focusout', function (e) {
      if (!nav.contains(e.relatedTarget)) activate(fallback);
    });
  }

  function sampleFocus() {
    return (root.BW_SAMPLE && root.BW_SAMPLE.nextFocus) || (root.BW_FOCUS_LIBRARY || [])[0] || null;
  }

  BW.startSession = function () {
    BW.session = newSession();
    if (BW.savedFocus) BW.session.focus = BW.savedFocus;
    else if (BW.debug.hasLastFocus) BW.session.focus = sampleFocus();
    BW.session.somethingNew = !!BW.somethingNew;
    BW.session.lookBack = BW.savedLookBack || null;
    BW.savedFocus = null; BW.somethingNew = false; BW.savedLookBack = null;
    BW.show('guide', { step: 1 });
  };

  BW.finishSession = function () {
    if (BW.session.finished) return;
    BW.session.finished = true;
    BW.session.finishedAt = new Date();
    BW.lastSession = BW.session;
    var view = document.querySelector('.view.is-on');
    if (view) Array.prototype.forEach.call(view.querySelectorAll('button'), function (b) { b.disabled = true; });
    BW.voice.play(8, function () { BW.show('history', { fresh: true }); });
  };

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go]');
    if (!t) return;
    var go = t.getAttribute('data-go');
    if (go === 'start') BW.startSession();
    else BW.show(go);
  });

  document.addEventListener('keydown', function (e) {
    if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); BW.voice.skip(); }
    else if (e.key === 'V' || e.key === 'v') {
      BW.setVoice(BW.CFG.VOICE_SET === 'female' ? 'male' : 'female');
      console.info('[BW voice] Using: ' + BW.CFG.VOICE_SET);
    }
    else if (e.key === 'F' || e.key === 'f') {
      BW.debug.hasLastFocus = !BW.debug.hasLastFocus;
      BW.session.focus = BW.debug.hasLastFocus ? sampleFocus() : null;
      if (current === 'notes' && BW.views.notes.refresh) BW.views.notes.refresh();
    }
    else if (e.key === 'L' || e.key === 'l') BW.linger.bump();
    else if (e.key === 'D' || e.key === 'd') {
      BW.debug.scenario = BW.debug.scenario === null ? 'B' : BW.debug.scenario === 'B' ? 'few' : null;
      if (BW.views[current] && BW.views[current].refresh) BW.views[current].refresh();
    }
  });

  function assetsLoaded() {
    var bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    return !!bg && getComputedStyle($('viewport')).display !== 'none';
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!assetsLoaded()) return;
    $('load-error').hidden = true;
    fit();
    wireHome();
    BW.show(/[?&]skip=welcome\b/.test(root.location.search) || !BW.views.welcome ? 'home' : 'welcome');
  });
})(window);
