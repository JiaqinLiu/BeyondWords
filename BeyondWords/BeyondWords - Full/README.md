# BeyondWords

An interactive prototype for parent–child drawing sessions: print a set of sketch cards, draw together, take notes, and look back on past sessions.

## Open it

Open `BeyondWords.html` in a browser. It works by double-click (`file://`) and on any static host (e.g. GitHub Pages). No build step, no server, no network access needed. Nothing is saved to disk: a session you complete stays in memory until the page is reloaded.

## Folders

| Path | What it is |
|---|---|
| `BeyondWords.html` | All views (home, guide, Sketch Library, notes, History, Reflection, developer tools) |
| `css/` | App styles (`app.css`, `dev-beta.css` for developer mode and beta views, `paper.css`) |
| `design-system/` | Design tokens (two themes), components, and fonts with their licences |
| `js/` | App logic, one file per view |
| `js/sketch-core/` | Sketch placement engine (flip, rotation, scale, position). Do not change: Sketch Library output depends on it |
| `sketches/` | Sketch line art used for card printing, plus the generated `library-data.js` |
| `assets/samples/` | Sample drawings (`drawings/NN.*`) and their notes (`notes/NN.js`) shown in History and Reflection |
| `audio/` | Guide voice-over (female / male) |
| `tools/` | Build scripts (see below) |

## Updating content

**Sketches.** Add, remove or replace images in `sketches/`, then double-click `UPDATE_SKETCHES.bat` (Windows) or run `node tools/build-library.js`. This regenerates `sketches/library-data.js`, which lets the page open by double-click.

**Sample drawings and notes.** Put the drawing in `assets/samples/drawings/` and its notes in `assets/samples/notes/` with the same number (`58.jpg` + `58.js`), then raise `drawingCount` in `js/sample-data.js`. A notes file looks like this (every field is optional):

```
BW.entry(`
date: 2026-05-15 14:36
sketch: 09

notes:
- Yellow and black strokes, pressed hard into the bottom right.
- Lots of little red dots. | focus: the tiniest detail they add

afterwards:
- A hyacinth in bloom.

parent: drawing 3, chat 3
child: drawing 4, chat 4
`);
```

**Hand-drawn kit.** `tools/build-hand-kit.py` turns `assets/hand/hand-kit-source.png` into `js/bw-assets.js` (needs `opencv-python`, `numpy`, `pillow`).

## Developer mode

Press Shift + D, click the BeyondWords title on the home page 10 times, or open `BeyondWords.html?dev=1`. It adds the Workbench (Printer Check, Sketch & History Data) and the Beta views in Reflection. Click **Exit** in the top-right badge to leave.

Debug keys:

| Keys | Effect |
|---|---|
| Shift + → | Treat the current voice-over as finished |
| Shift + V | Switch voice female / male (from the next step) |
| Shift + F | Toggle "has a previous reflection focus" (before opening the notes page) |
| Shift + L | Jump to the next idle-reminder level (guide step 4 / More Questions) |
| Shift + D | Turn developer mode on / off |
| Shift + S | Cycle sample score sets in Reflection / History (developer mode) |

## Licences

Fonts in `design-system/fonts/` are under the SIL Open Font License / Apache License; see the licence files next to them. `js/vendor/d3-delaunay.min.js` is under the ISC License.
