/*
 * Seeded random numbers and random selection.
 * Core file: no DOM access. Loaded with a plain <script> tag (no ES modules),
 * so the page also works when index.html is opened by double-click.
 */
(function (root) {
  'use strict';

  const core = (root.SketchCore = root.SketchCore || {});

  function createRandomGenerator(seed) {
    let value = seed >>> 0;

    return function random() {
      value = (value + 0x6D2B79F5) | 0;
      let next = Math.imul(value ^ (value >>> 15), 1 | value);
      next ^= next + Math.imul(next ^ (next >>> 7), 61 | next);
      return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createSeed() {
    const values = new Uint32Array(1);
    (root.crypto || globalThis.crypto).getRandomValues(values);
    return values[0];
  }

  // Fisher-Yates shuffle, then take the first `count` entries.
  function selectRandomImages(entries, count = 4, random = Math.random) {
    const shuffled = [...entries];

    for (let index = shuffled.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled.slice(0, count);
  }

  core.createRandomGenerator = createRandomGenerator;
  core.createSeed = createSeed;
  core.selectRandomImages = selectRandomImages;
})(typeof window !== 'undefined' ? window : globalThis);
