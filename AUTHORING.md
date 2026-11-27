# Authoring guide: Photon to Pixel

An offline, zero-to-hero interactive course on camera physics, built around the Sony α6700 + Sigma 18–50mm F2.8.
The reader has **no physics or photography background**. Nothing is assumed. Every term is defined the first time it appears.

## Hard rules
1. **Offline only.** No CDN, no Google Fonts, no network fetches. Load only `../assets/*`. Classic `<script src>`; no ES modules (they fail on file://).
2. **Impersonal.** Say "the subject", "a person", "you" (the reader). Never her/his/girlfriend/"our camera". The gear can be named.
3. **Correct.** Use the constants and functions in `assets/optics.js` (GEAR, SENSOR, imgDist, dof, autoExposure, ...). If you state a new fact (spec, standard, number), verify it with WebSearch first. If it can't be verified, leave it out or label it "approx" or "illustrative". Physics must be right; simplifications must be stated as simplifications.
4. **Explain before formula.** Order: plain-language intuition → picture/instrument → formula (KaTeX) → worked example with real numbers.
5. **Every section has an instrument** (canvas + controls + live readouts), not just text. Prefer direct manipulation (drag on canvas via `draggable`) plus sliders. Animate state changes with `tween`/`animateValue`. No `alert`/`confirm`.
6. **Theme-aware.** Colours on canvas come from `tok('--ink')`, `tok('--muted')`, `tok('--line')`, `tok('--accent')`, `tok('--ray')`, `tok('--rose')`, `tok('--ok')`, `tok('--warn')`, `tok('--bad')`, `tok('--panel')`. Literal colours only for "photographic" content (scene pixels, lamp glow). Register every draw function with `onRedraw(fn)` (it also runs it once).
7. **Writing:** short, direct sentences; active voice; no em-dash asides, no "not X but Y" framing, no hype, no emoji.
8. Must pass `tests/check.sh <your-file>.html` (no JS errors). Then **look at the screenshot** in `tests/shots/` and fix overlaps, clipped text, or empty canvases. Extend `tests/optics.test.js` if you add pure physics functions to optics.js (append only; don't change existing functions' behaviour; coordinate by adding new functions at the end of optics.js before the `module.exports` line and adding them to the export list).

## Page skeleton (copy `chapters/_template.html`)
- `<body data-chapter="N">`; header `.ch` with eyebrow, h1, `.lede`, and `.goals` (You'll learn / You need: links to earlier chapters / Takes ~N min).
- `<main>` with `section.block` per topic: `h2`, `.story` paragraphs, `.math` block with `$$...$$`, `.sim` (canvas + `.controls` + `.readout` + `.caption`), `.try` ("Try this:"), optional `.camera` ("Try on your camera:"), optional `details` deep-dive.
- A `section.block` "Check yourself" with 3–5 `.quiz` items (`button[data-ok]` = correct; every button has `data-why`).
- A `section.block.takeaways` with 3–6 bullet takeaways.
- Scripts at end: `../assets/katex/katex.min.js`, `../assets/katex/auto-render.min.js`, `../assets/optics.js`, `../assets/core.js`, (`../assets/scene.js` if you need the street scene), then the chapter's inline script, ending with `initChapter();`.

## core.js API (read assets/core.js for details)
`$ $$ tok clamp` · `fmtM fmtT fmtUm fmtStops setV(id,text,cls) out(id,text)` · `logMap(min,max)` `distMap` (0.15–30 m) · `bind(ids, fn)` ·
`prep(canvasId) → {ctx,W,H}` (clears with --panel) · `canvasXY` `draggable(id, (x,y)=>{})` · `dot line arrow text lensShape polygon` ·
`rng(seed)` `LIN` (sRGB→linear LUT) `toSRGB` · `glide animateValue tween` · `onRedraw(fn)` · `initChapter()`.
scene.js: `SCENE.c` (1400×940 dusk street), `sceneCrop(f)`, `drawPerson(ctx,cx,cy,scale)`.

Canvas: `<canvas id="x" data-w="880" data-h="300" style="aspect-ratio:880/300">`. Draw in those logical units. Keep text ≥ 12px logical. For pixel-processing previews use a fixed-size canvas with real width/height and `putImageData`.
