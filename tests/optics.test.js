// node tests/optics.test.js — checks the physics engine against hand-computed values.
const A = require('assert');
const o = require('../assets/optics.js');
const near = (a, b, t, msg) => A.ok(Math.abs(a - b) <= t, `${msg || ''} ${a} vs ${b}`);

near(o.SENSOR.px * 1000, 3.763, 0.002, 'pixel pitch µm');
near(o.fov(23.3, 18), 65.8, 0.1, 'hfov 18');
near(o.fov(o.SENSOR.diag, 18), 75.7, 0.2, 'dfov 18 (Sigma: 76.5)');
near(o.fov(o.SENSOR.diag, 50), 31.3, 0.3, 'dfov 50 (Sigma: 31.7)');
near(o.cropFactor(), 1.55, 0.01, 'crop');
A.equal(o.blurDia(50, 2.8, 2000, 2000), 0);
let d = o.dof(50, 2.8, 2000); near(d.near, 1916, 3); near(d.far, 2091, 3);
d = o.dof(18, 8, 3000); A.equal(d.far, Infinity); near(d.near, 1213, 2, 'dof 18 f/8 3 m near');
near(o.bgBlurInf(50, 2.8, 2000), 0.458, 0.002);
near(o.airy(8) * 1000, 10.7, 0.1);
near(o.imgDist(50, 3000) - 50, 0.847, 0.01); near(o.imgDist(50, 300) - 50, 10, 0.01);
near(o.stopsBetween(2.8, 5.6), 2, 1e-9);
// kits
A.equal(o.GEAR.kit1650.Nmax(16), 3.5); A.equal(o.GEAR.kit1650.Nmax(18), 4); A.equal(o.GEAR.kit1650.Nmax(50), 5.6);
near(o.GEAR.kit55210.Nmax(55), 4.5, 1e-9); near(o.GEAR.kit55210.Nmax(210), 6.3, 1e-9);
near(o.pupil(210, 6.3), 33.3, 0.1, '55-210 pupil at 210');
// exposure: identity 2log2N + log2(1/t) − log2(ISO/100) = EV − comp − err
for (const [ev, N, c, f] of [[6, 2.8, 0, 35], [15, 2.8, 1, 18], [2, 22, -1, 50], [10, 5.6, 0.33, 24], [-3, 22, 0, 50]]) {
  const r = o.autoExposure(ev, N, c, f);
  near(2 * Math.log2(N) + Math.log2(1 / r.t) - Math.log2(r.iso / 100), ev - c - r.err, 1e-9, `exposure identity ${ev}`);
}
let e = o.autoExposure(15, 2.8, 0, 50); A.equal(e.iso, 100); A.ok(e.err > 0 && e.err < 0.1, 'sun f/2.8 over 1/4000');
e = o.autoExposure(2, 22, 0, 50); A.equal(e.iso, 32000);
near(o.ev100(16, 1 / 100), 14.6, 0.05, 'sunny 16');
// snell
near(o.snell(1, 1.5, 30), 19.47, 0.01); A.equal(o.snell(1.5, 1, 60), null);
// pdaf sign: subject closer than focus → image behind sensor → positive
A.ok(o.pdaf(50, 2.8, 3000, 1500).shift > 0 && o.pdaf(50, 2.8, 1500, 3000).shift < 0);
// kelvin: daylight ~ near white, tungsten warm
const k = o.kelvinRGB(6500); A.ok(k[0] > 240 && k[2] > 230); const w = o.kelvinRGB(3000); A.ok(w[0] > w[2]);
console.log('optics tests pass');
