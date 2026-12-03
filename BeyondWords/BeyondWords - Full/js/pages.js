(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;
  var PLUS = '<svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="20"/><path d="M23 14v18M14 23h18"/></svg>';

  function field(label, required) {
    var t = el('textarea', { class: 'field', rows: '2', maxlength: String(BW.CFG.NOTE_MAX), 'aria-label': label });
    if (required) t.setAttribute('aria-required', 'true');
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    t.addEventListener('input', function () {
      t.classList.remove('is-two');
      if (t.scrollHeight > t.clientHeight + 1) t.classList.add('is-two');
    });
    return t;
  }

  function addButton(label, onAdd) {
    var b = el('button', { type: 'button', class: 'row-add', 'aria-label': label, html: PLUS });
    b.addEventListener('click', onAdd);
    return b;
  }

  var notes = { fields: [], saving: false };

  function numberCell(n) {
    return el('span', { class: 'row-n num', text: n + '.' });
  }

  function buildNotes() {
    var rows = $('notes-rows');
    rows.replaceChildren();
    notes.fields = [];
    notes.saving = false;

    [1, 2, 3].forEach(function (n) {
      var f = field('Note ' + n, false);
      notes.fields.push({ el: f, required: false, focus: false });
      rows.append(el('div', { class: 'row' }, [numberCell(n), f]));
    });

    var row4 = el('div', { class: 'row is-add' }, [numberCell(4)]);
    row4.append(addButton('Add a fourth note', function () {
      var f = field('Note 4', false);
      notes.fields.splice(3, 0, { el: f, required: false, focus: false });
      row4.classList.remove('is-add');
      row4.lastChild.replaceWith(f);
      f.addEventListener('input', onNotesInput);
      f.focus();
    }));
    rows.append(row4);

    if (BW.session.focus) {
      var f5 = field('Note about your focus', true);
      notes.fields.push({ el: f5, required: true, focus: true });
      rows.append(el('div', { class: 'row' }, [
        el('p', { class: 'row-focus' }, ['This time, I focused on ', BW.highlight(el('span', { text: BW.session.focus })), '.']),
        numberCell(5), f5
      ]));
    }

    notes.fields.forEach(function (x) { x.el.addEventListener('input', onNotesInput); });
    var save = $('notes-save');
    save.classList.remove('is-saving');
    updateSave();
  }

  var MIN_NOTES = 2;
  function isEmpty(x) { return x.el.value.trim() === ''; }

  function missingFields() {
    var filled = notes.fields.filter(function (x) { return !isEmpty(x); }).length;
    var missing = notes.fields.filter(function (x) { return x.required && isEmpty(x); });
    var need = MIN_NOTES - filled - missing.length;
    notes.fields.forEach(function (x) {
      if (need > 0 && !x.required && isEmpty(x)) { missing.push(x); need--; }
    });
    return missing;
  }

  function requiredFilled() { return missingFields().length === 0; }

  function updateSave() {
    $('notes-save').setAttribute('aria-disabled', String(!requiredFilled()));
  }

  function onNotesInput(e) {
    var f = e.target;
    if (f.getAttribute('aria-invalid') === 'true') { f.removeAttribute('aria-invalid'); f.placeholder = ''; }
    var still = missingFields();
    notes.fields.forEach(function (x) {
      if (x.el.getAttribute('aria-invalid') === 'true' && still.indexOf(x) < 0) { x.el.removeAttribute('aria-invalid'); x.el.placeholder = ''; }
    });
    updateSave();
  }

  function saveNotes() {
    if (notes.saving) return;
    if (!requiredFilled()) {
      var first = null;
      missingFields().forEach(function (x) {
        x.el.value = '';
        x.el.setAttribute('aria-invalid', 'true');
        x.el.placeholder = 'Please enter notes';
        first = first || x.el;
      });
      if (first) first.focus();
      return;
    }
    notes.saving = true;
    BW.session.notes = notes.fields
      .filter(function (x) { return x.el.value.trim() !== ''; })
      .map(function (x) { return { text: x.el.value.trim(), focus: x.focus }; });
    notes.fields.forEach(function (x) {
      x.el.readOnly = true;
      if (x.el.value.trim() !== '') x.el.classList.add('is-finished');
    });
    Array.prototype.forEach.call($('notes-rows').querySelectorAll('.row-add'), function (b) { b.disabled = true; });
    $('notes-save').classList.add('is-saving');
    setTimeout(function () {
      if (BW.current() === 'notes') BW.show('guide', { step: 3, returning: true });
    }, BW.CFG.SAVE_MS);
  }

  BW.views.notes = {
    enter: function () {
      BW.setDigit(3);
      buildNotes();
      notes.fields[0].el.focus();
    },
    refresh: function () { if (!notes.saving) { BW.setDigit(3); buildNotes(); } }
  };

  var QUESTIONS = [
    'I wonder why you used [<strong>this colour</strong>] for [this item]. Does it have any special meaning for you?',
    'I’m curious about [<strong>this part of the drawing</strong>], could you explain this for me?',
    'I noticed that you [<strong>hesitated / …</strong>] when drawing, would you mind telling me what made you feel so?'
  ];
  var order = [0, 1, 2], shuffling = false;

  var L = 360, M = 435, R = 510;
  var LAYOUTS = [
    { name: 'design',     xs: [L, R, L] },
    { name: 'stair',      xs: [L, M, R] },
    { name: 'zigzag',     xs: [R, L, R] },
    { name: 'reverse',    xs: [R, M, L] }
  ];
  var ROWS_Y = [309, 480, 651];
  var TORN = ['url(#torn)', 'url(#torn2)', 'url(#torn3)'];
  var layout = 0;

  function renderQuestions(entering) {
    var host = $('more-cards');
    host.replaceChildren();
    var xs = LAYOUTS[layout].xs;
    order.forEach(function (qi, i) {
      var card = el('p', { class: 'q-card' + (entering ? ' is-entering' : ''), html: QUESTIONS[qi] });
      card.style.setProperty('--x', xs[i] + 'px');
      card.style.setProperty('--y', ROWS_Y[i] + 'px');
      card.style.setProperty('--torn', TORN[Math.floor(Math.random() * TORN.length)]);
      card.style.setProperty('--r', ((Math.random() - 0.5) * 2.2).toFixed(2) + 'deg');
      card.style.width = (640 + Math.round(Math.random() * 36)) + 'px';
      host.append(card);
      if (entering) setTimeout(function () { card.classList.remove('is-entering'); }, 60 + i * 140);
    });
  }

  function changeBatch() {
    if (shuffling) return;
    var next;
    do {
      next = order.slice().sort(function () { return Math.random() - 0.5; });
    } while (next.join() === order.join());
    order = next;
    var nl;
    do { nl = Math.floor(Math.random() * LAYOUTS.length); } while (nl === layout);
    layout = nl;
    if (BW.reducedMotion()) { renderQuestions(false); return; }
    shuffling = true;
    Array.prototype.forEach.call($('more-cards').children, function (c, i) {
      setTimeout(function () { c.classList.add('is-leaving'); }, i * 70);
    });
    setTimeout(function () { renderQuestions(true); shuffling = false; }, 520);
  }

  BW.views.more = {
    enter: function () {
      BW.setDigit(4);
      order = [0, 1, 2];
      layout = 0;
      renderQuestions(!BW.reducedMotion());
      BW.linger.start($('more-continue'));
    }
  };

  var EVAL = {
    parent: { digit: 5, next: 6,
      q: ['During drawing,<br>I think my child was …', 'During conversation,<br>I think my child was …'] },
    child: { digit: 6, next: 7,
      q: ['During drawing,<br>I felt …', 'During conversation,<br>I felt …'] }
  };
  var FACE_LABELS = ['very unhappy', 'unhappy', 'okay', 'happy', 'very happy'];
  var MOUTHS = {
    1: '<path d="M28 58 Q41 48 54 58"/>',
    2: '<line x1="28" y1="54" x2="54" y2="54"/>',
    3: '<path d="M28 52 Q41 60 54 52"/>',
    4: '<path d="M26 48 Q41 66 56 48"/>',
    5: '<path d="M26 48 H56 Q56 66 41 66 Q26 66 26 48 Z"/>'
  };
  var ev = { who: 'parent', screen: 0, value: null, preview: null, busy: false };

  function faceSvg(level) {
    if (!level) return '<svg class="face face--empty" viewBox="0 0 82 82" aria-hidden="true"><circle cx="41" cy="41" r="38"/></svg>';
    return '<svg class="face face--' + level + '" viewBox="0 0 82 82" aria-hidden="true"><circle cx="41" cy="41" r="38"/>' +
      '<line x1="30" y1="27" x2="30" y2="40"/><line x1="52" y1="27" x2="52" y2="40"/>' + MOUTHS[level] + '</svg>';
  }

  BW.faceSvg = faceSvg;

  function paintFaces() {
    var shown = ev.preview != null ? ev.preview : ev.value;
    var isPreview = ev.preview != null && ev.preview !== ev.value;
    Array.prototype.forEach.call($('eval-faces').children, function (b, i) {
      var k = i + 1;
      b.innerHTML = faceSvg(shown && k <= shown ? shown : 0);
      b.classList.toggle('is-preview', isPreview);
      b.setAttribute('aria-checked', String(ev.value === k));
      b.tabIndex = (ev.value ? ev.value === k : k === 1) ? 0 : -1;
    });
    $('eval-btn').disabled = ev.value == null || ev.busy;
  }

  function choose(k, focus) {
    if (ev.busy) return;
    ev.value = k; ev.preview = null;
    paintFaces();
    if (focus) $('eval-faces').children[k - 1].focus();
  }

  function buildFaces() {
    var host = $('eval-faces');
    host.replaceChildren();
    FACE_LABELS.forEach(function (label, i) {
      var k = i + 1;
      var b = el('button', { type: 'button', class: 'face-btn', role: 'radio', 'aria-label': k + ' = ' + label });
      b.addEventListener('click', function () { choose(k); });
      b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch' && !ev.busy) { ev.preview = k; paintFaces(); } });
      host.append(b);
    });
    host.onpointerleave = function () { ev.preview = null; paintFaces(); };
    host.onkeydown = function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var cur = ev.value || (d > 0 ? 0 : 6);
      choose(Math.min(5, Math.max(1, cur + d)), true);
    };
  }

  function alignEvalButton() {
    var card = $('eval-btn').offsetParent, t = $('eval-end-r-text');
    if (!card || !t.offsetWidth) return;
    var x = 0, n = t;
    while (n && n !== card) { x += n.offsetLeft; n = n.offsetParent; }
    if (n !== card) return;
    card.style.setProperty('--btn-right', Math.round(card.clientWidth - (x + t.offsetWidth)) + 'px');
  }

  function showEvalScreen() {
    var cfg = EVAL[ev.who];
    ev.value = null; ev.preview = null; ev.busy = false;
    $('eval-q').innerHTML = cfg.q[ev.screen];
    var btn = $('eval-btn');
    btn.textContent = ev.screen === 0 ? 'Continue' : 'Save';
    btn.classList.remove('is-saving');
    paintFaces();
  }

  function evalNext() {
    if (ev.value == null || ev.busy) return;
    var cfg = EVAL[ev.who];
    BW.session.scores[ev.who][ev.screen === 0 ? 'drawing' : 'chat'] = ev.value;

    if (ev.screen === 0) {
      ev.busy = true; ev.screen = 1;
      var body = $('eval-body');
      if (BW.reducedMotion()) { showEvalScreen(); return; }
      $('eval-btn').disabled = true;
      body.classList.add('is-out');
      setTimeout(function () {
        showEvalScreen();
        body.classList.remove('is-out');
        body.classList.add('is-in');
        void body.offsetWidth;
        body.classList.remove('is-in');
      }, 300);
      return;
    }

    ev.busy = true;
    paintFaces();
    $('eval-btn').classList.add('is-saving');
    setTimeout(function () {
      if (BW.current() === 'eval') BW.show('guide', { step: cfg.next });
    }, BW.CFG.SAVE_MS);
  }

  BW.views.eval = {
    enter: function (params) {
      ev.who = params.who === 'child' ? 'child' : 'parent';
      ev.screen = 0;
      BW.setDigit(EVAL[ev.who].digit);
      $('eval-body').classList.remove('is-out', 'is-in');
      buildFaces();
      showEvalScreen();
      alignEvalButton();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignEvalButton);
    }
  };

  var finalFields = [];

  function buildFinal() {
    var rows = $('final-rows');
    rows.replaceChildren();
    finalFields = [];
    var first = field('Final note 1', false);
    finalFields.push(first);
    rows.append(el('div', { class: 'row' }, [first]));
    [2, 3].forEach(function (n) {
      var row = el('div', { class: 'row is-add' });
      row.append(addButton('Add another note', function () {
        var f = field('Final note ' + n, false);
        finalFields.push(f);
        row.classList.remove('is-add');
        row.replaceChildren(f);
        f.focus();
      }));
      rows.append(row);
    });
  }

  BW.views.final = {
    enter: function () { BW.setDigit(7); buildFinal(); finalFields[0].focus(); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    $('notes-save').addEventListener('click', saveNotes);
    $('more-batch').addEventListener('click', changeBatch);
    $('more-continue').addEventListener('click', function () { BW.show('guide', { step: 5 }); });
    $('eval-btn').addEventListener('click', evalNext);
    $('final-done').addEventListener('click', function () {
      BW.session.finalNotes = finalFields
        .map(function (f) { return f.value.trim(); })
        .filter(function (t) { return t !== ''; });
      BW.finishSession();
    });
  });
})(window);
