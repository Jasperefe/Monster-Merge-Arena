// The arenas. Every arena is its own place: own ground shape, own painted floor, own scenery (small files made in the workshop).
import * as THREE from 'three';
import { BodyMat } from './cozy-core.js?v=20261222204852';

const TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixC = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
// How far a point is outside the fighting field (0 = inside). The field is always flat.
const field = (x, z, m = 0) => Math.hypot(Math.max(0, Math.abs(x) - 6.4 - m), Math.max(0, Math.abs(z) - 10 - m));

// ---------------------------------------------------------------- Floor painting: canvas covers 28 x 32 world units, middle = field middle
const PW = 28, PH = 32, PX = 40;
function painter() {
  const c = document.createElement('canvas'); c.width = PW * PX; c.height = PH * PX; const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.scale(PX, PX); g.lineCap = g.lineJoin = 'round'; return { c, g };
}
const blob = (g, x, y, r, R, n = 9, w = 0.18, sx = 1) => { g.beginPath(); const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = r * (1 - w + R() * w * 2); p.push([x + Math.cos(a) * q * sx, y + Math.sin(a) * q]); } for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? g.quadraticCurveTo(a[0], a[1], m[0], m[1]) : g.moveTo(m[0], m[1]); } g.closePath(); };
const T = 2.4; // one board square
// a metal plate with four screws
const PLATE = (g, x, y, w, h, c) => { g.fillStyle = '#39364a'; g.beginPath(); g.roundRect(x, y, w, h, 0.12); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x + 0.05, y + 0.05, w - 0.1, h - 0.1, 0.12); g.fill(); g.fillStyle = 'rgba(255,240,220,.16)'; g.beginPath(); g.roundRect(x + 0.12, y + 0.1, w - 0.24, h * 0.22, 0.08); g.fill(); for (const a of [0.22, w - 0.22]) for (const b of [0.22, h - 0.22]) { g.fillStyle = '#4a4458'; g.beginPath(); g.arc(x + a, y + b + 0.02, 0.09, 0, TAU); g.fill(); g.fillStyle = '#ffd88a'; g.beginPath(); g.arc(x + a, y + b, 0.075, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x + a - 0.02, y + b - 0.025, 0.025, 0, TAU); g.fill(); } };

const DEFS = {
  // ================================================================ 1. Village Garden
  meadow: {
    stream: (x) => -15.2 + Math.sin(x * 0.16) * 1.6 + x * 0.06,
    height(x, z) {
      const s = this.stream(x), d = Math.abs(z - s), hill = sm(14, 60, Math.hypot(x * 0.8, z + 4)) * (3.5 + noise(x * 0.05 + 9, z * 0.05) * 7) + (noise(x * 0.16, z * 0.16) - 0.5) * 0.9 * sm(1, 6, field(x, z));
      return hill * sm(1.2, 6, d) - (1 - sm(0.7, 1.7, d)) * 0.75;
    },
    color(x, z, y) {
      const n = noise(x * 0.22, z * 0.22) * 0.65 + noise(x * 0.9 + 5, z * 0.9) * 0.35, g = mixC(lin(0x7cc552), lin(0xa4dc68), n), d = Math.abs(z - this.stream(x));
      const p = Math.abs(z - Math.sin(x * 0.5) * 0.22); return mixC(mixC(lin(0xd9b98a), g, sm(1.0, 1.9, d)), lin(0xcfab72), (1 - sm(0.75, 1.25, p)) * sm(11, 13.5, Math.abs(x)) * 0.85);
    },
    paint(g, R) {
      // mown squares
      for (let i = -3; i <= 3; i++) for (let j = -5; j <= 5; j++) { if ((i + j) % 2) continue; g.fillStyle = 'rgba(255,255,190,.13)'; g.beginPath(); g.roundRect(i * T - T / 2 + 0.03, j * T - T / 2 + 0.03, T - 0.06, T - 0.06, 0.35); g.fill(); }
      for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(70,140,50,.16)' : 'rgba(225,250,150,.16)'; blob(g, (R() - 0.5) * 24, (R() - 0.5) * 29, 0.2 + R() * 0.7, R); g.fill(); }
      // garden path of flat stones across the middle, and up to the bridge
      const stones = []; for (let x = -13.6; x < 13.6; x += 0.92) for (const o of [-0.42, 0.42]) stones.push([x + R() * 0.25, o + Math.sin(x * 0.5) * 0.22 + (R() - 0.5) * 0.12, 0.42 + R() * 0.08]);
      for (let z = -15.8; z < -9.9; z += 0.86) for (const o of [-0.4, 0.42]) stones.push([o + (R() - 0.5) * 0.15, z + R() * 0.2, 0.4 + R() * 0.07]);
      g.fillStyle = 'rgba(196,158,104,.75)'; g.beginPath(); g.moveTo(-14, -0.95); for (let x = -14; x <= 14; x += 0.5) g.lineTo(x, -0.92 + Math.sin(x * 0.5) * 0.22 + Math.sin(x * 3.1) * 0.06); for (let x = 14; x >= -14; x -= 0.5) g.lineTo(x, 0.95 + Math.sin(x * 0.5) * 0.22 + Math.sin(x * 2.7) * 0.06); g.fill(); g.beginPath(); g.roundRect(-0.95, -16, 1.9, 6.2, 0.8); g.fill();
      for (const [x, y, r] of stones) { const c = ['#efe2c8', '#e2d2b4', '#f5ead6', '#d8c8b0'][(R() * 4) | 0], S = seeded((x * 999 + y * 77 + 5000) | 0); g.fillStyle = 'rgba(110,80,50,.35)'; blob(g, x + 0.03, y + 0.06, r, S, 8, 0.1); g.fill(); g.fillStyle = c; const S2 = seeded((x * 999 + y * 77 + 5000) | 0); blob(g, x, y, r * 0.96, S2, 8, 0.1); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.3, r * 0.4, r * 0.22, -0.4, 0, TAU); g.fill(); }
      // daisies and clover
      for (let i = 0; i < 95; i++) { const x = (R() - 0.5) * 26, y = (R() - 0.5) * 30; if (Math.abs(y) < 1.4) continue; const col = ['#ffffff', '#ffffff', '#ffd9ea', '#fff3a8'][(R() * 4) | 0], s = 0.055 + R() * 0.035; g.fillStyle = col; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.72, s * 0.5, a, 0, TAU); g.fill(); } g.fillStyle = '#ffc93a'; g.beginPath(); g.arc(x, y, s * 0.55, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(60,130,50,.35)'; g.lineWidth = 0.045; for (let i = 0; i < 260; i++) { const x = (R() - 0.5) * 26, y = (R() - 0.5) * 30; if (Math.abs(y) < 1.2) continue; g.beginPath(); g.moveTo(x - 0.07, y - 0.13); g.lineTo(x, y); g.lineTo(x + 0.08, y - 0.15); g.stroke(); }
    },
    water: [{ y: -0.3, box: [-60, -26, 60, -5], deep: 0x3fb4e0, shallow: 0x9fe8f0, flow: 0.5 }],
    smoke: [[-7.3, 6.6, -20.4], [8.7, 6.4, -21]],
  },
  // ================================================================ 2. Desert Oasis
  desert: {
    pools: [[-10.6, -13.6, 6.4, 3.4], [11.6, 2.6, 3.9, 5.6]],
    pool(x, z) { let m = 9; for (const [a, b, c, d] of this.pools) m = Math.min(m, (Math.hypot((x - a) / c, (z - b) / d) - 1 + (noise(x * 0.6, z * 0.6) - 0.5) * 0.22) * Math.min(c, d)); return m; },
    height(x, z) {
      const f = field(x, z), dune = sm(2, 26, f) * (Math.pow(Math.abs(Math.sin(x * 0.07 + Math.sin(z * 0.06) * 1.3 + 1)), 0.8) * 5.5 + noise(x * 0.04, z * 0.04) * 5), p = this.pool(x, z);
      return (dune * sm(1, 9, p) + 0.12 * sm(0.4, 2, f)) * sm(0, 1.4, p) - (1 - sm(-1.4, 0.5, p)) * 0.9;
    },
    color(x, z, y) {
      const n = noise(x * 0.3, z * 0.3), s = mixC(lin(0xf2c983), lin(0xffe2a8), n * 0.7 + 0.15), r = Math.sin(z * 2.2 + Math.sin(x * 0.7) * 1.4 + x * 0.35) * 0.5 + 0.5, p = this.pool(x, z);
      const c = mixC(s, lin(0xe2ac64), r * 0.28 * sm(0.5, 3, field(x, z, -0.5))); return mixC(mixC(lin(0xb98a4e), lin(0x9ed060), sm(0.1, 0.5, p)), c, sm(0.8, 2.2, p + (n - 0.5)));
    },
    paint(g, R) {
      // an old sandstone plaza, half buried in sand
      g.save(); g.beginPath(); g.moveTo(-6.9, -10.4); g.lineTo(6.8, -10.6); g.lineTo(6.9, 10.6); g.lineTo(-6.8, 10.4); g.closePath(); g.fillStyle = '#d9a765'; g.fill(); g.clip();
      for (let i = -6; i < 6; i++) for (let j = -10; j < 10; j++) { const w = 1.2, x = i * w, y = j * w + (i % 2 ? 0 : 0), c = ['#f3d5a0', '#eccb92', '#f8dfb0', '#e7c188'][(R() * 4) | 0]; g.fillStyle = c; g.beginPath(); g.roundRect(x + 0.03, y + 0.03, w - 0.06, w - 0.06, 0.12); g.fill(); if (R() < 0.12) { g.strokeStyle = 'rgba(150,100,50,.45)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(x + R() * w, y + 0.05); g.lineTo(x + w * 0.5, y + w * 0.5); g.lineTo(x + R() * w, y + w * 0.95); g.stroke(); } }
      // turquoise mosaic: border and a big sun in the middle
      const tile = (x, y, s, c, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s * 0.18); g.fill(); g.restore(); };
      for (const s of [-1, 1]) { for (let y = -10.2; y <= 10.2; y += 0.34) { tile(s * 6.42, y, 0.28, ((y * 3) | 0) % 2 ? '#2fa7ad' : '#5fd0cc'); tile(s * 6.08, y, 0.2, '#e8764a', Math.PI / 4); } }
      for (const y0 of [-10.1, 10.1]) for (let x = -6; x <= 6; x += 0.34) tile(x, y0, 0.28, ((x * 3 + 60) | 0) % 2 ? '#2fa7ad' : '#5fd0cc');
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.fillStyle = k % 2 ? '#f0a23c' : '#e8764a'; g.beginPath(); g.moveTo(Math.cos(a - 0.13) * 1.15, Math.sin(a - 0.13) * 1.15); g.lineTo(Math.cos(a) * (k % 2 ? 1.85 : 2.25), Math.sin(a) * (k % 2 ? 1.85 : 2.25)); g.lineTo(Math.cos(a + 0.13) * 1.15, Math.sin(a + 0.13) * 1.15); g.fill(); }
      for (let r = 1.05; r > 0.1; r -= 0.2) for (let k = 0, n = Math.round(r * 24); k < n; k++) { const a = (k / n) * TAU; tile(Math.cos(a) * r, Math.sin(a) * r, 0.19, r > 0.8 ? '#2fa7ad' : r > 0.4 ? '#ffd35a' : '#fff0c0', a); }
      for (const [r, c] of [[2.45, '#2fa7ad']]) for (let k = 0; k < 74; k++) { const a = (k / 74) * TAU; tile(Math.cos(a) * r, Math.sin(a) * r, 0.17, k % 2 ? c : '#8ae0d8', a); }
      g.restore();
      // sand blown over the edges
      for (let i = 0; i < 150; i++) { const s = R() * 4, e = (R() - 0.5) * 0.9; const [x, y] = s < 1 ? [-6.9 + e, (R() - 0.5) * 22] : s < 2 ? [6.9 + e, (R() - 0.5) * 22] : s < 3 ? [(R() - 0.5) * 14, -10.6 + e] : [(R() - 0.5) * 14, 10.6 + e]; g.fillStyle = ['rgba(248,214,150,.85)', 'rgba(240,200,130,.8)', 'rgba(255,226,170,.8)'][i % 3]; blob(g, x, y, 0.35 + R() * 0.75, R, 9, 0.25, 1.3); g.fill(); }
      for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(250,218,156,.55)'; blob(g, (R() - 0.5) * 12, (R() - 0.5) * 20, 0.4 + R() * 0.7, R, 9, 0.3, 1.5); g.fill(); }
      g.strokeStyle = 'rgba(200,145,75,.3)'; g.lineWidth = 0.06; for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1, x = s * (8 + R() * 5.5), y = (R() - 0.5) * 30, l = 0.5 + R(); g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y - 0.22, x + l, y + 0.05); g.stroke(); }
    },
    water: [{ y: -0.16, box: [-22, -22, 20, 14], deep: 0x18a8b8, shallow: 0x8af0e0, flow: 0.12 }],
  },
  // ================================================================ 3. Frozen Lake
  snow: {
    shore: (x, z) => (Math.hypot(x / 10.6, (z + 0.5) / 14.2) - 1) * 10.6 + (noise(x * 0.35 + 3, z * 0.35) - 0.5) * 2.2,
    height(x, z) { const s = this.shore(x, z); return s < 0 ? 0 : sm(0, 3.4, s) * (0.9 + noise(x * 0.22, z * 0.22) * 0.9) + sm(5, 48, s) * (3 + noise(x * 0.06, z * 0.06) * 8); },
    color(x, z, y) { const s = this.shore(x, z), n = noise(x * 0.3, z * 0.3); if (s < 0.05) { const k = sm(-9, 0, s); return mixC(mixC(lin(0x3f9fd0), lin(0x86d0ee), n * 0.5 + 0.25), lin(0xd6f3fc), k * k); } return mixC(lin(0xdcebfa), lin(0xffffff), sm(0, 1.4, s) * 0.6 + n * 0.4); },
    gloss: (d) => d.shore, rough: 0.3,
    paint(g, R) {
      const inside = (x, y, m = 0) => Math.hypot(x / 10.6, (y + 0.5) / 14.2) < 1 - m;
      for (let i = 0; i < 46; i++) { const x = (R() - 0.5) * 20, y = (R() - 0.5) * 27; if (!inside(x, y, 0.12)) continue; g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(30,120,180,.10)'; blob(g, x, y, 0.6 + R() * 1.8, R, 10, 0.3, 1.4); g.fill(); }
      // light shining on the ice
      g.save(); g.rotate(-0.5); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(-7 + R() * 12, -10 + i * 1.7 + R(), 1.5 + R() * 4, 0.12 + R() * 0.42, 0.2); g.fill(); } g.restore();
      // skating curves
      g.strokeStyle = 'rgba(255,255,255,.42)'; for (let i = 0; i < 17; i++) { g.lineWidth = 0.03 + R() * 0.035; const x = (R() - 0.5) * 11, y = (R() - 0.5) * 19, r = 1 + R() * 3, a = R() * TAU; for (const o of [0, 0.13]) { g.beginPath(); g.arc(x, y, r + o, a, a + 0.8 + R() * 1.4); g.stroke(); } }
      // cracks
      const crack = (x, y, a, l, w) => { for (let k = 0; k < l; k++) { const nx = x + Math.cos(a) * 0.55, ny = y + Math.sin(a) * 0.55; if (!inside(nx, ny, 0.05)) return; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); g.strokeStyle = 'rgba(40,130,190,.35)'; g.lineWidth = w * 0.5; g.beginPath(); g.moveTo(x + 0.05, y + 0.06); g.lineTo(nx + 0.05, ny + 0.06); g.stroke(); if (R() < 0.3 && l > 3) crack(nx, ny, a + (R() < 0.5 ? 0.8 : -0.8), l * 0.45, w * 0.6); x = nx; y = ny; a += (R() - 0.5) * 0.8; w *= 0.93; } };
      crack(-8.4, -4.6, 0.25, 13, 0.1); crack(8.6, 5.4, 3.3, 12, 0.1); crack(-6.4, 9.4, -0.7, 9, 0.08); crack(5.5, -10.4, 2.0, 9, 0.08); crack(-1, 0.4, 0.4, 7, 0.06); crack(0, 0.2, 3.6, 7, 0.06);
      // bubbles under the ice
      for (let i = 0; i < 70; i++) { const x = (R() - 0.5) * 17, y = (R() - 0.5) * 24, r = 0.05 + R() * 0.13; if (!inside(x, y, 0.1)) continue; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.025; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); g.fill(); }
      // snow blown on the ice
      for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 0.84 + R() * 0.1; g.fillStyle = 'rgba(255,255,255,.75)'; blob(g, Math.cos(a) * 10.6 * r, Math.sin(a) * 14.2 * r - 0.5, 0.3 + R() * 0.7, R, 9, 0.3, 1.5); g.fill(); }
    },
    aurora: true,
  },
  // ================================================================ 4. Volcano Bridge
  volcano: {
    isles: [[-12.4, -6.6, 3.0], [13.0, -8.4, 3.2], [-13.6, 5.4, 3.3], [12.6, 4.6, 2.9], [-20, -1, 2.6], [21, -2, 3], [-9.6, 15.5, 2.2], [10.4, 14.6, 2.4]],
    // how far a point is outside solid ground (negative = on rock)
    land(x, z) {
      const n = (noise(x * 0.7 + 4, z * 0.7) - 0.5) * 1.1; let s = field(x, z) - 1.25;
      if (z < 0 && z > -24) s = Math.min(s, Math.abs(x) - 2.2 + n * 0.3);
      for (const [a, b, r] of this.isles) s = Math.min(s, Math.hypot(x - a, z - b) - r + n);
      return Math.min(s, z + 18.4 + n * 1.6 + Math.sin(x * 0.3) * 0.9, 34 - Math.abs(x) + n * 3);
    },
    height(x, z) {
      const s = this.land(x, z), f = field(x, z), back = Math.max(0, -(z + 19)), side = Math.max(0, Math.abs(x) - 35);
      const hill = sm(0, 5, -s) * sm(1.3, 4, f) * (0.35 + noise(x * 0.3, z * 0.3) * 0.7) + sm(0, 40, back + side) * (4 + noise(x * 0.07, z * 0.07) * 11) * sm(0, 6, Math.abs(x) - 2 + back * 0.2);
      return hill - sm(-0.15, 1.2, s) * 2.3;
    },
    color(x, z, y) {
      const s = this.land(x, z), n = noise(x * 0.35, z * 0.35), a = mixC(lin(0x6a5468), lin(0x8d7282), n), hot = sm(-0.9, 0.35, s);
      return mixC(mixC(a, lin(0x54404f), sm(0.55, 0.75, noise(x * 1.1, z * 1.1)) * 0.6), lin(0xff7a2c), hot * hot * 0.9);
    },
    paint(g, R) {
      const inside = (x, y) => field(x, y) < 0.95;
      g.fillStyle = '#4a3848'; g.beginPath(); g.roundRect(-7.5, -11.1, 15, 22.2, 1.1); g.fill(); g.beginPath(); g.rect(-1.9, -16, 3.8, 6); g.fill();
      // warm light between the stones
      for (let i = 0; i < 30; i++) { const x = (R() - 0.5) * 14, y = (R() - 0.5) * 21, r = 0.9 + R() * 1.9, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,190,70,1)'); q.addColorStop(0.45, 'rgba(255,120,30,.9)'); q.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = q; g.save(); g.beginPath(); g.roundRect(-7.4, -11, 14.8, 22, 1.1); g.clip(); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
      // six-sided basalt stones
      const hr = 0.74, hexa = (x, y, r) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
      const cols = ['#8b7384', '#9a8192', '#7f6879', '#a48a98', '#927a8d'];
      for (let j = -22; j <= 22; j++) for (let i = -12; i <= 12; i++) {
        const x = (i + (j & 1 ? 0.5 : 0)) * hr * 1.732, y = j * hr * 1.5; if (!inside(x, y) && !(y < -9 && Math.abs(x) < 1.6)) continue;
        const c = cols[(R() * 5) | 0]; hexa(x, y + 0.05, hr * 0.93); g.fillStyle = 'rgba(40,22,38,.55)'; g.fill(); hexa(x, y, hr * 0.9); g.fillStyle = c; g.fill();
        hexa(x - 0.03, y - 0.04, hr * 0.7); g.fillStyle = 'rgba(255,235,240,.09)'; g.fill();
        if (R() < 0.13) { g.strokeStyle = 'rgba(60,36,52,.5)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(x - 0.35, y - 0.2); g.lineTo(x, y + 0.05); g.lineTo(x + 0.3, y - 0.1); g.stroke(); }
      }
      // the fire seal in the middle
      const ring = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
      g.fillStyle = '#5b4456'; g.beginPath(); g.arc(0, 0, 2.55, 0, TAU); g.fill(); ring(2.4, 0.2, '#e8a23c'); ring(2.4, 0.07, '#ffdf8a'); ring(1.75, 0.09, '#ff8a34');
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.save(); g.rotate(a); g.fillStyle = k % 2 ? '#ff7a2c' : '#ffc04a'; g.beginPath(); g.moveTo(-0.2, 1.85); g.quadraticCurveTo(-0.22, 2.05, 0, 2.27); g.quadraticCurveTo(0.22, 2.05, 0.2, 1.85); g.closePath(); g.fill(); g.restore(); }
      const flame = (s, c, dy) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -1.35 * s + dy); g.bezierCurveTo(0.3 * s, -0.7 * s + dy, 1.05 * s, -0.35 * s + dy, 0.95 * s, 0.4 * s + dy); g.bezierCurveTo(0.85 * s, 1.15 * s + dy, -0.85 * s, 1.15 * s + dy, -0.95 * s, 0.4 * s + dy); g.bezierCurveTo(-1 * s, -0.1 * s + dy, -0.5 * s, -0.25 * s + dy, -0.45 * s, -0.75 * s + dy); g.bezierCurveTo(-0.2 * s, -0.5 * s + dy, -0.05 * s, -0.8 * s + dy, 0, -1.35 * s + dy); g.fill(); };
      flame(1.05, '#ff6a26', 0.15); flame(0.72, '#ffa23a', 0.42); flame(0.4, '#ffe28a', 0.68);
      // ash and small embers
      for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? 'rgba(60,40,54,.22)' : 'rgba(255,225,215,.12)'; blob(g, (R() - 0.5) * 14, (R() - 0.5) * 21, 0.15 + R() * 0.5, R, 9, 0.3, 1.3); g.fill(); }
      for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? '#ffb24a' : '#ff7a2c'; g.beginPath(); g.arc((R() - 0.5) * 14, (R() - 0.5) * 21, 0.025 + R() * 0.03, 0, TAU); g.fill(); }
    },
    water: [{ kind: 'lava', y: -0.95, box: [-62, -30, 62, 34], nx: 190, nz: 96, deep: 0xf0601a, shallow: 0xffa838, flow: 0.12, fade: [30, 85, 0xd86a3c] }],
    smoke: [[-13.2, 3.1, 6.0], [13.6, 3.3, -9.3], [0, 26, -88]],
  },
  // ================================================================ 5. Haunted Graveyard
  grave: {
    pools: [[-12.2, 1.6, 3.7, 5.4]],
    pool(x, z) { let m = 9; for (const [a, b, c, d] of this.pools) m = Math.min(m, (Math.hypot((x - a) / c, (z - b) / d) - 1 + (noise(x * 0.6, z * 0.6) - 0.5) * 0.25) * Math.min(c, d)); return m; },
    height(x, z) {
      const f = field(x, z), p = this.pool(x, z), way = sm(1.4, 4.5, Math.abs(x)), hill = sm(4, 60, f) * (2.5 + noise(x * 0.05 + 2, z * 0.05) * 9) * (z < -10 ? 1 - (1 - way) * sm(-10, -14, z) * (1 - sm(24, 50, f)) : 1) + (noise(x * 0.35, z * 0.35) - 0.4) * 0.6 * sm(0.8, 4, f) * way;
      return hill * sm(0.2, 3, p) - (1 - sm(-1.1, 0.5, p)) * 0.8;
    },
    color(x, z, y) {
      const n = noise(x * 0.25, z * 0.25) * 0.65 + noise(x * 1.1, z * 1.1) * 0.35, a = mixC(mixC(lin(0x55846a), lin(0x8abc80), n), lin(0x8a6aa8), sm(0.62, 0.78, noise(x * 0.3 + 20, z * 0.3)) * 0.55), p = this.pool(x, z), way = 1 - sm(1.0, 1.7, Math.abs(x + Math.sin(z * 0.5) * 0.25));
      return mixC(mixC(lin(0x5a4a5e), a, sm(0.15, 0.9, p)), lin(0x9a8aa4), way * (z < -10 || z > 11 ? 0.85 : 0));
    },
    paint(g, R) {
      for (let i = 0; i < 110; i++) { g.fillStyle = ['rgba(60,110,80,.22)', 'rgba(170,215,140,.17)', 'rgba(120,90,150,.14)'][i % 3]; blob(g, (R() - 0.5) * 24, (R() - 0.5) * 29, 0.3 + R() * 1.0, R, 9, 0.3, 1.2); g.fill(); }
      // old path stones, some missing
      const slab = (x, y, w, h, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(45,35,62,.42)'; g.beginPath(); g.roundRect(-w / 2 + 0.03, -h / 2 + 0.07, w, h, 0.16); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 0.16); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(-w / 2 + 0.07, -h / 2 + 0.05, w - 0.2, h * 0.35, 0.1); g.fill(); if (R() < 0.35) { g.strokeStyle = 'rgba(60,46,80,.5)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-w * 0.3, -h / 2); g.lineTo(-w * 0.05, 0); g.lineTo(w * 0.12, h / 2); g.stroke(); } g.restore(); };
      const C = ['#b7a9c4', '#a899b8', '#c5b8cf', '#9c8eae', '#b1a6bf'], cc = () => C[(R() * 5) | 0];
      for (let y = -15.6; y < 15.8; y += 0.98) for (const x of [-0.95, 0, 0.95]) { if (Math.hypot(x, y) < 2.9 || R() < 0.1) continue; slab(x + (R() - 0.5) * 0.14, y + (R() - 0.5) * 0.12, 0.84 + R() * 0.1, 0.84 + R() * 0.08, (R() - 0.5) * 0.13, cc()); }
      for (let x = -9; x < 9.4; x += 0.98) for (const y of [-0.48, 0.48]) { if (Math.hypot(x, y) < 2.9 || Math.abs(x) < 1.4 || R() < 0.12) continue; slab(x + (R() - 0.5) * 0.14, y + (R() - 0.5) * 0.12, 0.84, 0.86, (R() - 0.5) * 0.14, cc()); }
      for (let i = 0; i < 34; i++) { const x = (R() < 0.5 ? -1 : 1) * (2 + R() * 4.6), y = (R() - 0.5) * 20; if (Math.abs(y) < 1.4 || Math.hypot(x, y) < 3) continue; slab(x, y, 0.55 + R() * 0.4, 0.5 + R() * 0.35, R() * 3, cc()); }
      // moon and stars in the middle
      g.fillStyle = 'rgba(45,35,62,.5)'; g.beginPath(); g.arc(0.04, 0.1, 2.72, 0, TAU); g.fill(); g.fillStyle = '#6a5a94'; g.beginPath(); g.arc(0, 0, 2.7, 0, TAU); g.fill(); g.strokeStyle = '#cfc2e0'; g.lineWidth = 0.24; g.beginPath(); g.arc(0, 0, 2.56, 0, TAU); g.stroke();
      for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; g.strokeStyle = 'rgba(70,56,100,.55)'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(Math.cos(a) * 2.45, Math.sin(a) * 2.45); g.lineTo(Math.cos(a) * 2.68, Math.sin(a) * 2.68); g.stroke(); }
      g.save(); g.beginPath(); g.arc(-0.1, 0, 1.6, 0, TAU); g.fillStyle = '#ffe9a8'; g.fill(); g.beginPath(); g.arc(0.62, -0.28, 1.36, 0, TAU); g.fillStyle = '#6a5a94'; g.fill(); g.restore();
      g.fillStyle = 'rgba(90,70,40,.6)'; g.lineWidth = 0.08; g.strokeStyle = '#8a6a4a'; g.beginPath(); g.arc(-1.18, 0.12, 0.17, 0.15, Math.PI - 0.15); g.stroke();
      const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU - Math.PI / 2, q = k % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
      star(0.75, -0.45, 0.46, '#ffd86a'); star(1.45, 0.65, 0.27, '#fff0c0'); star(0.4, 0.9, 0.2, '#ffd86a'); star(1.5, -1.15, 0.2, '#fff0c0');
      // fallen leaves, clover and little glowing mushrooms
      for (let i = 0; i < 120; i++) { const x = (R() - 0.5) * 25, y = (R() - 0.5) * 30, a = R() * TAU; g.fillStyle = ['#e8904a', '#b06ad0', '#d86a7a', '#f0b858'][(R() * 4) | 0]; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 0.13, 0.065, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(70,40,60,.4)'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(-0.13, 0); g.lineTo(0.18, 0); g.stroke(); g.restore(); }
      for (let i = 0; i < 40; i++) { const x = (R() - 0.5) * 25, y = (R() - 0.5) * 30; if (Math.abs(x) < 1.8) continue; g.fillStyle = 'rgba(150,255,220,.28)'; g.beginPath(); g.arc(x, y, 0.17, 0, TAU); g.fill(); g.fillStyle = '#b8fff0'; g.beginPath(); g.arc(x, y, 0.07, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(50,95,75,.45)'; g.lineWidth = 0.045; for (let i = 0; i < 300; i++) { const x = (R() - 0.5) * 26, y = (R() - 0.5) * 30; if (Math.abs(x) < 1.6) continue; g.beginPath(); g.moveTo(x - 0.07, y - 0.13); g.lineTo(x, y); g.lineTo(x + 0.08, y - 0.15); g.stroke(); }
    },
    water: [{ y: -0.2, box: [-18, -8, -6, 10], nx: 60, nz: 70, deep: 0x3fae7a, shallow: 0xa8ffb0, flow: 0.06 }],
    smoke: [[8.9, 1.7, -4.6]],
  },
  // ================================================================ 6. Crystal Sky Islands
  sky: {
    edge(x, z) { return Math.min(field(x, z) - 3.0, Math.max(Math.abs(x) - 2.6, -(z + 17.5), z + 8)) + (noise(x * 0.42 + 7, z * 0.42) - 0.5) * 1.9; },
    cut(x, z) { return this.edge(x, z) > 1.5; },
    height(x, z) { const s = this.edge(x, z), f = field(x, z); return s < 0 ? (noise(x * 0.4, z * 0.4) - 0.3) * 0.55 * sm(0.9, 2.4, f) * sm(0, 1, -s) * sm(1.2, 2.6, Math.abs(x)) : -Math.pow(s / 1.5, 1.5) * 4.2; },
    color(x, z, y) {
      const s = this.edge(x, z), n = noise(x * 0.4, z * 0.4) * 0.6 + noise(x * 1.3, z * 1.3) * 0.4, g = mixC(lin(0x86dcb8), lin(0xc4f2c4), n);
      return s < 0.1 ? mixC(g, lin(0xe6fbd8), sm(-0.7, 0, s) * 0.7) : mixC(lin(0xc9a6ea), lin(0x8a74d0), sm(0.2, 1.4, s));
    },
    paint(g, R) {
      // pale marble squares with soft seams
      g.save(); g.beginPath(); g.roundRect(-7.1, -10.7, 14.2, 21.4, 1.6); g.clip(); g.fillStyle = '#b8a4e2'; g.fillRect(-8, -11, 16, 22);
      const M = ['#efe6ff', '#e4daff', '#f7ecfb', '#dcd6fb', '#fbeef8'];
      for (let i = -4; i <= 4; i++) for (let j = -6; j <= 6; j++) { const x = i * 1.8, y = j * 1.8; g.fillStyle = M[(R() * 5) | 0]; g.beginPath(); g.roundRect(x - 0.86, y - 0.86, 1.72, 1.72, 0.2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 0.6, y - 0.74); g.lineTo(x + 0.45, y - 0.74); g.stroke(); g.strokeStyle = 'rgba(170,140,220,.28)'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(x - 0.8 + R(), y - 0.8); g.bezierCurveTo(x - 0.3, y - 0.2, x + 0.2 * R(), y + 0.1, x + R() * 0.8, y + 0.8); g.stroke();
        // small gem on the corners
        const k = (i + j) & 1; g.save(); g.translate(x + 0.9, y + 0.9); g.rotate(Math.PI / 4); g.fillStyle = k ? '#ff9ad8' : '#6fd8f8'; g.beginPath(); g.roundRect(-0.17, -0.17, 0.34, 0.34, 0.05); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(-0.13, -0.13); g.lineTo(0.13, -0.13); g.lineTo(-0.13, 0.13); g.fill(); g.restore(); }
      g.restore();
      g.strokeStyle = '#ffd98a'; g.lineWidth = 0.2; g.beginPath(); g.roundRect(-7.0, -10.6, 14, 21.2, 1.5); g.stroke(); g.strokeStyle = '#fff4cc'; g.lineWidth = 0.06; g.beginPath(); g.roundRect(-7.0, -10.6, 14, 21.2, 1.5); g.stroke();
      // big star of cut gems
      const pal = ['#ff9ad8', '#ffc3ea', '#b48cff', '#d6bdff', '#6fd8f8', '#aeeeff'];
      g.fillStyle = '#7f68cc'; g.beginPath(); g.arc(0, 0, 2.75, 0, TAU); g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = 0.17; g.beginPath(); g.arc(0, 0, 2.66, 0, TAU); g.stroke();
      for (let k = 0; k < 34; k++) { const a = R() * TAU, r = 0.6 + R() * 1.9; g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.02 + R() * 0.03, 0, TAU); g.fill(); }
      for (const [n, r0, r1, off, o] of [[8, 0.95, 1.6, Math.PI / 8, 2], [8, 0.95, 2.4, 0, 0]]) for (let k = 0; k < n; k++) { const a = (k / n) * TAU + off, w = Math.PI / n; const P = (q, r) => [Math.cos(q) * r, Math.sin(q) * r], c = o + (k % 3) * 2; for (const s of [-1, 1]) { g.fillStyle = pal[(c + (s > 0 ? 1 : 0)) % 6]; g.beginPath(); g.moveTo(0, 0); g.lineTo(...P(a + s * w, r0)); g.lineTo(...P(a, r1)); g.closePath(); g.fill(); } }
      g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(0, 0, 0.42, 0, TAU); g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = 0.1; g.stroke();
      // tiny flowers on the grass rim
      for (let i = 0; i < 240; i++) { const x = (R() - 0.5) * 21, y = (R() - 0.5) * 27, f = field(x, y); if (f < 1 || f > 2.8) continue; const s = 0.06 + R() * 0.04; g.fillStyle = ['#ffffff', '#ffc3ea', '#d6bdff', '#fff0a8'][i % 4]; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; g.beginPath(); g.arc(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.7, 0, TAU); g.fill(); } g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(x, y, s * 0.6, 0, TAU); g.fill(); }
    },
    water: [{ kind: 'clouds', y: -12, box: [-150, -170, 150, 60], nx: 2, nz: 2, deep: 0x8f86e8, shallow: 0xfff4fb, flow: 0.25, fade: [50, 150, 0xffd8ee] }],
  },
  // ================================================================ 7. Candy Land
  candy: {
    stream: (x) => -15.4 + Math.sin(x * 0.2 + 1) * 1.4,
    height(x, z) {
      const s = this.stream(x), d = Math.abs(z - s), f = field(x, z), g = Math.pow(Math.max(0, Math.sin(x * 0.13 + 1.2) * Math.cos(z * 0.12 + 0.4) * 0.5 + 0.5), 1.4);
      return (sm(3, 40, f) * (2 + g * 9) + (noise(x * 0.3, z * 0.3) - 0.4) * 0.7 * sm(0.8, 4, f)) * sm(1.3, 6, d) - (1 - sm(0.8, 1.9, d)) * 0.8;
    },
    color(x, z, y) {
      const n = noise(x * 0.2, z * 0.2), d = Math.abs(z - this.stream(x)), a = mixC(lin(0xffc4de), lin(0xffe6f0), noise(x * 0.8, z * 0.8)), m = mixC(lin(0xa8ecd4), lin(0xd8fbe8), noise(x * 0.8 + 4, z * 0.8));
      return mixC(lin(0xfff4e4), mixC(a, m, sm(0.46, 0.56, n)), sm(1.2, 2.0, d));
    },
    paint(g, R) {
      // a giant waffle with icing around it
      const wave = (o) => { g.beginPath(); const P = []; for (let i = 0; i < 74; i++) { const t = i / 74, L = 2 * (14 + 21.4), q = t * L; let x, y; if (q < 14) { x = -7 + q; y = -10.7; } else if (q < 35.4) { x = 7; y = -10.7 + q - 14; } else if (q < 49.4) { x = 7 - (q - 35.4); y = 10.7; } else { x = -7; y = 10.7 - (q - 49.4); } const k = o + Math.sin(i * 1.7) * 0.16; P.push([x + Math.sign(x) * (Math.abs(x) > 6.9 ? k : 0), y + Math.sign(y) * (Math.abs(y) > 10.6 ? k : 0)]); } P.forEach((p, i) => { const q = P[(i + 1) % P.length]; g[i ? 'quadraticCurveTo' : 'moveTo'](...(i ? [p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : p)); }); g.closePath(); };
      wave(0.75); g.fillStyle = 'rgba(200,90,140,.35)'; g.save(); g.translate(0.05, 0.14); g.fill(); g.restore(); wave(0.7); g.fillStyle = '#ff9ccb'; g.fill(); wave(0.55); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.12; g.stroke();
      g.save(); g.beginPath(); g.roundRect(-6.7, -10.4, 13.4, 20.8, 0.8); g.clip(); g.fillStyle = '#e0a050'; g.fillRect(-7, -11, 14, 22);
      for (let i = -6; i <= 6; i++) for (let j = -10; j <= 10; j++) { const x = i * 1.12, y = j * 1.12, c = ['#f7cf86', '#f3c678', '#fbd894'][(R() * 3) | 0]; g.fillStyle = 'rgba(170,100,40,.35)'; g.beginPath(); g.roundRect(x - 0.47, y - 0.47, 0.94, 0.94, 0.16); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x - 0.44, y - 0.4, 0.9, 0.86, 0.15); g.fill(); g.fillStyle = 'rgba(255,245,210,.5)'; g.beginPath(); g.roundRect(x - 0.36, y + 0.26, 0.72, 0.1, 0.05); g.fill(); }
      // syrup and sprinkles
      for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(196,96,40,.28)'; blob(g, (R() - 0.5) * 12, (R() - 0.5) * 20, 0.5 + R() * 0.9, R, 9, 0.3, 1.2); g.fill(); }
      g.restore(); const S = ['#ff5a8a', '#5ac8f8', '#ffffff', '#8ad85a', '#b07af0', '#ffe04a'];
      for (let i = 0; i < 230; i++) { const x = (R() - 0.5) * 26, y = (R() - 0.5) * 30, inside = Math.abs(x) < 6.5 && Math.abs(y) < 10.2; if (inside && R() < 0.55) continue; g.save(); g.translate(x, y); g.rotate(R() * TAU); g.fillStyle = S[i % 6]; g.beginPath(); g.roundRect(-0.14, -0.045, 0.28, 0.09, 0.045); g.fill(); g.restore(); }
      // the big lollipop swirl
      g.fillStyle = '#fff4fa'; g.beginPath(); g.arc(0, 0, 2.75, 0, TAU); g.fill(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.fillStyle = k % 2 ? '#ff6aa0' : '#ffffff'; g.beginPath(); g.moveTo(0, 0); for (let r = 0; r <= 2.55; r += 0.15) g.lineTo(Math.cos(a + r * 0.75) * r, Math.sin(a + r * 0.75) * r); for (let r = 2.55; r >= 0; r -= 0.15) g.lineTo(Math.cos(a + TAU / 8 + r * 0.75) * r, Math.sin(a + TAU / 8 + r * 0.75) * r); g.fill(); } g.strokeStyle = '#ff9ccb'; g.lineWidth = 0.2; g.beginPath(); g.arc(0, 0, 2.62, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-1.0, -1.2, 0.9, 0.35, -0.7, 0, TAU); g.fill();
    },
    water: [{ y: -0.3, box: [-60, -24, 60, -7], deep: 0x7a4020, shallow: 0xb87440, flow: 0.3 }],
  },
  // ================================================================ 8. Pirate Beach
  pirate: {
    shore(x, z) { const w = Math.sin(x * 0.22) * 0.9 + (noise(x * 0.4, z * 0.4) - 0.5) * 1.2; let s = Math.min(z + 13.2 + w, 0.8 * (14.5 - x) + Math.sin(z * 0.3) * 1.1 + (z - 6) * 0.25); for (const [a, b, r] of [[17.5, -5.5, 2.4], [-24, -24, 4], [26, -27, 5], [6, -45, 8]]) s = Math.max(s, r - Math.hypot(x - a, z - b) + w * 0.4); if (Math.abs(x) < 1.5 && z > -21 && z < -10) s = Math.max(s, -0.5); return s; },
    height(x, z) { const s = this.shore(x, z), f = field(x, z); return s < 0 ? -Math.min(3, -s * 0.45) - 0.2 * sm(0, 0.6, -s) : sm(0, 2.6, s) * 0.12 + sm(3, 30, f) * sm(1, 9, s) * (1.2 + noise(x * 0.07, z * 0.07) * 6) + (noise(x * 0.4, z * 0.4) - 0.4) * 0.35 * sm(0.8, 3, f) * sm(0, 2, s); },
    color(x, z, y) { const s = this.shore(x, z), n = noise(x * 0.5, z * 0.5), a = mixC(lin(0xf6dda4), lin(0xfff0c8), n); return mixC(mixC(lin(0xd8b070), a, sm(-0.2, 1.6, s)), lin(0x9ad870), sm(9, 13, field(x, z) + n * 4) * sm(4, 8, s) * (x < 0 ? 1 : 0.4)); },
    paint(g, R) {
      // boards of an old deck laid in the sand
      const boards = (x0, y0, w, h, v) => { g.fillStyle = '#7a4c2c'; g.beginPath(); g.roundRect(x0 - 0.1, y0 - 0.1, w + 0.2, h + 0.2, 0.15); g.fill(); const n = Math.round((v ? w : h) / 0.86), q = (v ? w : h) / n; for (let i = 0; i < n; i++) { let t = -R() * 3; const L = v ? h : w; while (t < L) { const l = 3 + R() * 3, a = Math.max(0, t), b = Math.min(L, t + l), c = ['#d8a066', '#cb9258', '#e2ae74', '#c48a52'][(R() * 4) | 0]; g.fillStyle = c; g.beginPath(); v ? g.roundRect(x0 + i * q + 0.03, y0 + a + 0.03, q - 0.06, b - a - 0.06, 0.07) : g.roundRect(x0 + a + 0.03, y0 + i * q + 0.03, b - a - 0.06, q - 0.06, 0.07); g.fill(); g.strokeStyle = 'rgba(120,70,34,.35)'; g.lineWidth = 0.03; for (const o of [0.3, 0.62]) { g.beginPath(); if (v) { g.moveTo(x0 + (i + o) * q, y0 + a + 0.2); g.lineTo(x0 + (i + o) * q + 0.04, y0 + b - 0.2); } else { g.moveTo(x0 + a + 0.2, y0 + (i + o) * q); g.lineTo(x0 + b - 0.2, y0 + (i + o) * q + 0.04); } g.stroke(); } g.fillStyle = '#6a4428'; for (const e of [a + 0.16, b - 0.16]) for (const o of [0.25, 0.75]) { g.beginPath(); v ? g.arc(x0 + (i + o) * q, y0 + e, 0.04, 0, TAU) : g.arc(x0 + e, y0 + (i + o) * q, 0.04, 0, TAU); g.fill(); } t += l; } } };
      boards(-6.7, -10.4, 13.4, 20.8, false); boards(-1.2, -16, 2.4, 5.6, true);
      // rope border
      for (const [x0, y0, x1, y1] of [[-6.7, -10.4, 6.7, -10.4], [6.7, -10.4, 6.7, 10.4], [6.7, 10.4, -6.7, 10.4], [-6.7, 10.4, -6.7, -10.4]]) { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); for (let t = 0; t < L; t += 0.3) { g.save(); g.translate(x0 + Math.cos(a) * t, y0 + Math.sin(a) * t); g.rotate(a + 0.6); g.fillStyle = ((t / 0.3) | 0) % 2 ? '#f0dcae' : '#d8bc84'; g.beginPath(); g.ellipse(0, 0, 0.24, 0.13, 0, 0, TAU); g.fill(); g.restore(); } }
      // compass on an old map
      g.save(); g.rotate(-0.08); g.fillStyle = 'rgba(90,50,20,.35)'; blob(g, 0.08, 0.14, 3.0, seeded(5), 16, 0.06); g.fill(); g.fillStyle = '#f6e2b4'; blob(g, 0, 0, 2.95, seeded(5), 16, 0.06); g.fill(); g.strokeStyle = '#c89a5a'; g.lineWidth = 0.09; g.beginPath(); g.arc(0, 0, 2.3, 0, TAU); g.stroke(); g.lineWidth = 0.04; g.beginPath(); g.arc(0, 0, 2.08, 0, TAU); g.stroke();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, r = k % 2 ? 1.3 : 2.0; for (const s of [-1, 1]) { g.fillStyle = k % 2 ? (s > 0 ? '#3aa0b0' : '#7ad0d0') : s > 0 ? '#d8483a' : '#ff8a6a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a + s * 0.39) * 0.55, Math.sin(a + s * 0.39) * 0.55); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.fill(); } } g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(0, 0, 0.28, 0, TAU); g.fill(); g.setLineDash([0.22, 0.2]); g.strokeStyle = '#c8483a'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(-2.5, 1.0); g.quadraticCurveTo(-1.6, 2.4, 0.2, 2.45); g.stroke(); g.setLineDash([]); g.restore();
      // sand over the edges, shells, starfish, footprints
      for (let i = 0; i < 130; i++) { const s = R() * 4, e = (R() - 0.5) * 0.7, [x, y] = s < 1 ? [-6.85 + e, (R() - 0.5) * 21] : s < 2 ? [6.85 + e, (R() - 0.5) * 21] : s < 3 ? [(R() - 0.5) * 14, -10.6 + e] : [(R() - 0.5) * 14, 10.6 + e]; if (y < -10 && Math.abs(x) < 1.3) continue; g.fillStyle = ['rgba(250,228,170,.9)', 'rgba(255,238,196,.85)'][i % 2]; blob(g, x, y, 0.25 + R() * 0.55, R, 9, 0.28, 1.3); g.fill(); }
      for (let i = 0; i < 34; i++) { const x = (R() < 0.5 ? -1 : 1) * (7.6 + R() * 5), y = (R() - 0.5) * 26, c = ['#ff9a8a', '#ffffff', '#ffc85a'][i % 3]; g.save(); g.translate(x, y); g.rotate(R() * TAU); g.fillStyle = c; if (i % 3 === 1) { g.beginPath(); g.arc(0, 0, 0.16, Math.PI, 0); g.lineTo(0, 0.13); g.fill(); } else { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, q = k % 2 ? 0.08 : 0.21; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); } g.restore(); }
    },
    water: [{ y: -0.22, box: [-75, -95, 75, 30], nx: 200, nz: 140, deep: 0x1fa8c8, shallow: 0x8af0e4, flow: 0.3 }],
  },
  // ================================================================ 9. Under the Sea
  sea: {
    height(x, z) { const f = field(x, z), r = Math.pow(Math.abs(Math.sin(x * 0.09 + Math.sin(z * 0.08) + 0.6)), 1.5); return sm(2, 34, f) * (1.2 + r * 5 + noise(x * 0.06, z * 0.06) * 5) + (noise(x * 0.3, z * 0.3) - 0.4) * 0.6 * sm(0.8, 4, f); },
    color(x, z, y) { const n = noise(x * 0.3, z * 0.3), r = Math.sin(z * 2.0 + Math.sin(x * 0.8) * 1.5 + x * 0.4) * 0.5 + 0.5, a = mixC(lin(0x9cc8c0), lin(0xe8f0c8), n * 0.6 + r * 0.3), far = sm(16, 60, Math.hypot(x, z)); return mixC(mixC(a, lin(0x5cb0c4), sm(0.5, 0.8, noise(x * 0.16 + 9, z * 0.16)) * 0.75), lin(0x2f7ab8), far * 0.85); },
    paint(g, R) {
      // shining shell tiles
      g.save(); g.beginPath(); g.roundRect(-6.9, -10.6, 13.8, 21.2, 1.2); g.clip(); g.fillStyle = '#2f8fa8'; g.fillRect(-7, -11, 14, 22);
      const C = ['#6fd0d0', '#8adcd8', '#5cc0c8', '#a4e8e0', '#7ac8dc'], r = 0.78; for (let j = -16; j <= 17; j++) for (let i = -10; i <= 10; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * r * 1.9, y = j * r * 0.92; g.fillStyle = 'rgba(20,80,110,.45)'; g.beginPath(); g.arc(x, y + 0.04, r * 0.97, 0, TAU); g.fill(); g.fillStyle = C[(R() * 5) | 0]; g.beginPath(); g.arc(x, y - 0.03, r * 0.93, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.045; for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { g.beginPath(); g.moveTo(x, y - 0.35); g.lineTo(x + Math.sin(a) * r * 0.86, y - 0.03 + Math.cos(a) * r * 0.86); g.stroke(); } } g.restore();
      g.strokeStyle = '#f8e2a8'; g.lineWidth = 0.26; g.beginPath(); g.roundRect(-6.85, -10.55, 13.7, 21.1, 1.2); g.stroke(); for (let i = 0; i < 70; i++) { const t = i / 70, q = t * 69.6, [x, y] = q < 13.7 ? [-6.85 + q, -10.55] : q < 34.8 ? [6.85, -10.55 + q - 13.7] : q < 48.5 ? [6.85 - (q - 34.8), 10.55] : [-6.85, 10.55 - (q - 48.5)]; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 0.13, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,190,220,.7)'; g.beginPath(); g.arc(x + 0.03, y + 0.04, 0.07, 0, TAU); g.fill(); }
      // the great pearl shell
      g.fillStyle = '#1f6a90'; g.beginPath(); g.arc(0, 0, 2.8, 0, TAU); g.fill(); g.strokeStyle = '#f8e2a8'; g.lineWidth = 0.16; g.beginPath(); g.arc(0, 0, 2.7, 0, TAU); g.stroke();
      for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.33; g.fillStyle = k % 2 ? '#ff9ac0' : '#ffc0d8'; g.beginPath(); g.moveTo(0, 1.5); g.lineTo(Math.cos(a - 0.17) * 3.0, 1.5 + Math.sin(a - 0.17) * 3.0); g.arc(Math.cos(a) * 3.05, 1.5 + Math.sin(a) * 3.05, 0.5, a - 1.4, a + 1.4); g.closePath(); g.fill(); } g.fillStyle = '#ff7aa8'; g.beginPath(); g.roundRect(-0.75, 1.3, 1.5, 0.5, 0.2); g.fill(); const q = g.createRadialGradient(-0.2, 0.0, 0.05, 0, 0.2, 0.75); q.addColorStop(0, '#ffffff'); q.addColorStop(0.6, '#f8f0ff'); q.addColorStop(1, '#c8b8e8'); g.fillStyle = q; g.beginPath(); g.arc(0, 0.2, 0.72, 0, TAU); g.fill();
      // dancing light, small shells
      g.strokeStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 60; i++) { g.lineWidth = 0.06 + R() * 0.08; blob(g, (R() - 0.5) * 26, (R() - 0.5) * 30, 0.6 + R() * 1.0, R, 7, 0.3); g.stroke(); }
      for (let i = 0; i < 40; i++) { const x = (R() < 0.5 ? -1 : 1) * (7.7 + R() * 5.5), y = (R() - 0.5) * 29; g.save(); g.translate(x, y); g.rotate(R() * TAU); g.fillStyle = ['#ffb0a0', '#ffffff', '#ffd88a', '#d8b0f0'][i % 4]; g.beginPath(); g.arc(0, 0, 0.17, Math.PI, 0); g.lineTo(0, 0.14); g.fill(); g.restore(); }
    },
  },
  // ================================================================ 10. Jungle Temple
  jungle: {
    stream: (x) => -15.0 + Math.sin(x * 0.18 + 2) * 1.6 - Math.abs(x) * 0.05,
    height(x, z) { const s = this.stream(x), d = Math.abs(z - s), f = field(x, z); return (sm(3, 30, f) * (2.5 + noise(x * 0.07 + 5, z * 0.07) * 8) + (noise(x * 0.35, z * 0.35) - 0.4) * 0.9 * sm(0.8, 4, f)) * sm(1.6, 7, d) - (1 - sm(1.0, 2.1, d)) * 0.8; },
    color(x, z, y) { const n = noise(x * 0.25, z * 0.25) * 0.6 + noise(x * 1.1, z * 1.1) * 0.4, d = Math.abs(z - this.stream(x)), a = mixC(lin(0x4e9a46), lin(0x8cc858), n), b = sm(0.6, 0.78, noise(x * 0.35 + 3, z * 0.35)); return mixC(lin(0xb89060), mixC(a, lin(0x9a7a48), b * 0.45), sm(1.3, 2.4, d)); },
    paint(g, R) {
      // old temple floor, moss in the gaps
      g.fillStyle = '#5a7a44'; blob(g, 0, 0, 1, () => 0.5, 4, 0); g.beginPath(); g.roundRect(-7.1, -10.8, 14.2, 21.6, 1.0); g.fill(); g.beginPath(); g.rect(-1.6, -16, 3.2, 6); g.fill();
      const C = ['#c4c2a0', '#b2b492', '#d2ccaa', '#a6aa88', '#bcb898'], slab = (x, y, w, h) => { if (R() < 0.05) return; const a = (R() - 0.5) * 0.05; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(40,56,30,.45)'; g.beginPath(); g.roundRect(-w / 2 + 0.03, -h / 2 + 0.08, w, h, 0.16); g.fill(); g.fillStyle = C[(R() * 5) | 0]; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 0.16); g.fill(); g.fillStyle = 'rgba(255,255,230,.22)'; g.beginPath(); g.roundRect(-w / 2 + 0.07, -h / 2 + 0.05, w - 0.2, h * 0.28, 0.1); g.fill();
        const k = R(); g.strokeStyle = 'rgba(90,96,66,.6)'; g.lineWidth = 0.055; if (k < 0.12) { g.beginPath(); for (let t = 0; t < 14; t += 0.3) { const r = 0.05 + t * 0.03; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.stroke(); } else if (k < 0.2) { g.beginPath(); g.ellipse(0, 0.05, 0.16, 0.32, 0.5, 0, TAU); g.moveTo(-0.15, 0.3); g.lineTo(0.16, -0.22); g.stroke(); } else if (k < 0.3) { g.lineWidth = 0.035; g.beginPath(); g.moveTo(-w * 0.3, -h / 2); g.lineTo(0, 0); g.lineTo(-0.1, h / 2); g.stroke(); } g.restore(); };
      for (let j = -6; j <= 6; j++) for (let i = -4; i <= 4; i++) { const x = i * 1.62, y = j * 1.66; if (Math.hypot(x, y) < 2.6) continue; slab(x, y, 1.5, 1.54); } for (let y = -15.4; y < -10.8; y += 1.3) for (const x of [-0.75, 0.75]) slab(x, y, 1.38, 1.2);
      // moss and leaves
      for (let i = 0; i < 70; i++) { const e = R() < 0.6, x = e ? (R() < 0.5 ? -1 : 1) * (5.6 + R() * 1.8) : (R() - 0.5) * 13, y = (R() - 0.5) * 21.5; g.fillStyle = ['rgba(110,168,70,.75)', 'rgba(140,194,84,.7)', 'rgba(88,140,60,.7)'][i % 3]; blob(g, x, y, (e ? 0.4 : 0.2) + R() * 0.5, R, 10, 0.35); g.fill(); }
      // sun stone with a sleepy leopard face
      g.fillStyle = 'rgba(40,56,30,.5)'; g.beginPath(); g.arc(0.03, 0.12, 2.78, 0, TAU); g.fill(); g.fillStyle = '#b8b090'; g.beginPath(); g.arc(0, 0, 2.75, 0, TAU); g.fill(); for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.fillStyle = k % 2 ? '#4ab0a0' : '#f0b84a'; g.beginPath(); g.moveTo(Math.cos(a - 0.17) * 1.95, Math.sin(a - 0.17) * 1.95); g.lineTo(Math.cos(a) * 2.62, Math.sin(a) * 2.62); g.lineTo(Math.cos(a + 0.17) * 1.95, Math.sin(a + 0.17) * 1.95); g.fill(); } g.fillStyle = '#e8d49a'; g.beginPath(); g.arc(0, 0, 1.92, 0, TAU); g.fill(); g.strokeStyle = '#8a8460'; g.lineWidth = 0.09; g.stroke();
      g.fillStyle = '#f0b84a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.85, -0.85, 0.42, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(0, 0.08, 1.25, 1.12, 0, 0, TAU); g.fill(); g.fillStyle = '#fff0cc'; g.beginPath(); g.ellipse(0, 0.5, 0.62, 0.46, 0, 0, TAU); g.fill(); g.strokeStyle = '#5a4430'; g.lineWidth = 0.09; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.5, 0, 0.2, 0.2, Math.PI - 0.2); g.stroke(); } g.fillStyle = '#5a4430'; g.beginPath(); g.ellipse(0, 0.32, 0.17, 0.11, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(-0.12, 0.5, 0.13, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(0.12, 0.5, 0.13, 0, Math.PI); g.stroke(); for (const [x, y] of [[-0.8, -0.4], [0.8, -0.4], [0, -0.75], [-0.35, -0.65], [0.35, -0.65], [-0.95, 0.15], [0.95, 0.15]]) { g.fillStyle = '#b8783a'; g.beginPath(); g.arc(x, y, 0.11, 0, TAU); g.fill(); }
      for (let i = 0; i < 110; i++) { const x = (R() - 0.5) * 26, y = (R() - 0.5) * 30; g.save(); g.translate(x, y); g.rotate(R() * TAU); g.fillStyle = ['#7ab84a', '#a8d05a', '#d8c04a', '#5a9a40'][i % 4]; g.beginPath(); g.ellipse(0, 0, 0.2, 0.08, 0, 0, TAU); g.fill(); g.restore(); }
    },
    water: [{ y: -0.28, box: [-60, -28, 60, -7], deep: 0x2a9a90, shallow: 0x9af0d0, flow: 0.6 }],
  },
  // ================================================================ 11. Toy Town
  toy: {
    height(x, z) { return 0; },
    color(x, z, y) { const n = 0.9 + noise(x * 0.12, z * 0.12) * 0.14; return [n, n, n]; },
    // wooden bedroom floor
    tile: [12, 8.8, (g, R) => { for (let i = 0; i < 4; i++) { const y = i * 2.2, a = 2 + R() * 3, b = a + 5 + R() * 2; for (const [x0, x1, c] of [[b - 12, a, 0], [a, b, 1], [b, a + 12, 0]]) { g.fillStyle = [['#f0c48e', '#e8b880', '#f4cc98', '#e4b078'], ['#eabc86', '#f2c892', '#e2ae76', '#eec28c']][c][i]; g.fillRect(x0, y, x1 - x0, 2.2); g.strokeStyle = 'rgba(150,96,50,.55)'; g.lineWidth = 0.06; g.strokeRect(x0, y, x1 - x0, 2.2); } g.strokeStyle = 'rgba(190,130,76,.35)'; g.lineWidth = 0.04; for (let k = 0; k < 4; k++) { const yy = y + 0.3 + k * 0.5; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(4, yy + 0.12, 8, yy - 0.14, 12, yy); g.stroke(); } } }],
    paint(g, R) {
      const line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; };
      // soft puzzle mat
      const C = ['#ff8a8a', '#ffd45a', '#8adc8a', '#7ac4ff', '#c8a0ff', '#ffb070'], S = 2.3; g.fillStyle = 'rgba(120,70,40,.3)'; g.beginPath(); g.roundRect(-7.0, -10.35, 14.1, 21, 0.3); g.fill();
      for (let i = -3; i < 3; i++) for (let j = -5; j < 4; j++) { const x = i * S + 0.0, y = j * S + S / 2, k = (((i + 3) * 2 + (j + 5) * 3) % 6 + 6) % 6; g.fillStyle = C[k]; g.fillRect(x, y, S, S); }
      for (let i = -3; i < 3; i++) for (let j = -5; j < 4; j++) { const x = i * S, y = j * S + S / 2, k = (((i + 3) * 2 + (j + 5) * 3) % 6 + 6) % 6; g.fillStyle = C[k]; if (i < 2) { g.beginPath(); g.arc(x + S + 0.12, y + S / 2, 0.3, 0, TAU); g.fill(); line('rgba(90,50,60,.28)', 0.05); g.beginPath(); g.arc(x + S + 0.12, y + S / 2, 0.3, -2.4, 2.4); g.stroke(); } if (j < 3) { g.beginPath(); g.arc(x + S / 2, y + S + 0.12, 0.3, 0, TAU); g.fill(); line('rgba(90,50,60,.28)', 0.05); g.beginPath(); g.arc(x + S / 2, y + S + 0.12, 0.3, -0.85, Math.PI + 0.85); g.stroke(); } line('rgba(90,50,60,.2)', 0.04); g.beginPath(); if (i < 2) { g.moveTo(x + S, y); g.lineTo(x + S, y + S / 2 - 0.27); g.moveTo(x + S, y + S / 2 + 0.27); g.lineTo(x + S, y + S); } g.stroke();
        // pictures cut into the foam
        const cx = x + S / 2, cy = y + S / 2 - 0.05, d = (i * 5 + j * 7 + 100) % 5; if (Math.hypot(cx, cy) < 3.1) continue; g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); if (d === 0) { for (let q = 0; q < 10; q++) { const a = (q / 10) * TAU - Math.PI / 2, r = q % 2 ? 0.28 : 0.6; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } } else if (d === 1) { g.moveTo(cx, cy + 0.5); g.bezierCurveTo(cx - 0.95, cy - 0.1, cx - 0.45, cy - 0.75, cx, cy - 0.25); g.bezierCurveTo(cx + 0.45, cy - 0.75, cx + 0.95, cy - 0.1, cx, cy + 0.5); } else if (d === 2) { g.arc(cx, cy, 0.5, 0, TAU); } else if (d === 3) { g.moveTo(cx, cy - 0.55); g.lineTo(cx + 0.55, cy + 0.42); g.lineTo(cx - 0.55, cy + 0.42); } else g.roundRect(cx - 0.45, cy - 0.45, 0.9, 0.9, 0.14); g.closePath(); g.fill(); }
      // race track ring with a big star
      g.fillStyle = '#6a7088'; g.beginPath(); g.arc(0, 0, 2.85, 0, TAU); g.fill(); line('#ffffff', 0.09); g.setLineDash([0.4, 0.3]); g.beginPath(); g.arc(0, 0, 2.48, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = '#8ae0a0'; g.beginPath(); g.arc(0, 0, 2.1, 0, TAU); g.fill(); line('#ffffff', 0.12); g.stroke(); g.fillStyle = '#ffd84a'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU - Math.PI / 2, r = k % 2 ? 0.88 : 1.75; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; line('#ffd84a', 0.3); g.stroke(); g.fill(); g.fillStyle = '#5a4430'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.32, -0.05, 0.1, 0.16, 0, 0, TAU); g.fill(); } line('#5a4430', 0.09); g.beginPath(); g.arc(0, 0.18, 0.26, 0.2, Math.PI - 0.2); g.stroke();
    },
  },
  // ================================================================ 12. Clockwork Factory
  clock: {
    height(x, z) { const f = field(x, z); return f < 1.4 ? 0 : -0.25 * sm(1.4, 1.7, f) + sm(14, 40, f) * noise(x * 0.06, z * 0.06) * 3; },
    color(x, z, y) { const n = (0.86 + noise(x * 0.2, z * 0.2) * 0.2) * (1 - 0.25 * sm(16, 60, Math.hypot(x, z))); return [n, n, n * 1.02]; },
    tile: [7.2, 7.2, (g, R) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) PLATE(g, i * 2.4, j * 2.4, 2.4, 2.4, ['#7a7488', '#6e6a7e', '#827c90', '#767086'][(R() * 4) | 0]); }],
    paint(g, R) {
      // copper field plates
      g.fillStyle = '#4a3428'; g.beginPath(); g.roundRect(-7.3, -11.0, 14.6, 22, 0.6); g.fill(); const C = ['#d8a070', '#cc9262', '#e0ac7c', '#c48a5c']; for (let i = -3; i < 3; i++) for (let j = -5; j < 5; j++) PLATE(g, i * 2.36, j * 2.14, 2.36, 2.14, C[(R() * 4) | 0]);
      // warning stripes round the edge
      for (const [x, y, w, h] of [[-7.25, -10.95, 14.5, 0.36], [-7.25, 10.6, 14.5, 0.36], [-7.25, -10.95, 0.2, 21.9], [7.05, -10.95, 0.2, 21.9]]) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#ffc83a'; g.fillRect(x, y, w, h); g.fillStyle = '#4a3a3a'; for (let t = -1; t < w + h; t += 0.7) { g.beginPath(); g.moveTo(x + t - (w < 1 ? 0.4 : 0), y + (w < 1 ? t : 0)); if (w > 1) { g.lineTo(x + t + 0.35, y); g.lineTo(x + t, y + h); g.lineTo(x + t - 0.35, y + h); } else { g.lineTo(x + 1, y + t - 0.3); g.lineTo(x + 1, y + t + 0.05); g.lineTo(x - 0.4, y + t + 0.4); } g.fill(); } g.restore(); }
      // the great clock
      const gear = (x, y, r, n, c, a0 = 0) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = a0 + (i / (n * 4)) * TAU, q = i % 4 < 2 ? r : r * 0.86; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
      for (const [x, y, r, n, c] of [[-4.6, -6.4, 1.5, 12, 'rgba(110,66,40,.5)'], [4.7, 6.3, 1.7, 13, 'rgba(110,66,40,.5)'], [4.9, -5.6, 1.1, 10, 'rgba(110,66,40,.42)'], [-4.9, 5.4, 1.2, 10, 'rgba(110,66,40,.42)']]) { gear(x, y, r, n, c); g.fillStyle = 'rgba(224,172,124,1)'; g.beginPath(); g.arc(x, y, r * 0.42, 0, TAU); g.fill(); }
      gear(0.05, 0.1, 3.05, 20, 'rgba(50,30,24,.55)'); gear(0, 0, 3.0, 20, '#f0b04a'); g.fillStyle = '#b86a34'; g.beginPath(); g.arc(0, 0, 2.45, 0, TAU); g.fill(); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(0, 0, 2.28, 0, TAU); g.fill(); for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU, b = k % 5 === 0; g.strokeStyle = '#5a4034'; g.lineWidth = b ? 0.12 : 0.045; g.beginPath(); g.moveTo(Math.cos(a) * (b ? 1.78 : 2.0), Math.sin(a) * (b ? 1.78 : 2.0)); g.lineTo(Math.cos(a) * 2.14, Math.sin(a) * 2.14); g.stroke(); } gear(0, 0, 0.85, 12, '#e8d4ac'); g.strokeStyle = '#4a5a8a'; g.lineWidth = 0.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(-0.85, -0.75); g.stroke(); g.lineWidth = 0.14; g.beginPath(); g.moveTo(0, 0); g.lineTo(0.95, -1.45); g.stroke(); g.strokeStyle = '#e8584a'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.15, -0.5); g.lineTo(0.5, 1.75); g.stroke(); g.fillStyle = '#f0b04a'; g.beginPath(); g.arc(0, 0, 0.26, 0, TAU); g.fill(); g.fillStyle = '#fff0c8'; g.beginPath(); g.arc(-0.07, -0.08, 0.08, 0, TAU); g.fill();
      for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(60,36,30,.13)'; blob(g, (R() - 0.5) * 25, (R() - 0.5) * 30, 0.3 + R() * 0.8, R, 9, 0.3); g.fill(); }
    },
    smoke: [[-12.4, 10.6, -19.6], [13, 12.0, -20.6], [-20, 9.4, -25]],
  },
  // ================================================================ 13. Storm Castle
  storm: {
    edge(x, z) { return Math.min(field(x, z) - 3.2, Math.max(Math.abs(x) - 3.4, -(z + 19), z + 8), Math.hypot(x, (z + 22) * 1.1) - 9.5) + (noise(x * 0.5 + 3, z * 0.5) - 0.5) * 1.2; },
    cut(x, z) { return this.edge(x, z) > 1.5; },
    height(x, z) { const s = this.edge(x, z); return s < 0 ? 0 : -Math.pow(s / 1.5, 1.3) * 5; },
    color(x, z, y) { const s = this.edge(x, z), n = noise(x * 0.5, z * 0.5); return s < 0.1 ? mixC(mixC(lin(0x6c7aa8), lin(0x8a98c4), n), lin(0x6aa08a), sm(0.55, 0.75, noise(x * 0.8 + 5, z * 0.8)) * 0.6) : mixC(lin(0x5c6898), lin(0x3c4678), sm(0.1, 1.3, s)); },
    paint(g, R) {
      const C = ['#93a2d0', '#8594c4', '#a2b0da', '#7988b8', '#9aa8d4'];
      g.fillStyle = '#4a5688'; g.beginPath(); g.roundRect(-7.3, -10.9, 14.6, 21.8, 0.7); g.fill(); g.beginPath(); g.rect(-2.4, -16, 4.8, 6); g.fill();
      // castle paving in a woven pattern
      const st = (x, y, w, h) => { g.fillStyle = C[(R() * 5) | 0]; g.beginPath(); g.roundRect(x + 0.04, y + 0.04, w - 0.08, h - 0.08, 0.12); g.fill(); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.roundRect(x + 0.1, y + 0.08, w - 0.22, h * 0.25, 0.08); g.fill(); if (R() < 0.1) { g.strokeStyle = 'rgba(50,60,110,.6)'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(x + 0.1, y + h * 0.3); g.lineTo(x + w * 0.5, y + h * 0.55); g.lineTo(x + w * 0.8, y + h * 0.4); g.stroke(); } };
      const U = 0.8; g.save(); g.beginPath(); g.roundRect(-7.1, -10.7, 14.2, 21.4, 0.6); g.rect(-2.2, -16, 4.4, 5.4); g.clip(); for (let i = -10; i < 11; i++) for (let j = -21; j < 15; j++) { if (((i + j) % 4 + 4) % 4 === 0) st(i * U, j * U, U * 2, U); else if (((i + j) % 4 + 4) % 4 === 2) st(i * U, j * U, U, U * 2 > 0 ? U : U); else if (((i + j) % 4 + 4) % 4 === 3) st(i * U, j * U, U, U); } g.restore();
      // puddles with light in them
      for (let i = 0; i < 9; i++) { const x = (R() - 0.5) * 12, y = (R() - 0.5) * 20; if (Math.hypot(x, y) < 3.4) continue; g.fillStyle = 'rgba(120,190,255,.5)'; blob(g, x, y, 0.45 + R() * 0.6, R, 9, 0.25, 1.5); g.fill(); g.strokeStyle = 'rgba(220,240,255,.7)'; g.lineWidth = 0.04; g.stroke(); }
      // golden border with small bolts
      g.strokeStyle = '#ffd35a'; g.lineWidth = 0.2; g.beginPath(); g.roundRect(-6.95, -10.55, 13.9, 21.1, 0.6); g.stroke(); g.strokeStyle = '#fff2b0'; g.lineWidth = 0.06; g.stroke();
      const bolt = (x, y, s, c, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(0.18, -1); g.lineTo(-0.55, 0.12); g.lineTo(-0.06, 0.12); g.lineTo(-0.3, 1); g.lineTo(0.55, -0.22); g.lineTo(0.06, -0.22); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 0.14; g.strokeStyle = c; g.stroke(); g.fill(); g.restore(); };
      // the thunder shield
      g.fillStyle = 'rgba(40,48,92,.55)'; g.beginPath(); g.arc(0.04, 0.12, 2.88, 0, TAU); g.fill(); g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(0, 0, 2.85, 0, TAU); g.fill(); g.fillStyle = '#3a4a9a'; g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.fill(); g.fillStyle = '#5068c8'; g.beginPath(); g.arc(0, 0, 2.05, 0, TAU); g.fill(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.39; bolt(Math.cos(a) * 2.32, Math.sin(a) * 2.32, 0.2, '#8ad0ff', a + 1.57); }
      g.fillStyle = '#e8f0ff'; for (const [x, y, r] of [[-0.75, -0.55, 0.6], [0, -0.85, 0.75], [0.8, -0.55, 0.62], [0, -0.4, 0.75], [-0.5, -0.3, 0.5], [0.5, -0.3, 0.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } bolt(0.02, 0.75, 1.0, '#ffd84a');
      for (let i = 0; i < 40; i++) { const x = (R() < 0.5 ? -1 : 1) * (6.4 + R() * 1.2), y = (R() - 0.5) * 21; g.fillStyle = ['rgba(96,160,130,.7)', 'rgba(120,184,150,.65)'][i % 2]; blob(g, x, y, 0.2 + R() * 0.4, R, 9, 0.35); g.fill(); }
    },
    water: [{ kind: 'clouds', y: -13, box: [-150, -170, 150, 60], nx: 2, nz: 2, deep: 0x38447e, mid: 0x6a7cc0, shallow: 0xc4d2f4, flow: 1.6, fade: [50, 150, 0x7a8cc8] }],
  },
  // ================================================================ 14. Moon Garden
  moon: {
    craters: [[-13.4, -9, 3.0], [13.8, -4.6, 3.4], [-14.6, 6.4, 3.6], [14.2, 9.6, 2.8], [-24, -6, 4.2], [25, -15, 5], [-10, -22, 3.6], [12, -21, 3.2], [22, 5, 3.6]],
    pools: [[-11.6, -1.4, 2.6, 3.0]],
    pool(x, z) { const [a, b, c, d] = this.pools[0]; return (Math.hypot((x - a) / c, (z - b) / d) - 1 + (noise(x * 0.7, z * 0.7) - 0.5) * 0.15) * c; },
    height(x, z) { const f = field(x, z); let h = sm(3, 40, f) * (2 + noise(x * 0.06, z * 0.06) * 7) + (noise(x * 0.3, z * 0.3) - 0.4) * 0.6 * sm(0.8, 4, f); for (const [a, b, r] of this.craters) { const d = Math.hypot(x - a, z - b) / r; if (d < 1.7) h += (d < 1 ? -0.9 * (1 - d * d) + 0.5 * sm(0.55, 1, d) : 0.5 * (1 - sm(1, 1.7, d))) * r * 0.32; } const p = this.pool(x, z); return h * sm(0, 1.6, p) - (1 - sm(-0.9, 0.4, p)) * 0.7; },
    color(x, z, y) { const n = noise(x * 0.3, z * 0.3) * 0.6 + noise(x * 1.2, z * 1.2) * 0.4, p = this.pool(x, z); let c = mixC(lin(0x827ec0), lin(0xc0bcec), n); for (const [a, b, r] of this.craters) { const d = Math.hypot(x - a, z - b) / r; if (d < 0.95) c = mixC(c, lin(0x605ca4), 0.6 * (1 - sm(0.6, 0.95, d))); } return mixC(lin(0xf4f0ff), mixC(c, lin(0x9ad0c8), sm(0.62, 0.8, noise(x * 0.25 + 8, z * 0.25)) * 0.5), sm(0.1, 0.8, p)); },
    paint(g, R) {
      // raked silver sand
      g.fillStyle = '#6a64a8'; g.beginPath(); g.roundRect(-7.2, -10.9, 14.4, 21.8, 1.4); g.fill(); g.save(); g.beginPath(); g.roundRect(-6.8, -10.5, 13.6, 21, 1.1); g.clip(); g.fillStyle = '#d4d0f2'; g.fillRect(-8, -12, 16, 24);
      const rings = [[-3.9, -6.6], [4.1, -5.2], [3.8, 6.6], [-4.2, 5.4]]; g.lineWidth = 0.09; for (let y = -11; y < 11; y += 0.34) { g.strokeStyle = 'rgba(148,142,206,.5)'; g.beginPath(); for (let x = -7; x <= 7; x += 0.25) g.lineTo(x, y + Math.sin(x * 0.55 + y * 0.12) * 0.22); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); for (let x = -7; x <= 7; x += 0.25) g.lineTo(x, y + 0.1 + Math.sin(x * 0.55 + y * 0.12) * 0.22); g.stroke(); }
      for (const [x, y] of rings) { g.fillStyle = '#d4d0f2'; g.beginPath(); g.arc(x, y, 1.75, 0, TAU); g.fill(); for (let r = 0.7; r < 1.75; r += 0.26) { g.strokeStyle = 'rgba(148,142,206,.6)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x, y, r + 0.09, 0, TAU); g.stroke(); } g.fillStyle = '#8f8ac8'; blob(g, x, y + 0.06, 0.5, seeded(x * 9 + 90 | 0), 9, 0.15); g.fill(); g.fillStyle = '#b4b0e2'; blob(g, x, y - 0.03, 0.44, seeded(x * 9 + 90 | 0), 9, 0.15); g.fill(); } g.restore();
      g.strokeStyle = '#f4e2a8'; g.lineWidth = 0.13; g.beginPath(); g.roundRect(-6.95, -10.65, 13.9, 21.3, 1.2); g.stroke();
      // the phases of the moon around a big full moon
      g.fillStyle = '#3c3a86'; g.beginPath(); g.arc(0, 0, 3.0, 0, TAU); g.fill(); g.strokeStyle = '#f4e2a8'; g.lineWidth = 0.12; g.beginPath(); g.arc(0, 0, 2.9, 0, TAU); g.stroke(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU - Math.PI / 2, x = Math.cos(a) * 2.35, y = Math.sin(a) * 2.35, f = Math.cos((k / 8) * TAU); g.fillStyle = '#5c58a8'; g.beginPath(); g.arc(x, y, 0.34, 0, TAU); g.fill(); g.fillStyle = '#fff0b8'; g.beginPath(); const s = k <= 4 ? 1 : -1; g.arc(x, y, 0.34, -Math.PI / 2, Math.PI / 2, s < 0); g.ellipse(x, y, Math.abs(f) * 0.34, 0.34, 0, Math.PI / 2, -Math.PI / 2, (f > 0) === (s > 0) ? true : false); g.fill(); }
      g.fillStyle = '#ffeeb0'; g.beginPath(); g.arc(0, 0, 1.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(232,196,110,.55)'; for (const [x, y, r] of [[-0.7, -0.6, 0.32], [0.75, 0.55, 0.4], [0.5, -0.9, 0.2], [-0.95, 0.5, 0.2], [0, 1.1, 0.22]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.fillStyle = 'rgba(178,140,80,.85)'; g.beginPath(); g.ellipse(0, 0.35, 0.42, 0.36, 0, 0, TAU); g.ellipse(0, -0.18, 0.33, 0.29, 0, 0, TAU); g.fill(); for (const s of [-1, 1]) { g.save(); g.translate(s * 0.14, -0.62); g.rotate(s * 0.18); g.beginPath(); g.ellipse(0, 0, 0.1, 0.34, 0, 0, TAU); g.fill(); g.restore(); }
      // little stars and moon flowers
      for (let i = 0; i < 90; i++) { const x = (R() - 0.5) * 26, y = (R() - 0.5) * 30; if (field(x, y) < 0.9) continue; const s = 0.07 + R() * 0.05; g.fillStyle = ['#ffffff', '#fff0b0', '#b8f0ff'][i % 3]; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.8, s * 0.5, a, 0, TAU); g.fill(); } }
    },
    water: [{ y: -0.2, box: [-16, -6, -7, 4], nx: 50, nz: 50, deep: 0x5a78e0, shallow: 0xb8d8ff, flow: 0.05 }],
  },
  // ================================================================ 15. The Void Throne
  void: {
    edge(x, z) { return Math.min(field(x, z) - 2.6, Math.max(Math.abs(x) - 4.6, -(z + 17.5), z + 8)) + (noise(x * 0.6 + 11, z * 0.6) - 0.5) * 1.8; },
    cut(x, z) { return this.edge(x, z) > 1.4; },
    height(x, z) { const s = this.edge(x, z); return s < 0 ? 0 : -Math.pow(s / 1.4, 1.2) * 5.5; },
    color(x, z, y) { const s = this.edge(x, z), n = noise(x * 0.6, z * 0.6); return s < 0.05 ? mixC(lin(0x4a3488), lin(0x6a4cb0), n) : mixC(lin(0xc060e8), lin(0x2e1c66), sm(0.05, 0.7, s)); },
    paint(g, R) {
      g.fillStyle = '#1e1048'; g.beginPath(); g.roundRect(-7.2, -10.9, 14.4, 21.8, 0.4); g.fill(); g.beginPath(); g.rect(-3, -16, 6, 6); g.fill();
      const C = ['#7c6cc4', '#7060b4', '#8a78d0', '#685aac'], S = 1.72; for (let i = -4; i < 4; i++) for (let j = -10; j < 6; j++) { const x = i * S + 0.0, y = j * S + 0.34; if (y < -10.8 && Math.abs(x + S / 2) > 2.7) continue; if (y > 10.3) continue; const c = C[(R() * 4) | 0]; g.fillStyle = c; g.beginPath(); g.moveTo(x + 0.2, y + 0.05); g.lineTo(x + S - 0.2, y + 0.05); g.lineTo(x + S - 0.05, y + 0.2); g.lineTo(x + S - 0.05, y + S - 0.2); g.lineTo(x + S - 0.2, y + S - 0.05); g.lineTo(x + 0.2, y + S - 0.05); g.lineTo(x + 0.05, y + S - 0.2); g.lineTo(x + 0.05, y + 0.2); g.closePath(); g.fill(); g.strokeStyle = 'rgba(200,170,255,.28)'; g.lineWidth = 0.04; g.stroke(); g.strokeStyle = 'rgba(190,150,255,.22)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(x + 0.1 + R(), y + 0.1); g.bezierCurveTo(x + 0.4, y + 0.8, x + 1.2, y + 0.7, x + 0.6 + R(), y + S - 0.1); g.stroke(); g.fillStyle = '#e07aff'; g.beginPath(); g.arc(x, y, 0.09, 0, TAU); g.fill(); }
      // glowing cracks
      const crack = (x, y, a, l, w) => { for (let k = 0; k < l; k++) { const nx = x + Math.cos(a) * 0.5, ny = y + Math.sin(a) * 0.5; if (field(nx, ny) > 0.3) return; for (const [c, q] of [['rgba(255,90,224,.25)', w * 4], ['#ff6ae8', w * 1.4], ['#ffe0ff', w * 0.5]]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); } x = nx; y = ny; a += (R() - 0.5) * 1.1; if (R() < 0.18 && l > 4) crack(x, y, a + 0.9, 4, w * 0.7); } };
      crack(-6.5, -6.5, 0.4, 7, 0.07); crack(6.5, -3.2, 2.8, 7, 0.07); crack(-6.4, 5.4, -0.3, 6, 0.07); crack(6.3, 8.2, 3.5, 7, 0.07); crack(-2.6, 10.3, -1.2, 5, 0.06);
      g.strokeStyle = '#ffcb4a'; g.lineWidth = 0.17; g.beginPath(); g.roundRect(-6.95, -10.6, 13.9, 21.2, 0.35); g.stroke(); g.strokeStyle = '#ff8af0'; g.lineWidth = 0.05; g.stroke();
      // the void eye
      const q = g.createRadialGradient(0, 0, 0.3, 0, 0, 3.6); q.addColorStop(0, 'rgba(255,90,224,.9)'); q.addColorStop(0.75, 'rgba(160,60,240,.5)'); q.addColorStop(1, 'rgba(120,40,220,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); g.fill(); g.fillStyle = '#ffcb4a'; g.beginPath(); g.arc(0, 0, 2.9, 0, TAU); g.fill(); g.fillStyle = '#1a0c40'; g.beginPath(); g.arc(0, 0, 2.7, 0, TAU); g.fill(); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.save(); g.rotate(a); g.fillStyle = k % 2 ? '#c86aff' : '#ff6ae8'; g.beginPath(); g.moveTo(0, -2.6); g.lineTo(0.17, -2.2); g.lineTo(0, -1.85); g.lineTo(-0.17, -2.2); g.closePath(); g.fill(); g.restore(); } g.strokeStyle = '#8a5aff'; g.lineWidth = 0.08; g.beginPath(); g.arc(0, 0, 1.75, 0, TAU); g.stroke(); for (let t = 0; t < 3; t++) { g.strokeStyle = ['#ff6ae8', '#a85aff', '#6a4ae8'][t]; g.lineWidth = 0.2 - t * 0.03; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = (t / 3) * TAU + k * 0.14, r = 0.25 + k * 0.035; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); } g.fillStyle = '#ffe0ff'; g.beginPath(); g.arc(0, 0, 0.3, 0, TAU); g.fill();
    },
    water: [{ kind: 'clouds', y: -15, box: [-150, -170, 150, 60], nx: 2, nz: 2, deep: 0x140a38, mid: 0x3c2088, shallow: 0x7a48c0, flow: 0.8, fade: [45, 140, 0x5a3090] }],
  },
};
export const worldDef = (id) => DEFS[id];

// ---------------------------------------------------------------- Ground
class GroundMat extends THREE.MeshStandardMaterial {
  onBeforeCompile(sh) {
    if (this.defines.TILE) { sh.uniforms.tile = { value: this.userData.tile }; sh.uniforms.tileSize = { value: this.userData.size }; sh.fragmentShader = 'uniform sampler2D tile; uniform vec2 tileSize;\n' + sh.fragmentShader; }
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>',
      `diffuseColor.rgb = vColor.rgb;
       #ifdef TILE
       diffuseColor.rgb = texture2D(tile, (vMapUv - 0.5) * vec2(${PW}.0, ${PH}.0) / tileSize).rgb * vColor.rgb;
       #endif
       if (vMapUv.x > 0.0 && vMapUv.x < 1.0 && vMapUv.y > 0.0 && vMapUv.y < 1.0) { vec4 pt = texture2D(map, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, pt.rgb, pt.a); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1.0, roughness, vColor.a);');
  }
  customProgramCacheKey() { return 'cozyGround' + (this.defines.TILE ? 'T' : ''); }
}
function ground(def) {
  // fine squares near the field, big ones far away
  const axis = (a, b, near) => { const o = []; for (let v = 0, s = 0.55; v < b; s = v > near ? s * 1.12 : 0.55, v += s) o.push(v); const n = []; for (let v = 0.55, s = 0.55; v < -a; s = v > near ? s * 1.12 : 0.55, v += s) n.push(-v); return n.reverse().concat(o); };
  const X = axis(-95, 95, 15), Z = axis(-120, 40, 22), pos = [], col = [], uv = [], idx = [];
  for (const z of Z) for (const x of X) { const y = def.height(x, z), c = def.color(x, z, y); pos.push(x, y, z); col.push(c[0], c[1], c[2], def.gloss && def.shore(x, z) < 0 ? 1 : 0); uv.push(x / PW + 0.5, 0.5 - z / PH); }
  const n = X.length; for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { if (def.cut && def.cut((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2)) continue; const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const { c, g: ctx } = painter(); def.paint(ctx, seeded(4711)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mat = new GroundMat({ map: t, vertexColors: true, roughness: def.rough || 1 });
  if (def.tile) { const [tw, th, draw] = def.tile, k = document.createElement('canvas'); k.width = k.height = 512; const q = k.getContext('2d'); q.scale(512 / tw, 512 / th); draw(q, seeded(99)); const u = new THREE.CanvasTexture(k); u.colorSpace = THREE.SRGBColorSpace; u.wrapS = u.wrapT = THREE.RepeatWrapping; u.anisotropy = 8; mat.defines.TILE = 1; mat.userData.tile = u; mat.userData.size = new THREE.Vector2(tw, th); }
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------- Water with soft foam at the edge
const uTime = { value: 0 };
export const worldTime = uTime;
// What the surface looks like: water with foam, slow lava with a dark crust, or a sea of clouds
const SURFACE = {
  water: `void main(){ vec2 p = vW.xz * vec2(0.8, 1.15) - vec2(uTime * flow, 0.0);
        vec3 c = mix(shallow, deep, smoothstep(0.0, 0.55, vD));
        c = mix(c, vec3(1.0), (1.0 - smoothstep(0.02, 0.10, cell(p))) * 0.38);
        float e = vD + 0.03 * sin(uTime * 1.6 + vW.x * 1.7 + vW.z); c = mix(vec3(1.0), c, smoothstep(0.03, 0.10, e));
        gl_FragColor = vec4(c, smoothstep(-0.01, 0.03, e) * 0.93);`,
  lava: `float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i).x, h(i+vec2(1,0)).x, f.x), mix(h(i+vec2(0,1)).x, h(i+vec2(1,1)).x, f.x), f.y); }
      void main(){ vec2 p = vW.xz * vec2(0.3, 0.36) - vec2(uTime * flow, uTime * flow * 0.35); p += 0.35 * vec2(sn(p * 1.7 + uTime * 0.1), sn(p * 1.7 - 7.0));
        float k = cell(p), b = sn(p * 0.8 + 3.0);
        vec3 c = mix(shallow, deep, smoothstep(0.0, 0.20, k));
        c = mix(c, vec3(0.62, 0.10, 0.045), smoothstep(0.16, 0.5, k) * (0.55 + 0.4 * b));
        c += vec3(0.16, 0.07, 0.01) * (0.5 + 0.5 * sin(uTime * 0.9 + b * 9.0)) * (1.0 - smoothstep(0.0, 0.2, k));
        float e = vD + 0.04 * sin(uTime * 1.1 + vW.x * 1.3 + vW.z); c = mix(vec3(1.0, 0.93, 0.55), c, smoothstep(0.02, 0.35, e));
        c = mix(c, fadeC, smoothstep(fade.x, fade.y, length(vW.xz)));
        gl_FragColor = vec4(c, smoothstep(-0.02, 0.04, e));`,
  clouds: `float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i).x, h(i+vec2(1,0)).x, f.x), mix(h(i+vec2(0,1)).x, h(i+vec2(1,1)).x, f.x), f.y); }
      float puff(vec2 p){ vec2 i = floor(p), f = fract(p); float m = 0.0; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(float(x),float(y)), q = h(i+g), o = 0.5 + 0.3*sin(uTime*0.15 + 6.28*q); float r = 0.6 + 0.35*q.x, d = length(g + o - f) / r; m = max(m, sqrt(max(0.0, 1.0 - d*d))); } return m; }
      void main(){ vec2 p = vW.xz - vec2(uTime * flow, 0.0);
        float a = puff(p * 0.15), b = puff(p * 0.3 + 5.0), n = sn(p * 0.06);
        float v = max(a, b * 0.72) * 0.8 + (n - 0.5) * 0.5;
        vec3 c = mix(deep, midC, smoothstep(0.15, 0.55, v)); c = mix(c, shallow, smoothstep(0.42, 0.92, v));
        c = mix(c, fadeC, smoothstep(fade.x, fade.y, length(vW.xz)));
        gl_FragColor = vec4(c, 1.0);`,
};
function water(def, w) {
  const [x0, z0, x1, z1] = w.box, nx = w.nx || 110, nz = w.nz || 60, open = w.kind === 'clouds', pos = [], dep = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz; pos.push(x, w.y, z); dep.push(open ? 9 : w.y - def.height(x, z)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; if (Math.max(dep[a], dep[a + 1], dep[a + nx + 1], dep[a + nx + 2]) < 0) continue; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dep', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { uTime, deep: { value: new THREE.Color(w.deep) }, shallow: { value: new THREE.Color(w.shallow) }, flow: { value: w.flow }, fade: { value: new THREE.Vector2(...(w.fade || [1e5, 2e5])) }, fadeC: { value: new THREE.Color(w.fade ? w.fade[2] : 0) }, midC: { value: new THREE.Color(w.mid || 0xf7d3f3) } },
    vertexShader: 'attribute float dep; varying float vD; varying vec3 vW; void main(){ vD = dep; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `uniform float uTime; uniform vec3 deep; uniform vec3 shallow; uniform float flow; uniform vec2 fade; uniform vec3 fadeC; uniform vec3 midC; varying float vD; varying vec3 vW;
      vec2 h(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)))) * 43758.5453); }
      float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(float(x),float(y)), o = 0.5 + 0.42*sin(uTime*0.9 + 6.28*h(i+g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
      ${SURFACE[w.kind || 'water']}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = -1; return m;
}
function aurora() {
  const g = new THREE.PlaneGeometry(190, 46, 80, 1), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime },
    vertexShader: 'uniform float uTime; varying vec2 vU; void main(){ vU = uv; vec3 p = position; p.z += sin(p.x * 0.05 + uTime * 0.25) * 12.0; p.y += sin(p.x * 0.09 - uTime * 0.2) * 4.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float uTime; varying vec2 vU; void main(){ float r = 0.55 + 0.45 * sin(vU.x * 90.0 + sin(vU.x * 23.0 + uTime) * 3.0); float a = smoothstep(0.0, 0.25, vU.y) * smoothstep(1.0, 0.25, vU.y) * smoothstep(0.0, 0.15, vU.x) * smoothstep(1.0, 0.85, vU.x); vec3 c = mix(vec3(0.25, 1.0, 0.65), vec3(0.65, 0.4, 1.0), vU.y); gl_FragColor = vec4(c * a * r * 0.5, 1.0); }' }));
  m.position.set(0, 34, -120); return m;
}

// ---------------------------------------------------------------- Scenery files
const solid = new BodyMat({ vertexColors: true });
const thin = new BodyMat({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false });
const L = new Float32Array(256); { const c = new THREE.Color(); for (let i = 0; i < 256; i++) { c.setRGB(i / 255, 0, 0, THREE.SRGBColorSpace); L[i] = c.r; } }
function decodeWorld(buf) {
  const hl = new DataView(buf).getUint32(0, true), { geos, nodes } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), B = 4 + hl, root = new THREE.Group(), moving = [];
  const G = geos.map((m) => { const p = new Uint16Array(buf, B + m.P, m.v * 3), P = new Float32Array(m.v * 3); for (let i = 0; i < P.length; i++) P[i] = m.lo[i % 3] + p[i] * m.sc[i % 3]; return { P, N: new Int8Array(buf, B + m.N, m.v * 3), C: new Uint8Array(buf, B + m.C, m.v * 4), I: new Uint16Array(buf, B + m.I, m.i), v: m.v }; });
  for (const n of nodes) {
    let v = 0, q = 0; for (const [k] of n.m) { v += G[k].v; q += G[k].I.length; }
    const P = new Float32Array(v * 3), N = new Float32Array(v * 3), C = new Float32Array(v * 4), I = new Uint32Array(q); let a = 0, b = 0;
    for (const [k, ...m] of n.m) { // m = 3x4 matrix
      const s = G[k], x = [m[0], m[3], m[6]], y = [m[1], m[4], m[7]], z = [m[2], m[5], m[8]];
      const cr = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], cof = [cr([m[3], m[4], m[5]], [m[6], m[7], m[8]]), cr([m[6], m[7], m[8]], [m[0], m[1], m[2]]), cr([m[0], m[1], m[2]], [m[3], m[4], m[5]])];
      for (let i = 0; i < s.v; i++) {
        const X = s.P[i * 3], Y = s.P[i * 3 + 1], Z = s.P[i * 3 + 2], j = (a + i) * 3; P[j] = m[0] * X + m[3] * Y + m[6] * Z + m[9]; P[j + 1] = m[1] * X + m[4] * Y + m[7] * Z + m[10]; P[j + 2] = m[2] * X + m[5] * Y + m[8] * Z + m[11];
        const u = s.N[i * 3], w = s.N[i * 3 + 1], t = s.N[i * 3 + 2], nx = cof[0][0] * u + cof[1][0] * w + cof[2][0] * t, ny = cof[0][1] * u + cof[1][1] * w + cof[2][1] * t, nz = cof[0][2] * u + cof[1][2] * w + cof[2][2] * t, l = Math.hypot(nx, ny, nz) || 1; N[j] = nx / l; N[j + 1] = ny / l; N[j + 2] = nz / l;
        for (let c = 0; c < 4; c++) C[(a + i) * 4 + c] = c === 3 ? s.C[i * 4 + 3] / 255 : L[s.C[i * 4 + c]];
      }
      for (let i = 0; i < s.I.length; i++) I[b + i] = s.I[i] + a; a += s.v; b += s.I.length;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const o = new THREE.Mesh(g, n.a && n.a.thin ? thin : solid); o.position.fromArray(n.t); o.castShadow = !n.far && !(n.a && n.a.thin); o.receiveShadow = !n.far; root.add(o); if (n.a) moving.push({ o, a: n.a, p: o.position.clone(), r: o.rotation.clone(), k: Math.random() * 9 });
  }
  return { root, moving };
}

let current = null;
const cache = new Map();
export async function loadWorld(id) {
  if (!cache.has(id)) {
    const p = (async () => { const get = async () => { const r = await fetch(`assets/models/worlds/${id}.bin`); if (!r.ok) throw new Error('Arena file missing: ' + id); return r.arrayBuffer(); }; let b; try { b = await get(); } catch { b = await get(); } return b; })();
    p.catch(() => cache.delete(id)); cache.set(id, p);
  }
  return cache.get(id);
}
// Puts the arena in the scene and removes the one before it from memory
export async function showWorld(scene, id, stillWanted) {
  const buf = id ? await loadWorld(id) : null;
  if (!stillWanted()) return false;
  if (current) { scene.remove(current.root); current.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== solid && o.material !== thin) { if (o.material.map) o.material.map.dispose(); if (o.material.userData.tile) o.material.userData.tile.dispose(); o.material.dispose(); } }); current = null; }
  if (!id) return true;
  const def = DEFS[id], w = decodeWorld(buf); w.root.add(ground(def)); for (const q of def.water || []) w.root.add(water(def, q)); if (def.aurora) w.root.add(aurora());
  scene.add(w.root); current = { ...w, def }; return true;
}
const smokeP = new THREE.Vector3(), smokeV = new THREE.Vector3(), smokeC = new THREE.Color(0.97, 0.96, 0.95); let smokeT = 0;
export function updateWorld(time, dt, puff) {
  uTime.value = time; if (!current) return;
  for (const { o, a, p, r, k } of current.moving) {
    const s = time * (a.sp || 1) + k;
    if (a.k === 'spin') o.rotation[a.ax || 'z'] = r[a.ax || 'z'] + time * a.sp;
    else if (a.k === 'sway') { o.rotation.z = r.z + Math.sin(s) * a.a; o.rotation.x = r.x + Math.cos(s * 0.8) * a.a * 0.5; }
    else if (a.k === 'bob') { o.position.y = p.y + Math.sin(s) * a.a; o.rotation.z = r.z + Math.sin(s * 0.7) * 0.06; if (a.dx) { o.position.x = p.x + Math.sin(s * 0.13) * a.dx; o.rotation.y = r.y + (Math.cos(s * 0.13) > 0 ? 0 : Math.PI); } }
    else if (a.k === 'hop') { const h = Math.abs(Math.sin(s)); o.position.y = p.y + h * a.a; o.scale.set(1.05 - h * 0.08, 0.94 + h * 0.1, 1.05 - h * 0.08); }
    else if (a.k === 'swim') { o.position.set(p.x + Math.cos(s) * a.rx, p.y, p.z + Math.sin(s) * a.rz); o.rotation.y = Math.atan2(-Math.sin(s) * a.rx, Math.cos(s) * a.rz) ; }
    else if (a.k === 'rock') { o.rotation.z = r.z + Math.sin(s) * a.a; o.rotation.x = r.x + Math.cos(s * 0.7) * a.a * 0.6; o.position.y = p.y + Math.sin(s * 0.8) * a.y; }
    else if (a.k === 'track') { const q = time * a.sp + a.off; o.position.set(Math.cos(q) * a.rx, p.y, Math.sin(q) * a.rz); o.rotation.y = Math.atan2(-Math.sin(q) * a.rx, Math.cos(q) * a.rz); }
    else if (a.k === 'flash') { const q = (s * 1.0) % 1; o.visible = q < a.on && (q * 40) % 2 < 1.4; }
    else if (a.k === 'side') { o.position.x = p.x + Math.sin(s * 0.5) * a.a; o.position.y = p.y + Math.abs(Math.sin(s * 4)) * 0.06; o.rotation.z = Math.sin(s * 4) * 0.06; }
    else if (a.k === 'rise') { o.position.y = p.y + ((s * 0.9) % a.h); o.position.x = p.x + Math.sin(s * 1.3) * 0.2; }
    else if (a.k === 'drift') { o.position.x = ((p.x + time * a.sp + a.w) % (a.w * 2)) - a.w; o.position.y = p.y + Math.sin(s * 0.3) * 0.5; }
  }
  if (current.def.smoke && puff) { smokeT -= dt; if (smokeT < 0) { smokeT = 0.28; for (const q of current.def.smoke) puff.spawn(smokeP.fromArray(q), smokeV.set(0.5 + Math.random() * 0.4, 1.6, 0), smokeC, 0.7 + Math.random() * 0.5, 2.2, -0.6); } }
}
