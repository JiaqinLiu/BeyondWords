(function (root) {
  'use strict';
  var BW = root.BW, layer = null;

  function shuffle() {
    if (!layer) return;
    var rot = [0, 90, 180, 270][Math.floor(Math.random() * 4)] + (Math.random() - 0.5) * 12;
    var flip = Math.random() < 0.5 ? -1 : 1, s = 0.85 + Math.random() * 0.5;
    layer.style.transform = 'rotate(' + rot.toFixed(1) + 'deg) scale(' + (flip * s).toFixed(3) + ',' + s.toFixed(3) + ')';
    layer.style.backgroundPosition = Math.round(Math.random() * 1800) + 'px ' + Math.round(Math.random() * 1150) + 'px';
  }
  BW.shufflePaper = shuffle;

  var show = BW.show;
  BW.show = function (name, params) { var r = show.apply(this, arguments); shuffle(); return r; };

  document.addEventListener('DOMContentLoaded', function () {
    if (!root.BW_PAPER_TEXTURE) return;
    layer = document.createElement('div');
    layer.id = 'paper-tex';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.backgroundImage = 'url("' + root.BW_PAPER_TEXTURE + '")';
    var vp = document.getElementById('viewport'); vp.insertBefore(layer, vp.firstChild);
    shuffle();
  });
})(window);
