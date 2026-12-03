(function (root) {
  'use strict';

  var BW = root.BW, HAND = root.BW_HAND || { brushes: [], frames: [] };
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function hash(text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return h;
  }

  var CENTROID = [];
  function centroid(v) {
    if (CENTROID[v]) return CENTROID[v];
    var off = [0, 0];
    try {
      var c = document.createElement('canvas'); c.width = 300; c.height = 100;
      var x = c.getContext('2d'); x.fill(new Path2D(HAND.brushes[v]));
      var a = x.getImageData(0, 0, 300, 100).data, sx = 0, sy = 0, n = 0;
      for (var i = 0; i < 30000; i++) if (a[i * 4 + 3] > 127) { sx += i % 300; sy += (i / 300) | 0; n++; }
      if (n) off = [sx / n / 300 - 0.5, sy / n / 100 - 0.5];
    } catch (e) { }
    return (CENTROID[v] = off);
  }

  function decorateButton(btn) {
    if (!HAND.brushes.length || btn.querySelector(':scope > .brush')) return;
    var n = HAND.brushes.length, v;
    if (btn.hasAttribute('data-v')) v = Number(btn.getAttribute('data-v')) % n;
    else {
      v = hash(btn.textContent.trim()) % n;
      var prev = btn.previousElementSibling;
      if (prev && prev.classList.contains('btn') && prev.getAttribute('data-brush') === String(v)) v = (v + 1) % n;
    }
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'brush');
    svg.setAttribute('viewBox', '0 0 300 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    ['brush-fill', 'brush-line'].forEach(function (cls) {
      var path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('class', cls);
      path.setAttribute('d', HAND.brushes[v]);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.appendChild(path);
    });
    var off = centroid(v);
    svg.style.translate = (-off[0] * 100).toFixed(2) + '% calc(' + (-off[1] * 100).toFixed(2) + '% + 1px)';
    svg.addEventListener('animationend', function () { svg.classList.remove('is-inking'); });
    btn.insertBefore(svg, btn.firstChild);
    btn.setAttribute('data-brush', String(v));
    btn.classList.add('has-brush');
  }

  function decorateAll(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('.btn'), decorateButton);
  }

  BW.highlight = function (el, variant) {
    if (!HAND.brushes.length || el.querySelector(':scope > .hl')) return el;
    var v = variant != null ? variant : hash(el.textContent.trim()) % HAND.brushes.length;
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'hl');
    svg.setAttribute('viewBox', '0 0 300 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', HAND.brushes[v]);
    svg.appendChild(path);
    el.insertBefore(svg, el.firstChild);
    el.classList.add('has-hl');
    return el;
  };

  var images = [];
  HAND.frames.forEach(function (f, i) {
    var im = new Image();
    im.onload = function () { im._ready = true; redrawPending(); };
    im.src = f.src;
    images[i] = im;
  });

  var pending = [];
  function redrawPending() {
    var list = pending; pending = [];
    list.forEach(function (el) { drawFrame(el); });
  }

  function framePool() {
    var style = document.body.getAttribute('data-frame-style') || 'all';   // all | fine | rough
    var idx = [];
    HAND.frames.forEach(function (f, i) { if (style === 'all' || f.style === style) idx.push(i); });
    return idx.length ? idx : HAND.frames.map(function (f, i) { return i; });
  }

  function drawFrame(el) {
    var canvas = el._frameCanvas;
    if (!canvas || !HAND.frames.length) return;
    var pool = framePool();
    var fi = pool[Number(el.getAttribute('data-frame') || 0) % pool.length];
    var f = HAND.frames[fi], im = images[fi];
    if (!im._ready) { if (pending.indexOf(el) < 0) pending.push(el); return; }

    var w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    var px = 2;
    var line = parseFloat(getComputedStyle(el).getPropertyValue('--frame-width')) || 5;
    var k = line / f.t;
    canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var b = f.b, d = Math.min(b * k, w / 2, h / 2);
    var sx = [0, b, f.w - b], sw = [b, f.w - 2 * b, b];
    var sy = [0, b, f.h - b], sh = [b, f.h - 2 * b, b];
    var dx = [0, d, w - d], dw = [d, w - 2 * d, d];
    var dy = [0, d, h - d], dh = [d, h - 2 * d, d];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
      if (r === 1 && c === 1) continue;
      if (dw[c] <= 0 || dh[r] <= 0) continue;
      ctx.drawImage(im, sx[c], sy[r], sw[c], sh[r], dx[c], dy[r], dw[c], dh[r]);
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = getComputedStyle(canvas).color;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  BW.handFrame = function (el, key) {
    if (!el._frameCanvas) {
      var canvas = document.createElement('canvas');
      canvas.className = 'hand-frame';
      canvas.setAttribute('aria-hidden', 'true');
      el.appendChild(canvas);
      el._frameCanvas = canvas;
      el.classList.add('has-hand-frame');
    } else if (el._frameCanvas.parentNode !== el) {
      el.appendChild(el._frameCanvas);
    }
    if (key != null) el.setAttribute('data-frame', String(key));
    try { drawFrame(el); } catch (e) { }
  };

  BW.redrawFrames = function (scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('.has-hand-frame'), function (el) {
      try { drawFrame(el); } catch (e) { }
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    decorateAll();
    new MutationObserver(function (records) {
      records.forEach(function (rec) {
        if (rec.target.nodeType === 1 && rec.target.classList.contains('btn')) decorateButton(rec.target);
        Array.prototype.forEach.call(rec.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.classList.contains('btn')) decorateButton(n);
          else if (n.querySelector) decorateAll(n);
        });
      });
    }).observe(document.getElementById('stage'), { childList: true, subtree: true });

    new MutationObserver(function (records) {
      records.forEach(function (rec) {
        var b = rec.target;
        if (!b.classList || !b.classList.contains('btn')) return;
        var was = rec.attributeName === 'disabled' ? rec.oldValue !== null : rec.oldValue === 'true';
        var now = b.disabled || b.getAttribute('aria-disabled') === 'true';
        var svg = b.querySelector(':scope > .brush');
        if (was && !now && svg) svg.classList.add('is-inking');
      });
    }).observe(document.getElementById('stage'), { attributes: true, attributeOldValue: true, attributeFilter: ['disabled', 'aria-disabled'], subtree: true });

    new MutationObserver(function () { BW.redrawFrames(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    Array.prototype.forEach.call(document.querySelectorAll('.entry'), function (e) { BW.highlight(e); });
  });
})(window);
