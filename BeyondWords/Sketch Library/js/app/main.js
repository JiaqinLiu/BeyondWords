/*
 * Page wiring: reads the form, runs the core rules, builds the result cards and the preview window.
 * UI file: change layout behaviour here, not in the core rules.
 */
(function () {
  'use strict';

  const core = window.SketchCore;
  const app = window.SketchApp;
  const $ = (id) => document.getElementById(id);

  let library = [];
  let results = [];

  function readSettings() {
    return {
      paper: $('paper').value.split(',').map(Number),
      pixelsPerMm: $('ppm').value,
      margin: $('margin').value
    };
  }

  async function loadLibrary() {
    try {
      const { entries, source } = await app.loadLibraryEntries();
      library = entries;

      if (library.length < 4) {
        throw new Error(
          `At least 4 PNG or JPG files are required. Found ${library.length}. Add images directly inside the sketches folder.`
        );
      }

      $('libraryStatus').textContent =
        `Library ready · ${library.length} image files found (${source === 'embedded' ? 'embedded library' : 'sketches folder'}).`;
      $('libraryStatus').classList.remove('error');
      $('generate').disabled = false;
    } catch (error) {
      $('libraryStatus').textContent = `Unable to load the sketch library: ${error.message}`;
      $('libraryStatus').classList.add('error');
      $('generate').disabled = true;
      console.error(error);
    }
  }

  function openPreview(item) {
    const modal = $('previewModal');
    const canvas = $('previewCanvas');

    $('previewLabel').textContent = item.sketch.shortName;
    core.drawPage(
      canvas,
      item.sketch,
      item.config,
      item.placement,
      Math.min(4, Math.max(2, window.devicePixelRatio || 1))
    );
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closePreview() {
    const modal = $('previewModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function createResultCard(item, index) {
    const { sketch, config, placement } = item;
    const element = document.createElement('article');
    element.className = 'tile';

    const title = document.createElement('h3');
    title.textContent = `${index + 1}. ${sketch.shortName}`;

    const canvas = document.createElement('canvas');
    const paper = document.createElement('div');
    paper.className = 'paper';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'button');
    canvas.setAttribute('aria-label', `Open large preview of ${sketch.shortName}`);
    paper.append(canvas);

    core.drawPage(canvas, sketch, config, placement, 1.7);
    canvas.addEventListener('click', () => openPreview(item));
    canvas.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openPreview(item);
      }
    });

    const metadata = document.createElement('div');
    metadata.className = 'metadata';
    metadata.textContent =
      `Rotation ${placement.angle}° (${placement.angleTier}) · ` +
      `${placement.flip ? 'Flipped horizontally' : 'Not flipped'} · ` +
      `Scale ${placement.scale.toFixed(3)}× · ` +
      `Center (${placement.centerX.toFixed(1)}, ${placement.centerY.toFixed(1)}) mm · ` +
      `Longest edge ${placement.longestMm.toFixed(1)} mm · ` +
      `Placement zone ${placement.zone}`;

    const hint = document.createElement('div');
    hint.className = 'preview-hint';
    hint.textContent = 'Click the preview to enlarge';

    element.append(title, paper, metadata, hint);
    return element;
  }

  async function generate() {
    if (library.length < 4) return;

    $('generate').disabled = true;
    $('results').replaceChildren();
    $('status').classList.remove('error');
    $('roundInfo').textContent = 'Generating...';

    try {
      const selected = core.selectRandomImages(library, 4);
      const seed = core.createSeed();
      const baseRandom = core.createRandomGenerator(seed);
      const generated = [];

      for (let index = 0; index < selected.length; index++) {
        $('status').textContent = `Generating ${index + 1} of 4 · ${selected[index].name}`;

        const sketch = await core.prepareSketch(selected[index]);
        const config = core.buildConfig(sketch, seed, readSettings());
        const random = core.createRandomGenerator(
          Math.floor(baseRandom() * 4294967296)
        );
        const placement = core.placeSketch(sketch, config, random);

        generated.push({ sketch, config, placement });
      }

      results = generated;
      $('results').replaceChildren(...generated.map(createResultCard));
      $('roundInfo').textContent =
        `4 randomly selected images · Seed ${seed} · ${new Date().toLocaleString()}`;
      $('status').textContent = 'Generation complete.';
    } catch (error) {
      $('status').textContent = error.message;
      $('status').classList.add('error');
      $('roundInfo').textContent = 'Generation failed';
      console.error(error);
    } finally {
      $('generate').disabled = library.length < 4;
    }
  }

  $('generate').addEventListener('click', generate);
  $('previewClose').addEventListener('click', closePreview);
  $('previewModal').addEventListener('click', (event) => {
    if (event.target === $('previewModal')) closePreview();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePreview();
  });

  loadLibrary();
})();
