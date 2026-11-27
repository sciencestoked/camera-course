// Procedural dusk street scene shared by chapters that need "a photo". Load after core.js.
// SCENE.c is an offscreen canvas; sceneCrop(f) gives the source rect for a given focal length (to-scale field of view).
const SCENE = (() => {
  const W = 1400, H = 940, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), r = rng(7), hz = 560;
  const g = x.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, '#1b2747'); g.addColorStop(0.65, '#5b4a6e'); g.addColorStop(1, '#e09a5a');
  x.fillStyle = g; x.fillRect(0, 0, W, hz);
  x.fillStyle = '#2a2a33'; x.fillRect(0, hz, W, H - hz);
  for (let bx = 0; bx < W;) {                                  // skyline with lit windows
    const bw = 60 + r() * 110, bh = 120 + r() * 300;
    x.fillStyle = `rgb(${30 + r() * 20},${32 + r() * 18},${48 + r() * 20})`; x.fillRect(bx, hz - bh, bw, bh);
    for (let wy = hz - bh + 12; wy < hz - 14; wy += 18) for (let wx = bx + 8; wx < bx + bw - 10; wx += 15)
      if (r() < 0.35) { x.fillStyle = r() < 0.7 ? '#f3c77a' : '#bfe0ff'; x.fillRect(wx, wy, 6, 8); }
    bx += bw + 2;
  }
  for (let i = 0; i < 9; i++) {                                // street lamps
    const lx = 40 + i * 165, top = hz - 150;
    x.fillStyle = '#15151a'; x.fillRect(lx - 3, top, 6, 250);
    const lg = x.createRadialGradient(lx, top, 0, lx, top, 40);
    lg.addColorStop(0, '#fff3d0'); lg.addColorStop(0.2, '#ffb54a'); lg.addColorStop(1, 'rgba(255,170,60,0)');
    x.fillStyle = lg; x.beginPath(); x.arc(lx, top, 40, 0, 7); x.fill();
  }
  x.strokeStyle = '#c9c9c0'; x.lineWidth = 4; x.setLineDash([40, 30]);
  x.beginPath(); x.moveTo(0, 820); x.lineTo(W, 820); x.stroke(); x.setLineDash([]);
  drawPerson(x, W / 2, hz + 140, 1);                            // a generic pedestrian, centre frame
  x.fillStyle = '#ffffff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.fillText('CAFÉ', 260, hz - 40);
  return { c, W, H, hz, tanHalf: 0.70 };   // scene width spans tan(θ) = ±0.70 (wider than 18 mm needs)
})();
// Generic person silhouette centred at (cx, cy) = torso centre; scale 1 ≈ 220 px tall.
function drawPerson(x, cx, cy, s) {
  x.fillStyle = '#4f5d75'; x.beginPath(); x.ellipse(cx, cy, 34 * s, 95 * s, 0, 0, 7); x.fill();
  x.fillStyle = '#c9a487'; x.beginPath(); x.arc(cx, cy - 118 * s, 26 * s, 0, 7); x.fill();
  x.fillStyle = '#2b2b30'; x.beginPath(); x.arc(cx, cy - 126 * s, 27 * s, Math.PI, 0); x.fill();
}
function sceneCrop(f) {
  const cw = SCENE.W * (SENSOR.w / (2 * f)) / SCENE.tanHalf, ch = cw * SENSOR.h / SENSOR.w;
  return [SCENE.W / 2 - cw / 2, SCENE.hz - ch * 0.45, cw, ch];
}
