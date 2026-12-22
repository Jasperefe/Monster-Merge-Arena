// The arenas. Every arena is its own place: own ground shape, own painted floor, own scenery (small files made in the workshop).
import * as THREE from 'three';
import { BodyMat } from './cozy-core.js?v=20261222121254';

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
};
export const worldDef = (id) => DEFS[id];

// ---------------------------------------------------------------- Ground
class GroundMat extends THREE.MeshStandardMaterial {
  onBeforeCompile(sh) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>',
      `diffuseColor.rgb = vColor.rgb;
       if (vMapUv.x > 0.0 && vMapUv.x < 1.0 && vMapUv.y > 0.0 && vMapUv.y < 1.0) { vec4 pt = texture2D(map, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, pt.rgb, pt.a); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1.0, roughness, vColor.a);');
  }
  customProgramCacheKey() { return 'cozyGround'; }
}
function ground(def) {
  // fine squares near the field, big ones far away
  const axis = (a, b, near) => { const o = []; for (let v = 0, s = 0.55; v < b; s = v > near ? s * 1.12 : 0.55, v += s) o.push(v); const n = []; for (let v = 0.55, s = 0.55; v < -a; s = v > near ? s * 1.12 : 0.55, v += s) n.push(-v); return n.reverse().concat(o); };
  const X = axis(-95, 95, 15), Z = axis(-120, 40, 22), pos = [], col = [], uv = [], idx = [];
  for (const z of Z) for (const x of X) { const y = def.height(x, z), c = def.color(x, z, y); pos.push(x, y, z); col.push(c[0], c[1], c[2], def.gloss && def.shore(x, z) < 0 ? 1 : 0); uv.push(x / PW + 0.5, 0.5 - z / PH); }
  const n = X.length; for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const { c, g: ctx } = painter(); def.paint(ctx, seeded(4711)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(g, new GroundMat({ map: t, vertexColors: true, roughness: def.rough || 1 })); m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------- Water with soft foam at the edge
const uTime = { value: 0 };
export const worldTime = uTime;
function water(def, w) {
  const [x0, z0, x1, z1] = w.box, nx = 110, nz = 60, pos = [], dep = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz; pos.push(x, w.y, z); dep.push(w.y - def.height(x, z)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; if (Math.max(dep[a], dep[a + 1], dep[a + nx + 1], dep[a + nx + 2]) < 0) continue; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dep', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { uTime, deep: { value: new THREE.Color(w.deep) }, shallow: { value: new THREE.Color(w.shallow) }, flow: { value: w.flow } },
    vertexShader: 'attribute float dep; varying float vD; varying vec3 vW; void main(){ vD = dep; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `uniform float uTime; uniform vec3 deep; uniform vec3 shallow; uniform float flow; varying float vD; varying vec3 vW;
      vec2 h(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)))) * 43758.5453); }
      float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(float(x),float(y)), o = 0.5 + 0.42*sin(uTime*0.9 + 6.28*h(i+g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
      void main(){ vec2 p = vW.xz * vec2(0.8, 1.15) - vec2(uTime * flow, 0.0);
        vec3 c = mix(shallow, deep, smoothstep(0.0, 0.55, vD));
        c = mix(c, vec3(1.0), (1.0 - smoothstep(0.02, 0.10, cell(p))) * 0.38);
        float e = vD + 0.03 * sin(uTime * 1.6 + vW.x * 1.7 + vW.z); c = mix(vec3(1.0), c, smoothstep(0.03, 0.10, e));
        gl_FragColor = vec4(c, smoothstep(-0.01, 0.03, e) * 0.93);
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
  if (current) { scene.remove(current.root); current.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== solid && o.material !== thin) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); current = null; }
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
    else if (a.k === 'drift') { o.position.x = ((p.x + time * a.sp + a.w) % (a.w * 2)) - a.w; o.position.y = p.y + Math.sin(s * 0.3) * 0.5; }
  }
  if (current.def.smoke && puff) { smokeT -= dt; if (smokeT < 0) { smokeT = 0.28; for (const q of current.def.smoke) puff.spawn(smokeP.fromArray(q), smokeV.set(0.5 + Math.random() * 0.4, 1.6, 0), smokeC, 0.7 + Math.random() * 0.5, 2.2, -0.6); } }
}
