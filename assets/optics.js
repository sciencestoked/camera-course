// Pure physics + verified gear numbers. No DOM. Lengths in mm unless named otherwise.
// Tested by tests/optics.test.js (node). Every chapter loads this first.

const GEAR = {
  body: {                     // Sony α6700 (ILCE-6700) — sony spec pages
    name: 'Sony α6700', sensorW: 23.3, sensorH: 15.5, pxW: 6192, pxH: 4128,
    pdafPoints: 759, mechMax: 1 / 4000, elecMax: 1 / 8000, slowest: 30,
    isoMin: 100, isoMax: 32000, isoExpMin: 50, isoExpMax: 102400,
    ibisStops: 5, flange: 18,  // E-mount flange focal distance
  },
  sigma: {                    // Sigma 18-50mm F2.8 DC DN | Contemporary (C021) — sigma-global spec page
    name: 'Sigma 18–50mm F2.8 DC DN', fMin: 18, fMax: 50, Nmin: 22, blades: 7,
    elements: 13, groups: 10, mfdWide: 121, mfdTele: 300,
    Nmax: () => 2.8,
  },
  kit1650: {                  // Sony E PZ 16-50mm F3.5-5.6 OSS — Sony aperture steps per focal length
    name: 'Sony E PZ 16–50mm F3.5–5.6 OSS', fMin: 16, fMax: 50,
    Nmax: f => f < 18 ? 3.5 : f < 23 ? 4 : f < 29 ? 4.5 : f < 35 ? 5 : 5.6,
  },
  kit55210: {                 // Sony E 55-210mm F4.5-6.3 OSS — only endpoints published; in-between is log-interpolated (approx)
    name: 'Sony E 55–210mm F4.5–6.3 OSS', fMin: 55, fMax: 210,
    Nmax: f => 4.5 * Math.pow(6.3 / 4.5, Math.log(f / 55) / Math.log(210 / 55)),
  },
  // α6400 Japan double-zoom kit ILCE-6400Y = kit1650 + kit55210
};
const SENSOR = { w: GEAR.body.sensorW, h: GEAR.body.sensorH, px: GEAR.body.sensorW / GEAR.body.pxW, diag: Math.hypot(23.3, 15.5) };
const FF = { w: 36, h: 24, diag: Math.hypot(36, 24) };
const COC = 0.02;            // APS-C circle of confusion (mm), common convention
const LAMBDA = 0.00055;      // green light, mm
const FSTOPS = [2.8, 4, 5.6, 8, 11, 16, 22];
const FSTOPS_THIRD = [2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22];
const SHUTTERS = [30, 15, 8, 4, 2, 1, 1/2, 1/4, 1/8, 1/15, 1/30, 1/60, 1/125, 1/250, 1/500, 1/1000, 1/2000, 1/4000, 1/8000];

const imgDist = (f, s) => f * s / (s - f);                       // thin lens: 1/f = 1/s + 1/v
const magnification = (f, s) => f / (s - f);
const fov = (dim, f) => 2 * Math.atan(dim / (2 * f)) * 180 / Math.PI;
const cropFactor = () => FF.diag / SENSOR.diag;                    // ≈1.55 (marketed as 1.5)
const pupil = (f, N) => f / N;
const stopsBetween = (N1, N2) => 2 * Math.log2(N2 / N1);           // light lost going N1 → N2
function blurDia(f, N, sFocus, sSubj) {                           // blur circle on sensor
  const v0 = imgDist(f, sFocus), v = imgDist(f, sSubj);
  return (f / N) * Math.abs(v - v0) / v;
}
function dof(f, N, s, c = COC) {
  const H = f * f / (N * c) + f;
  return { H, near: s * (H - f) / (H + s - 2 * f), far: s >= H ? Infinity : s * (H - f) / (H - s) };
}
const bgBlurInf = (f, N, s) => f * f / (N * (s - f));            // blur of a background at infinity
const airy = N => 2.44 * LAMBDA * N;                              // Airy disk diameter (mm)
const sigmaMfd = f => GEAR.sigma.mfdWide + (GEAR.sigma.mfdTele - GEAR.sigma.mfdWide) * (f - 18) / 32; // linear approx between published ends
const snell = (n1, n2, thetaDeg) => {                              // returns refracted angle in degrees, or null for total internal reflection
  const s = n1 / n2 * Math.sin(thetaDeg * Math.PI / 180);
  return Math.abs(s) > 1 ? null : Math.asin(s) * 180 / Math.PI;
};
const ev100 = (N, t) => Math.log2(N * N / t);                     // exposure value at ISO 100
function autoExposure(ev, N, comp, f) {
  // Aperture priority + Auto ISO with Min. SS "Standard" ≈ 1/(full-frame-equivalent focal length)
  const tMin = 1 / (1.5 * f);
  let t = N * N / Math.pow(2, ev - comp), iso = 100, err = 0;
  if (t > tMin) { iso = 100 * t / tMin; t = tMin; if (iso > GEAR.body.isoMax) { t *= iso / GEAR.body.isoMax; iso = GEAR.body.isoMax; } }
  if (t > GEAR.body.slowest) { err = -Math.log2(t / GEAR.body.slowest); t = GEAR.body.slowest; }
  if (t < GEAR.body.mechMax) { err = Math.log2(GEAR.body.mechMax / t); t = GEAR.body.mechMax; }
  return { t, iso, tMin, err };                                    // err > 0 overexposed (stops), < 0 under
}
function pdaf(f, N, sFocus, sSubj) {                               // half-pupil centroids are 0.424·D apart
  const v0 = imgDist(f, sFocus), v = imgDist(f, sSubj), b = 0.424 * f / N;
  return { dv: v - v0, shift: b * (v - v0) / v };
}
const shotSNR = electrons => Math.sqrt(electrons);
// Planck-ish colour temperature → approximate sRGB white point (Tanner Helland fit, 1000–40000 K). Returns [r,g,b] 0..255.
function kelvinRGB(K) {
  const t = K / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = x => Math.max(0, Math.min(255, x));
  return [c(r), c(g), c(b)];
}

if (typeof module !== 'undefined') module.exports = { GEAR, SENSOR, FF, COC, LAMBDA, FSTOPS, FSTOPS_THIRD, SHUTTERS, imgDist, magnification, fov, cropFactor, pupil, stopsBetween, blurDia, dof, bgBlurInf, airy, sigmaMfd, snell, ev100, autoExposure, pdaf, shotSNR, kelvinRGB };
