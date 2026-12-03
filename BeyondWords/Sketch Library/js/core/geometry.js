/*
 * Geometry of a hull after flip + rotation, and the boundary check.
 * Core file: no DOM access.
 */
(function (root) {
  'use strict';

  const core = (root.SketchCore = root.SketchCore || {});
  const EPSILON = 1e-8;

  function getRawGeometry(sketch, flip, angle, pixelsPerMm) {
    const radians = angle * Math.PI / 180;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const flipFactor = flip ? -1 : 1;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const [x, y] of sketch.hull) {
      const localX = (x - sketch.referenceX) / pixelsPerMm * flipFactor;
      const localY = (y - sketch.referenceY) / pixelsPerMm;
      const rotatedX = localX * cosine - localY * sine;
      const rotatedY = localX * sine + localY * cosine;

      minX = Math.min(minX, rotatedX);
      maxX = Math.max(maxX, rotatedX);
      minY = Math.min(minY, rotatedY);
      maxY = Math.max(maxY, rotatedY);
    }

    return {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
      midpointX: (minX + maxX) / 2,
      midpointY: (minY + maxY) / 2
    };
  }

  function validatePlacement(placement, config, sketch) {
    const geometry = getRawGeometry(
      sketch,
      placement.flip,
      placement.angle,
      config.pixelsPerMm
    );
    const minX = placement.centerX + (geometry.minX - geometry.midpointX) * placement.scale;
    const maxX = placement.centerX + (geometry.maxX - geometry.midpointX) * placement.scale;
    const minY = placement.centerY + (geometry.minY - geometry.midpointY) * placement.scale;
    const maxY = placement.centerY + (geometry.maxY - geometry.midpointY) * placement.scale;

    return {
      minX,
      maxX,
      minY,
      maxY,
      valid:
        minX >= config.margin - EPSILON &&
        maxX <= config.width - config.margin + EPSILON &&
        minY >= config.margin - EPSILON &&
        maxY <= config.height - config.margin + EPSILON
    };
  }

  core.EPSILON = EPSILON;
  core.getRawGeometry = getRawGeometry;
  core.validatePlacement = validatePlacement;
})(typeof window !== 'undefined' ? window : globalThis);
