# Sketch Library

Picks four sketches at random from the library and places each one on the paper with a random flip, rotation, size and position.

## Open

Double-click `Phase04 - Finalized Sketch Printer.html`. No terminal or server needed.

## Contents

```
Phase01 - Concept Preview.html            first prototype of the idea
Phase02 - Sampling Exploration.html       comparing ways to sample a sketch's outline for the boundary check
Phase03 - Test Bench.html                 runs 10,000 test placements of one sketch and exports the inspection results (.xlsx)
Phase04 - Finalized Sketch Printer.html   the printer

css/style.css                             printer styles
js/core/                                  placement logic (no DOM, can be tested or reused on its own)
  rules.js                                all probabilities and ratios (flip 50%, three angle bands, minimum size, centre zone, corners 64%)
  placement.js                            flip → rotate → size → position
  geometry.js                             boundary checks
  hull.js                                 convex hull
  random.js                               seeded random numbers, picking 4 sketches
  sketch-prep.js                          image loading and ink analysis (browser only)
js/render/draw.js                         drawing to canvas
js/app/library.js                         finds the sketch library (three ways, see below)
js/app/main.js                            interface (buttons, preview dialog)
sketches/                                 sketch images + manifest.json + library-data.js (generated)
tools/build-library.js                    run once after adding or removing sketches
tools/serve.js                            optional local server
```

## Adding or removing sketches

1. Put png / jpg files into, or take them out of, `sketches/`
2. Run `node tools/build-library.js`
3. Reload the page

The script warns about mistyped extensions (such as `07,png`), identical duplicate images, and file names with spaces or non-ASCII characters.

## Why it opens by double-click

Browsers do not let `file://` pages read files with fetch, so the images are packed into `sketches/library-data.js` as data URLs.

## Hosting on a website

Remove the `library-data.js` `<script>` line from `Phase04 - Finalized Sketch Printer.html`; the page then reads `sketches/manifest.json` and the image files instead.

## Notes

- `08.png` and `12.png` are identical, so that sketch is twice as likely to be picked.
- If an image export is added later: with the packed data URLs it works when opened by double-click; with real file paths over `file://`, the browser marks the canvas as tainted and blocks the export.
