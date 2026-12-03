/*
 * Finds the sketch library. Three ways, tried in this order:
 *
 *  1. Embedded  : sketches/library-data.js (made by tools/build-library.js).
 *                 Works when index.html is opened by double-click. No server needed.
 *  2. API       : /api/sketches from tools/serve.js (optional local server).
 *  3. Manifest  : sketches/manifest.json, for static hosting such as GitHub Pages.
 *                 (For hosting, delete the library-data.js <script> line in index.html
 *                  so the site loads the normal image files instead of one big data file.)
 */
(function (root) {
  'use strict';

  const app = (root.SketchApp = root.SketchApp || {});

  const PROJECT_ROOT = new URL('./', window.location.href);
  const LIBRARY_FOLDER = new URL('sketches/', PROJECT_ROOT);
  const LIBRARY_MANIFEST = new URL('sketches/manifest.json', PROJECT_ROOT);
  const API_LIBRARY = new URL('api/sketches', PROJECT_ROOT);

  function isSupportedFilename(filename) {
    return typeof filename === 'string' && /\.(png|jpe?g)$/i.test(filename);
  }

  function cleanFilenames(names) {
    return names.filter((name) => {
      return isSupportedFilename(name) &&
        !name.includes('/') &&
        !name.includes('\\') &&
        name !== '.' &&
        name !== '..';
    });
  }

  async function getFilenamesOverHttp() {
    const apiResponse = await fetch(API_LIBRARY, { cache: 'no-store' });

    if (apiResponse.ok) {
      const apiData = await apiResponse.json();
      if (Array.isArray(apiData.files)) {
        return cleanFilenames(apiData.files);
      }
    }

    const manifestResponse = await fetch(LIBRARY_MANIFEST, { cache: 'no-store' });

    if (!manifestResponse.ok) {
      throw new Error(
        `Could not load sketches/manifest.json (${manifestResponse.status}).`
      );
    }

    const manifestData = await manifestResponse.json();
    const filenames = Array.isArray(manifestData) ? manifestData : manifestData.files;

    if (!Array.isArray(filenames)) {
      throw new Error('The manifest must contain a files array.');
    }

    const cleaned = cleanFilenames(filenames);
    const dropped = filenames.filter((name) => !cleaned.includes(name));

    if (dropped.length > 0) {
      console.warn('Ignored manifest entries (not .png/.jpg/.jpeg):', dropped);
    }

    return cleaned;
  }

  // Returns { entries: [{ name, shortName, url }], source: 'embedded' | 'http' }
  async function loadLibraryEntries() {
    const embedded = root.SKETCH_LIBRARY_EMBEDDED;

    if (Array.isArray(embedded) && embedded.length > 0) {
      return {
        source: 'embedded',
        entries: embedded.map((item) => ({
          name: item.name,
          shortName: item.name,
          url: item.src
        }))
      };
    }

    // Opened by double-click and no embedded data: browsers block fetch() here,
    // so do not even try; tell the user what to do.
    if (window.location.protocol === 'file:') {
      throw new Error(
        'No embedded library found (sketches/library-data.js is missing or empty). ' +
        'Run "node tools/build-library.js" once, then reopen this page.'
      );
    }

    const filenames = await getFilenamesOverHttp();

    return {
      source: 'http',
      entries: filenames.map((name) => ({
        name,
        shortName: name,
        url: new URL(name, LIBRARY_FOLDER).href
      }))
    };
  }

  app.loadLibraryEntries = loadLibraryEntries;
})(typeof window !== 'undefined' ? window : globalThis);
