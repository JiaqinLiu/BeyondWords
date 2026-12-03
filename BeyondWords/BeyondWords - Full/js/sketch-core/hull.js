/*
 * Convex hull of the ink pixels (row extremes + monotone chain).
 * Core file: no DOM access.
 */
(function (root) {
  'use strict';

  const core = (root.SketchCore = root.SketchCore || {});

  function createConvexHull(mask, width, height) {
    const points = [];

    for (let y = 0; y < height; y++) {
      let left = -1;
      let right = -1;

      for (let x = 0; x < width; x++) {
        if (mask[y * width + x]) {
          if (left < 0) left = x;
          right = x;
        }
      }

      if (left >= 0) {
        points.push([left, y], [left, y + 1], [right + 1, y], [right + 1, y + 1]);
      }
    }

    points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const cross = (origin, a, b) =>
      (a[0] - origin[0]) * (b[1] - origin[1]) -
      (a[1] - origin[1]) * (b[0] - origin[0]);

    const lower = [];
    const upper = [];

    for (const point of points) {
      while (
        lower.length >= 2 &&
        cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0
      ) {
        lower.pop();
      }
      lower.push(point);
    }

    for (let index = points.length - 1; index >= 0; index--) {
      const point = points[index];

      while (
        upper.length >= 2 &&
        cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0
      ) {
        upper.pop();
      }
      upper.push(point);
    }

    lower.pop();
    upper.pop();
    return lower.concat(upper);
  }

  core.createConvexHull = createConvexHull;
})(typeof window !== 'undefined' ? window : globalThis);
