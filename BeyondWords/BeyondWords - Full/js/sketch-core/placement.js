/*
 * Placement of one sketch on one page (flip -> rotation -> size -> position),
 * plus the page configuration check.
 * Core file: no DOM access. The page itself reads the form fields and passes plain values in.
 */
(function (root) {
  'use strict';

  const core = (root.SketchCore = root.SketchCore || {});
  const { RULES, getRawGeometry, validatePlacement, chooseAngle, choosePosition } = core;

  /*
   * settings = { paper: [widthMm, heightMm], pixelsPerMm: number, margin: number }
   * pixelsPerMm refers to the ORIGINAL image; the page works on a downscaled copy,
   * so it is multiplied by sketch.factor.
   */
  function buildConfig(sketch, seed, settings) {
    const [paperWidth, paperHeight] = settings.paper.map(Number);
    const inputPixelsPerMm = Number(settings.pixelsPerMm);
    const margin = Number(settings.margin);

    if (!(inputPixelsPerMm > 0 && Number.isFinite(inputPixelsPerMm))) {
      throw new Error('Pixels per mm must be greater than 0.');
    }

    if (
      !(margin >= 0 && Number.isFinite(margin)) ||
      2 * margin >= Math.min(paperWidth, paperHeight)
    ) {
      throw new Error('The safe margin is invalid for the selected paper size.');
    }

    return {
      width: paperWidth,
      height: paperHeight,
      pixelsPerMm: inputPixelsPerMm * sketch.factor,
      margin,
      seed,
      inputPixelsPerMm
    };
  }

  function placeSketch(sketch, config, random) {
    let globalRestarts = 0;
    const warnings = [];

    for (let attempt = 0; attempt < RULES.MAX_PLACEMENT_ATTEMPTS; attempt++) {
      const flip = random() < RULES.FLIP_PROBABILITY;
      const angleChoice = chooseAngle(random);
      const geometry = getRawGeometry(
        sketch,
        flip,
        angleChoice.angle,
        config.pixelsPerMm
      );
      const maxScale = Math.min(
        (config.width - 2 * config.margin) / geometry.width,
        (config.height - 2 * config.margin) / geometry.height
      );
      const originalLongestMm = sketch.originalLongestPixels / config.pixelsPerMm;

      if (!(maxScale > 0) || !Number.isFinite(maxScale) || !(originalLongestMm > 0)) {
        throw new Error('Invalid image dimensions or safe area.');
      }

      const minScale = Math.max(
        RULES.MIN_SCALE_FRACTION * maxScale,
        RULES.MIN_LONGEST_MM / originalLongestMm
      );
      const minimumClamped = minScale > maxScale;
      const scale = minimumClamped
        ? maxScale
        : minScale + random() * (maxScale - minScale);

      if (minimumClamped) {
        warnings.push('The 18 mm minimum size cannot fit within the safe area. The maximum allowed scale was used.');
      }

      const position = choosePosition(
        random,
        config,
        geometry.width * scale,
        geometry.height * scale
      );

      const placement = {
        flip,
        angle: angleChoice.angle,
        angleTier: angleChoice.tier,
        scale,
        centerX: position.centerX,
        centerY: position.centerY,
        zone: position.zone,
        angleRejectedAttempts: angleChoice.rejectedAttempts,
        positionRejectedAttempts: position.rejectedAttempts,
        globalRestarts,
        warnings: [...warnings],
        geometry,
        minimumClamped,
        originalLongestMm
      };

      const bounds = validatePlacement(placement, config, sketch);

      if (bounds.valid) {
        placement.bounds = bounds;
        placement.longestMm = originalLongestMm * scale;
        placement.rotatedLongestMm = Math.max(geometry.width, geometry.height) * scale;
        return placement;
      }

      globalRestarts++;
      warnings.push('Placement exceeded the boundary; a new complete placement was sampled.');
    }

    throw new Error('Placement failed after 100 complete attempts.');
  }

  core.buildConfig = buildConfig;
  core.placeSketch = placeSketch;
})(typeof window !== 'undefined' ? window : globalThis);
