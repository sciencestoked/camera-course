# Photon to Pixel

An interactive, zero-to-hero course on how a camera works, built around the Sony α6700 and Sigma 18–50mm F2.8 DC DN. Sixteen chapters go from what light is to a full camera simulator. Every diagram runs the real physics with the real numbers of this gear.

**Open the course:** https://sciencestoked.github.io/camera-course/

Runs entirely in the browser with no build step. To use it offline, download the repo and open `index.html`.

Tests: `node tests/optics.test.js` (physics) and `tests/check.sh` (loads every page in headless Chrome and fails on any JS error).

Equations rendered with [KaTeX](https://katex.org) (MIT), bundled in `assets/katex`.
