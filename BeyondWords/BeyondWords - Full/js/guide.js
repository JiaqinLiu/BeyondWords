(function (root) {
  'use strict';

  var BW = root.BW, $ = BW.$, el = BW.el;

  var STEPS = {
    1: { title: 'Get Prepared:<br>Print the Cards', illus: 'guide-illus-1.png',
         buttons: [{ label: 'Generate', go: function () { BW.show('sketch'); }, auto: true }] },
    2: { title: 'Invite,<br>&amp; Choose', illus: 'guide-illus-2.png',
         buttons: [{ label: 'Continue', go: function () { BW.show('guide', { step: 3 }); } }] },
    3: { title: 'Draw, Observe,<br>&amp; Write down Notes', illus: 'guide-illus-3.png',
         buttons: [{ label: 'Start Notetaking', long: true, go: function () { BW.show('notes'); }, auto: true }],
         after: [{ label: 'Drawing &amp; Notes Done', long: true, nudge: true, go: function () { BW.show('guide', { step: 4 }); } }] },
    4: { title: 'Share,<br>&amp; Chat', illus: 'guide-illus-4.png', linger: true,
         buttons: [{ label: 'More Questions', long: true, go: function () { BW.show('more'); } },
                   { label: 'Continue', main: true, go: function () { BW.show('guide', { step: 5 }); } }] },
    5: { title: 'For parents:<br>“I think today my child was…”', illus: 'guide-illus-56.png', opacity: 0.3,
         buttons: [{ label: 'Evaluate', go: function () { BW.show('eval', { who: 'parent' }); }, auto: true }] },
    6: { title: 'Now for child:<br>“I felt…”', illus: 'guide-illus-56.png', opacity: 0.6,
         buttons: [{ label: 'Evaluate', go: function () { BW.show('eval', { who: 'child' }); }, auto: true }] },
    7: { title: 'Final Notes,<br>before Wrap Up', illus: 'guide-illus-7.png',
         buttons: [{ label: 'Final Note', go: function () { BW.show('final'); } },
                   { label: 'Done', go: function () { BW.finishSession(); } }] }
  };

  var autoTimer = 0, nudgeTimer = 0;

  function renderDots(step) {
    var dots = $('guide-dots');
    dots.replaceChildren();
    dots.setAttribute('aria-label', 'Step ' + step + ' of 7');
    for (var i = 1; i <= 7; i++) {
      dots.append(el('li', { class: i < step ? 'is-done' : i === step ? 'is-now' : '' }));
    }
  }

  function enter(params) {
    var step = params.step || 1;
    var cfg = STEPS[step];
    var returning = !!params.returning && !!cfg.after;
    var defs = returning ? cfg.after : cfg.buttons;

    BW.setDigit(step);
    $('guide-title').innerHTML = cfg.title;
    var img = $('guide-illus');
    img.src = 'assets/guide/' + cfg.illus;
    img.style.setProperty('--illus-opacity', String(cfg.opacity || 0.5));
    renderDots(step);

    var actions = $('guide-actions');
    actions.replaceChildren();
    var buttons = defs.map(function (def) {
      var b = el('button', { type: 'button', class: 'btn' + (def.long ? ' btn--long' : ''), html: def.label });
      b.disabled = true;
      b.addEventListener('click', function () { clearTimeout(autoTimer); clearTimeout(nudgeTimer); b.classList.remove('is-breathing'); def.go(); });
      actions.append(b);
      return b;
    });

    function unlock() {
      buttons.forEach(function (b) { b.disabled = false; });
      clearTimeout(nudgeTimer);
      defs.forEach(function (d, i) {
        if (!d.nudge) return;
        nudgeTimer = setTimeout(function () {
          if (BW.current() === 'guide') buttons[i].classList.add('is-breathing');
        }, BW.CFG.NUDGE_MS);
      });
      var auto = defs.filter(function (d) { return d.auto; })[0];
      if (auto) {
        autoTimer = setTimeout(function () {
          if (BW.current() === 'guide') auto.go();
        }, BW.CFG.AUTO_OPEN_MS);
      }
      if (cfg.linger) {
        var main = buttons[defs.map(function (d) { return !!d.main; }).indexOf(true)] || buttons[buttons.length - 1];
        BW.linger.start(main);
      }
    }

    if (returning) { unlock(); return; }
    BW.voice.play(step, unlock);
  }

  BW.views.guide = {
    enter: enter,
    leave: function () { clearTimeout(autoTimer); clearTimeout(nudgeTimer); }
  };
})(window);
