(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var CLICKS_TO_TOGGLE = 10, CLICK_GAP_MS = 1500;
  var TIP_MS = 5000, TIP_FADE_MS = 300;

  BW.dev = /[?&]dev=1\b/.test(root.location.search);

  function apply(announce) {
    document.documentElement.classList.toggle('is-dev', BW.dev);
    var first = document.querySelector('#view-home .entry[data-dev-swap]');
    if (first) {
      setEntryText(first, BW.dev ? 'Workbench' : 'Onboard Guidance');
      first.setAttribute('data-go', BW.dev ? 'workbench' : 'onboard');
    }
    var start = document.querySelector('#view-home .entry[data-go="start"]');
    if (start) start.setAttribute('aria-disabled', String(BW.dev));
    var note = $('dev-note');
    if (announce) {
      note.textContent = BW.dev ? 'You’re now in Developer Mode' : 'Developer Mode is off';
      note.classList.remove('is-flash'); void note.offsetWidth; note.classList.add('is-flash');
    } else if (BW.dev) note.textContent = 'You’re now in Developer Mode';
    var cur = BW.current && BW.current();
    if (cur === 'workbench' && !BW.dev) BW.show('home');
    else if (BW.views[cur] && BW.views[cur].refresh && cur !== 'home') BW.views[cur].refresh();
  }

  function setEntryText(entry, text) {
    var node = Array.prototype.filter.call(entry.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })[0];
    if (node) node.textContent = text; else entry.append(text);
  }

  BW.toggleDev = function () {
    BW.dev = !BW.dev;
    if (!BW.dev && BW.debug.scenario !== null) {
      BW.debug.scenario = null; scoreBadge();
      var cur = BW.current(); if (BW.views[cur] && BW.views[cur].refresh) BW.views[cur].refresh();
    }
    apply(true);
  };

  function scoreBadge() {
    var b = document.getElementById('score-badge');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'score-badge'; b.className = 'score-badge';
      b.addEventListener('click', function () {
        BW.debug.scenario = null; scoreBadge();
        var cur = BW.current(); if (BW.views[cur] && BW.views[cur].refresh) BW.views[cur].refresh();
      });
      document.body.appendChild(b);
    }
    var on = BW.debug.scenario !== null;
    b.hidden = !on;
    b.textContent = on ? 'Test scores “' + BW.debug.scenario + '” · Shift + S to switch · click to go back to the real ones' : '';
  }

  root.addEventListener('keydown', function (e) {
    if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === 'D' || e.key === 'd') {
      e.preventDefault(); e.stopImmediatePropagation();
      BW.toggleDev();
    } else if (e.key === 'S' || e.key === 's') {
      if (!BW.dev) return;
      e.preventDefault();
      BW.debug.scenario = BW.debug.scenario === null ? 'B' : BW.debug.scenario === 'B' ? 'few' : null;
      scoreBadge();
      var cur = BW.current();
      if (BW.views[cur] && BW.views[cur].refresh) BW.views[cur].refresh();
    }
  }, true);

  BW.views.workbench = {
    enter: function () { if (!BW.dev) BW.show('home'); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var hero = document.querySelector('#view-home .hero');
    var count = 0, last = 0;
    if (hero) {
      hero.addEventListener('click', function () {
        var now = Date.now();
        count = now - last < CLICK_GAP_MS ? count + 1 : 1;
        last = now;
        if (count >= CLICKS_TO_TOGGLE) { count = 0; BW.toggleDev(); }
      });
    }
    var tipTimer = 0;
    document.addEventListener('click', function (e) {
      var t = e.target.closest('#view-home .entry[data-go="start"]');
      if (!t || !BW.dev) return;
      e.preventDefault(); e.stopImmediatePropagation();
      clearTimeout(tipTimer);
      t.classList.remove('is-tip', 'is-tip-out'); void t.offsetWidth; t.classList.add('is-tip');
      tipTimer = setTimeout(function () {
        t.classList.add('is-tip-out');
        tipTimer = setTimeout(function () { t.classList.remove('is-tip', 'is-tip-out'); }, TIP_FADE_MS);
      }, TIP_MS);
    }, true);
    $('dev-exit').addEventListener('click', function () { if (BW.dev) BW.toggleDev(); });
    apply(false);
  });
})(window);
