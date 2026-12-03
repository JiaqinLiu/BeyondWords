/*
 * Placement rules v2 (the numbers come from the 67-response questionnaire).
 * Order of steps: flip -> rotation -> size -> position.
 * All tunable numbers live in RULES. Change them here, nowhere else.
 * Core file: no DOM access.
 */
(function (root) {
  'use strict';

  const core = (root.SketchCore = root.SketchCore || {});
  const { EPSILON } = core;

  const RULES = Object.freeze({
    // Flip
    FLIP_PROBABILITY: 0.5,

    // Rotation: acceptance probability by angle tier (rejection sampling)
    //   main     0-30, 150-210, 330-360  (upright)
    //   diagonal 30-60, 120-150, 210-240, 300-330
    //   side     60-120, 240-300         (lying on its side)
    ANGLE_PROBABILITY: Object.freeze({ main: 1, diagonal: 0.66, side: 0.33 }),

    // Size: smallest allowed scale = max(MIN_SCALE_FRACTION * largest scale,
    //                                    MIN_LONGEST_MM / original longest edge in mm)
    MIN_SCALE_FRACTION: 0.2,
    MIN_LONGEST_MM: 18,

    // Position: the centre zone is the middle half of the paper in x and y.
    // Centre and edge zones are always accepted; the corner zone is accepted with this probability.
    CENTER_ZONE_START: 0.25,
    CENTER_ZONE_END: 0.75,
    CORNER_PROBABILITY: 0.64,

    // Safety limits (they only stop endless loops)
    MAX_REJECTION_ATTEMPTS: 1000,
    MAX_PLACEMENT_ATTEMPTS: 100
  });

  function getAngleTier(angle) {
    if (angle < 30 || (angle >= 150 && angle < 210) || angle >= 330) {
      return 'main';
    }

    if (
      (angle >= 30 && angle < 60) ||
      (angle >= 120 && angle < 150) ||
      (angle >= 210 && angle < 240) ||
      (angle >= 300 && angle < 330)
    ) {
      return 'diagonal';
    }

    return 'side';
  }

  function chooseAngle(random) {
    for (let attempt = 1; attempt <= RULES.MAX_REJECTION_ATTEMPTS; attempt++) {
      const angle = Math.floor(random() * 360);
      const tier = getAngleTier(angle);

      if (random() < RULES.ANGLE_PROBABILITY[tier]) {
        return {
          angle,
          tier,
          rejectedAttempts: attempt - 1
        };
      }
    }

    throw new Error('Angle sampling exceeded 1,000 attempts.');
  }

  function choosePosition(random, config, width, height) {
    const minX = config.margin + width / 2;
    const maxX = config.width - config.margin - width / 2;
    const minY = config.margin + height / 2;
    const maxY = config.height - config.margin - height / 2;

    if (minX > maxX + EPSILON || minY > maxY + EPSILON) {
      throw new Error('The scaled sketch does not fit inside the safe paper area.');
    }

    for (let attempt = 1; attempt <= RULES.MAX_REJECTION_ATTEMPTS; attempt++) {
      const centerX = minX + random() * Math.max(0, maxX - minX);
      const centerY = minY + random() * Math.max(0, maxY - minY);
      const insideX =
        centerX >= RULES.CENTER_ZONE_START * config.width &&
        centerX <= RULES.CENTER_ZONE_END * config.width;
      const insideY =
        centerY >= RULES.CENTER_ZONE_START * config.height &&
        centerY <= RULES.CENTER_ZONE_END * config.height;
      const zone = insideX && insideY ? 'center' : insideX || insideY ? 'edge' : 'corner';
      const probability = zone === 'corner' ? RULES.CORNER_PROBABILITY : 1;

      if (random() < probability) {
        return {
          centerX,
          centerY,
          zone,
          rejectedAttempts: attempt - 1
        };
      }
    }

    throw new Error('Position sampling exceeded 1,000 attempts.');
  }

  core.RULES = RULES;
  core.getAngleTier = getAngleTier;
  core.chooseAngle = chooseAngle;
  core.choosePosition = choosePosition;
})(typeof window !== 'undefined' ? window : globalThis);
