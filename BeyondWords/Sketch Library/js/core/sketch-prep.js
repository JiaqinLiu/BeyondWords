/*
 * Turns an image into the data the placement rules need:
 * ink mask -> convex hull, reference point (centre of the ink box), longest ink edge.
 * Browser only (uses <canvas>). Reads pixels, so the image must be same-origin:
 * a normal URL when served over http, or a data: URL when opened by double-click.
 */
(function (root) {
  'use strict';

  const core = (root.SketchCore = root.SketchCore || {});
  const MAX_SIDE = 1600;

  function loadImage(url, name) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Unable to read image: ${name}`));
      image.src = url;
    });
  }

  function analyzeImage(image, name) {
    const factor = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * factor));
    const height = Math.max(1, Math.round(image.naturalHeight * factor));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height);
    const pixels = imageData.data;
    const mask = new Uint8Array(width * height);
    let opaquePixels = 0;

    for (let index = 3; index < pixels.length; index += 4) {
      if (pixels[index] === 255) opaquePixels++;
    }

    // Fully opaque image: ink = dark pixels. Otherwise ink = any non-transparent pixel.
    const useLuminance = opaquePixels / (width * height) >= 0.995;
    let inkCount = 0;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixelIndex = y * width + x;
        const dataIndex = pixelIndex * 4;
        const luminance = Math.round(
          0.299 * pixels[dataIndex] +
          0.587 * pixels[dataIndex + 1] +
          0.114 * pixels[dataIndex + 2]
        );
        const isInk = useLuminance
          ? luminance < 128
          : pixels[dataIndex + 3] > 0;

        if (useLuminance) {
          pixels[dataIndex + 3] = isInk ? 255 : 0;
        }

        if (isInk) {
          mask[pixelIndex] = 1;
          inkCount++;
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x + 1);
          maxY = Math.max(maxY, y + 1);
        }
      }
    }

    if (inkCount === 0) {
      throw new Error(
        `No sketch pixels detected in ${name}. Use transparent artwork or dark lines on a white background.`
      );
    }

    if (useLuminance) {
      context.putImageData(imageData, 0, 0);
    }

    return {
      name,
      shortName: name,
      canvas,
      width,
      height,
      referenceX: (minX + maxX) / 2,
      referenceY: (minY + maxY) / 2,
      hull: core.createConvexHull(mask, width, height),
      inkCount,
      originalLongestPixels: Math.max(maxX - minX, maxY - minY),
      factor,
      useLuminance
    };
  }

  // entry = { name, url }
  async function prepareSketch(entry) {
    const image = await loadImage(entry.url, entry.name);
    return analyzeImage(image, entry.name);
  }

  core.loadImage = loadImage;
  core.analyzeImage = analyzeImage;
  core.prepareSketch = prepareSketch;
})(typeof window !== 'undefined' ? window : globalThis);
