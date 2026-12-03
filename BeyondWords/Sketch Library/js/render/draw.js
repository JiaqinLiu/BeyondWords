/*
 * Draws one page (paper + placed sketch + dashed safe-margin box) on a canvas.
 * Rendering file: change how pages look here, not in the core rules.
 */
(function (root) {
  'use strict';

  const core = (root.SketchCore = root.SketchCore || {});

  function drawPage(canvas, sketch, config, placement, pixelsPerMm = 2) {
    canvas.width = Math.round(config.width * pixelsPerMm);
    canvas.height = Math.round(config.height * pixelsPerMm);

    const context = canvas.getContext('2d');
    context.setTransform(pixelsPerMm, 0, 0, pixelsPerMm, 0, 0);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, config.width, config.height);
    context.save();

    const geometry = placement.geometry;
    context.translate(
      placement.centerX - geometry.midpointX * placement.scale,
      placement.centerY - geometry.midpointY * placement.scale
    );
    context.rotate(placement.angle * Math.PI / 180);
    context.scale((placement.flip ? -1 : 1) * placement.scale, placement.scale);
    context.drawImage(
      sketch.canvas,
      -sketch.referenceX / config.pixelsPerMm,
      -sketch.referenceY / config.pixelsPerMm,
      sketch.width / config.pixelsPerMm,
      sketch.height / config.pixelsPerMm
    );
    context.restore();
    context.strokeStyle = '#bd9e85';
    context.lineWidth = 0.3;
    context.setLineDash([2, 1.5]);
    context.strokeRect(
      config.margin,
      config.margin,
      config.width - 2 * config.margin,
      config.height - 2 * config.margin
    );
    context.setLineDash([]);
  }

  core.drawPage = drawPage;
})(typeof window !== 'undefined' ? window : globalThis);
