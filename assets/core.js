// Shared UI engine for every chapter page. Classic script (works from file://). Load after optics.js.

// Record runtime errors on <html data-errors> so tests/check.sh can catch them headlessly.
addEventListener('error', e => { const d = document.documentElement; d.dataset.errors = (d.dataset.errors || '') + ' | ' + e.message; });

const CHAPTERS = [
  { n: 1,  file: '01-light.html',       part: 'Light',        title: 'Light & photons' },
  { n: 2,  file: '02-refraction.html',  part: 'Light',        title: 'Bending light' },
  { n: 3,  file: '03-image.html',       part: 'Light',        title: 'Making an image' },
  { n: 4,  file: '04-thin-lens.html',   part: 'Light',        title: 'The thin lens' },
  { n: 5,  file: '05-focal-length.html',part: 'The lens',     title: 'Focal length & perspective' },
  { n: 6,  file: '06-focus.html',       part: 'The lens',     title: 'Focus & depth of field' },
  { n: 7,  file: '07-aperture.html',    part: 'The lens',     title: 'Aperture, bokeh & diffraction' },
  { n: 8,  file: '08-real-lenses.html', part: 'The lens',     title: 'Real lenses: flaws & fixes' },
  { n: 9,  file: '09-sensor.html',      part: 'The sensor',   title: 'Photons to electrons' },
  { n: 10, file: '10-colour.html',      part: 'The sensor',   title: 'Colour & white balance' },
  { n: 11, file: '11-shutter.html',     part: 'The sensor',   title: 'Shutter, motion & stabilisation' },
  { n: 12, file: '12-signal.html',      part: 'The sensor',   title: 'From signal to file' },
  { n: 13, file: '13-exposure.html',    part: 'The camera',   title: 'Exposure' },
  { n: 14, file: '14-autofocus.html',   part: 'The camera',   title: 'Autofocus' },
  { n: 15, file: '15-simulator.html',   part: 'Putting it together', title: 'Take the shot' },
  { n: 16, file: '16-field-guide.html', part: 'Putting it together', title: 'Field guide' },
];

const $ = id => document.getElementById(id);
const $$ = sel => [...document.querySelectorAll(sel)];
const tok = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- formatting ----------
const fmtM = m => !isFinite(m) ? '∞' : m < 1 ? `${Math.round(m * 100)} cm` : `${m.toFixed(m < 10 ? 2 : 1)} m`;
const fmtT = t => t >= 0.4 ? `${t < 10 ? t.toFixed(1) : Math.round(t)} s` : `1/${Math.round(1 / t)} s`;
const fmtUm = mm => mm < 1 ? `${(mm * 1000).toFixed(mm < 0.01 ? 1 : 0)} µm` : `${mm.toFixed(2)} mm`;
const fmtStops = s => `${s >= 0 ? '+' : '−'}${Math.abs(s).toFixed(1)} stops`;
function setV(id, text, cls) { const e = $(id); e.textContent = text; e.className = 'v' + (cls ? ' ' + cls : ''); }
function out(id, text) { $(id).textContent = text; }

// Log-scale slider (0..1000) ↔ value
function logMap(min, max) {
  return { val: v => min * Math.pow(max / min, v / 1000), pos: x => 1000 * Math.log(x / min) / Math.log(max / min) };
}
const distMap = logMap(0.15, 30);   // metres, used by distance sliders

function bind(ids, fn) { [].concat(ids).forEach(id => { $(id).addEventListener('input', fn); $(id).addEventListener('change', fn); }); }

// ---------- canvas ----------
// <canvas id="x" data-w="880" data-h="300" style="aspect-ratio:880/300"> — draw in logical units W×H.
function prep(id) {
  const c = $(id), W = +c.dataset.w, H = +c.dataset.h, dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]);
  ctx.fillStyle = tok('--panel'); ctx.fillRect(0, 0, W, H);
  ctx.font = '12px ui-monospace, Menlo, monospace'; ctx.textBaseline = 'alphabetic';
  return { ctx, W, H };
}
// Map a pointer event on a prepped canvas to logical coords.
function canvasXY(ev, id) { const c = $(id), r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * (+c.dataset.w) / r.width, (ev.clientY - r.top) * (+c.dataset.h) / r.height]; }
// Drag helper: onDrag(x, y) in logical coords.
function draggable(id, onDrag) {
  const c = $(id); let down = false;
  c.style.touchAction = 'none'; c.style.cursor = 'grab';
  c.addEventListener('pointerdown', e => { down = true; c.setPointerCapture(e.pointerId); onDrag(...canvasXY(e, id)); });
  c.addEventListener('pointermove', e => { if (down) onDrag(...canvasXY(e, id)); });
  c.addEventListener('pointerup', () => down = false);
}
const dot = (ctx, x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
function text(ctx, s, x, y, col, align = 'left', font) { if (font) ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(s, x, y); ctx.textAlign = 'left'; }
function line(ctx, pts, col, w = 1.5, dash) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []);
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.setLineDash([]);
}
function arrow(ctx, x1, y1, x2, y2, col, w = 1.5) {
  line(ctx, [[x1, y1], [x2, y2]], col, w);
  const a = Math.atan2(y2 - y1, x2 - x1), h = 8;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - h * Math.cos(a - 0.4), y2 - h * Math.sin(a - 0.4)); ctx.lineTo(x2 - h * Math.cos(a + 0.4), y2 - h * Math.sin(a + 0.4)); ctx.fill();
}
function lensShape(ctx, x, y, h, w = 14) {
  ctx.fillStyle = tok('--ray') + '22'; ctx.strokeStyle = tok('--ray'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
}
function polygon(ctx, x, y, r, n, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; i ? ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) : ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); }
  ctx.closePath();
}
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
// sRGB ↔ linear light (gamma 2.2 approximation)
const LIN = new Float32Array(256).map((_, i) => Math.pow(i / 255, 2.2));
const toSRGB = v => 255 * Math.pow(clamp(v, 0, 1), 1 / 2.2);

// ---------- animation ----------
function glide(from, to, n = 14) { return Array.from({ length: n }, (_, i) => from + (to - from) * (1 - Math.pow(1 - (i + 1) / n, 3))); }
// Steps an input's value along path, redrawing each step. Respects reduced motion.
function animateValue(id, path, ms, draw, done) {
  if (reduceMotion || !path.length) { if (path.length) $(id).value = path[path.length - 1]; draw(); done && done(); return; }
  let i = 0;
  const tick = () => { $(id).value = path[i++]; draw(); if (i < path.length) setTimeout(tick, ms); else done && done(); };
  tick();
}

// Smoothly tween a numeric state object toward target values, calling draw each frame.
// const st = {x: 0}; tween(st, {x: 10}, 400, draw)
function tween(state, target, ms, draw, done) {
  const from = { ...state }, t0 = performance.now();
  if (reduceMotion) { Object.assign(state, target); draw(); done && done(); return; }
  const step = now => {
    const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    for (const key in target) state[key] = from[key] + (target[key] - from[key]) * e;
    draw();
    k < 1 ? requestAnimationFrame(step) : done && done();
  };
  requestAnimationFrame(step);
}

// ---------- redraw on theme / resize ----------
const _drawers = [];
function onRedraw(fn) { _drawers.push(fn); fn(); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => _drawers.forEach(f => f()));
let _rz; addEventListener('resize', () => { clearTimeout(_rz); _rz = setTimeout(() => _drawers.forEach(f => f()), 120); });

// ---------- quizzes ----------
// <div class="quiz"><p class="q">Question?</p>
//   <button data-why="Why this is wrong">Option</button>
//   <button data-ok data-why="Why this is right">Option</button>
// </div>
function initQuizzes() {
  $$('.quiz').forEach((qz, qi) => {
    const fb = document.createElement('p'); fb.className = 'feedback'; fb.setAttribute('aria-live', 'polite'); qz.appendChild(fb);
    qz.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const ok = b.hasAttribute('data-ok');
      qz.querySelectorAll('button').forEach(o => o.classList.remove('right', 'wrong'));
      b.classList.add(ok ? 'right' : 'wrong');
      fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
      fb.textContent = (ok ? 'Correct. ' : 'Not quite. ') + (b.dataset.why || '');
      if (ok) qz.dataset.solved = '1';
      _updateQuizScore();
    }));
  });
  _updateQuizScore();
}
function _updateQuizScore() {
  const all = $$('.quiz'), done = all.filter(q => q.dataset.solved).length, el = $('quiz-score');
  if (el) el.textContent = all.length ? `Quiz: ${done} / ${all.length} solved` : '';
}

// ---------- progress (per-browser convenience only) ----------
function _done() { try { return new Set(JSON.parse(localStorage.getItem('camcourse.done') || '[]')); } catch { return new Set(); } }
function _saveDone(s) { try { localStorage.setItem('camcourse.done', JSON.stringify([...s])); } catch {} }

// ---------- page chrome: top bar, pager, complete button ----------
function initChapter() {
  const n = +document.body.dataset.chapter, i = CHAPTERS.findIndex(c => c.n === n), ch = CHAPTERS[i];
  const bar = document.createElement('div'); bar.className = 'topbar';
  bar.innerHTML = `<a href="../index.html">← Course map</a><span>Part: ${ch.part} · Chapter ${n} of ${CHAPTERS.length}</span><span id="quiz-score"></span>`;
  document.body.prepend(bar);
  const pager = document.createElement('nav'); pager.className = 'pager'; pager.setAttribute('aria-label', 'Chapter navigation');
  const prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1];
  const done = _done();
  pager.innerHTML = `${prev ? `<a href="${prev.file}">← ${prev.n}. ${prev.title}</a>` : '<span></span>'}
    <button id="mark-done" aria-pressed="${done.has(n)}">${done.has(n) ? '✓ Chapter complete' : 'Mark chapter complete'}</button>
    ${next ? `<a href="${next.file}">${next.n}. ${next.title} →</a>` : '<a href="../index.html">Course map →</a>'}`;
  document.body.appendChild(pager);
  $('mark-done').addEventListener('click', () => {
    const s = _done(); s.has(n) ? s.delete(n) : s.add(n); _saveDone(s);
    $('mark-done').setAttribute('aria-pressed', s.has(n)); $('mark-done').textContent = s.has(n) ? '✓ Chapter complete' : 'Mark chapter complete';
  });
  initQuizzes();
  renderMath();
}
// KaTeX: $...$ inline, $$...$$ display, in any element (skips .eq pre-formatted blocks only if they contain no $).
function renderMath() {
  if (typeof renderMathInElement === 'function') renderMathInElement(document.body, {
    delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
}
function initIndex() {
  const done = _done(), list = $('chapter-list');
  let part = '';
  CHAPTERS.forEach(c => {
    if (c.part !== part) { part = c.part; const h = document.createElement('h3'); h.className = 'part'; h.textContent = part; list.appendChild(h); }
    const a = document.createElement('a'); a.href = 'chapters/' + c.file; a.className = 'chap-link' + (done.has(c.n) ? ' done' : '');
    a.innerHTML = `<span class="num">${String(c.n).padStart(2, '0')}</span><span class="t">${c.title}</span><span class="tick">${done.has(c.n) ? '✓' : ''}</span>`;
    list.appendChild(a);
  });
  const p = $('progress'); if (p) p.textContent = `${done.size} of ${CHAPTERS.length} chapters complete`;
}

if (typeof module !== 'undefined') module.exports = { CHAPTERS };
