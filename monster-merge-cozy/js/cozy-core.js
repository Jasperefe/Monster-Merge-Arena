// Shared by the game and the character workshop: soft material, painted textures, gentle animation rig.
import * as THREE from 'three';
export const TAU = Math.PI * 2;

// One material for all solid parts. The 4th colour number says what it is: 0 soft fur, 0.1 shiny metal, above 0.2 glowing.
export class BodyMat extends THREE.MeshStandardMaterial {
  onBeforeCompile(sh) {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.a < 0.05 ? 0.88 : 0.32;')
      .replace('#include <emissivemap_fragment>', 'float glowK = max(0.0, vColor.a * 255.0 - 60.0) / 180.0; totalEmissiveRadiance += vColor.rgb * glowK;')
      .replace('#include <opaque_fragment>', RIM + '#include <opaque_fragment>');
  }
  customProgramCacheKey() { return 'cozyBody'; }
}
const RIM = `float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.4);
  outgoingLight += diffuseColor.rgb * rimF * 0.55 + vec3(1.0, 0.93, 0.85) * rimF * 0.10;
`;
export class SoftMat extends THREE.MeshStandardMaterial {
  onBeforeCompile(sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', RIM + '#include <opaque_fragment>'); }
  customProgramCacheKey() { return 'cozySoft'; }
}
// Painted parts (eyes, cheeks, tummies): the vertex colour says how much they shine by themselves
export class FaceMat extends THREE.MeshStandardMaterial {
  onBeforeCompile(sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * sampledDiffuseColor.rgb;'); }
  customProgramCacheKey() { return 'cozyFace'; }
}

// ---------------------------------------------------------------- Painted textures (drawn once, shared)
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const PAINT = {
  blush(g, w, h, col) { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.49); r.addColorStop(0, col + 'dd'); r.addColorStop(0.55, col + '99'); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(0, 0, w, h); },
  oval(g, w, h, col) { const r = g.createRadialGradient(w / 2, h / 2, w * 0.43, w / 2, h / 2, w * 0.49); r.addColorStop(0, col + 'ff'); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(0, 0, w, h); },
  // mood: sweet | angry | sleepy | glow ; side -1 = left on the picture
  eye(g, w, h, dark, warm, mood, side) {
    g.save();
    if (mood === 'angry') { g.beginPath(); const inn = h * 0.40, out = h * 0.08; g.moveTo(0, side < 0 ? out : inn); g.lineTo(w, side < 0 ? inn : out); g.lineTo(w, h); g.lineTo(0, h); g.clip(); }
    if (mood === 'sleepy') { g.beginPath(); g.rect(0, h * 0.36, w, h); g.clip(); }
    g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.47, h * 0.47, 0, 0, TAU); g.fillStyle = dark; g.fill(); g.save(); g.clip();
    const r = g.createRadialGradient(w / 2, h * 0.88, 4, w / 2, h * 0.84, w * 0.52); r.addColorStop(0, warm); r.addColorStop(0.5, warm + 'aa'); r.addColorStop(1, warm + '00'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.restore();
    if (mood === 'glow') { const q = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.4); q.addColorStop(0, '#ffffff'); q.addColorStop(0.45, warm); q.addColorStop(1, warm + '00'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.restore(); return; }
    g.fillStyle = '#fff'; const low = mood === 'sweet' ? 0 : 0.2;
    g.beginPath(); g.ellipse(w * 0.35, h * (0.3 + low), w * (0.155 - low * 0.2), h * (0.15 - low * 0.2), -0.3, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(w * 0.67, h * (0.62 + low * 0.5), w * 0.07, h * 0.065, 0, 0, TAU); g.fill(); g.restore();
    if (mood === 'sleepy') { g.strokeStyle = dark; g.lineWidth = h * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.06, h * 0.38); g.lineTo(w * 0.94, h * 0.38); g.stroke(); }
  },
  heart(g, w, h, col) { g.fillStyle = col; g.beginPath(); g.ellipse(w * 0.31, h * 0.41, w * 0.297, h * 0.37, 0, 0, TAU); g.ellipse(w * 0.69, h * 0.41, w * 0.297, h * 0.37, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(w * 0.055, h * 0.59); g.quadraticCurveTo(w * 0.23, h * 0.9, w * 0.5, h * 0.96); g.quadraticCurveTo(w * 0.77, h * 0.9, w * 0.945, h * 0.59); g.lineTo(w * 0.5, h * 0.3); g.fill(); },
  feath(g, w, h, a, b) { g.fillStyle = a; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.475, h * 0.475, 0, 0, TAU); g.fill(); g.strokeStyle = b; g.lineWidth = w * 0.032; g.lineCap = 'round'; for (const [y, n] of [[0.31, 3], [0.51, 4], [0.71, 3]]) for (let i = 0; i < n; i++) { g.beginPath(); g.arc(w / 2 + (i - (n - 1) / 2) * w * 0.2, y * h, w * 0.06, 0.3, Math.PI - 0.3); g.stroke(); } },
  bands(g, w, h, a, b) { g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.475, h * 0.475, 0, 0, TAU); g.clip(); g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = h * 0.03; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, (i * h) / 6 - 4); g.quadraticCurveTo(w / 2, (i * h) / 6 + 8, w, (i * h) / 6 - 4); g.stroke(); } g.restore(); },
  knit(g, w, h, a, b) { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(w / 2, 0, w / 2, h); g.strokeStyle = 'rgba(60,20,30,.20)'; g.lineWidth = 3; g.lineCap = 'round'; for (let x = 0; x < w; x += 16) for (let y = -8; y < h + 8; y += 12) { g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + 8, y + 8); g.lineTo(x + 14, y); g.stroke(); } },
  stripes(g, w, h, col) { g.strokeStyle = col; g.lineCap = 'round'; for (const [x, y, l, t] of [[0.5, 0.1, 0.3, 0.09], [0.36, 0.08, 0.2, 0.075], [0.64, 0.08, 0.2, 0.075]]) { g.lineWidth = w * t; g.beginPath(); g.moveTo(w * x, h * y); g.lineTo(w * (0.5 + (x - 0.5) * 0.8), h * (y + l)); g.stroke(); } for (const s of [-1, 1]) for (const y of [0.52, 0.68]) { g.lineWidth = h * 0.06; g.beginPath(); g.moveTo(w * (0.5 + s * 0.47), h * y); g.lineTo(w * (0.5 + s * 0.33), h * (y + 0.03)); g.stroke(); } },
  stars(g, w, h, a, b, n) { const gr = g.createLinearGradient(0, 0, w * 0.4, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); const R = seeded(77 + n); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, s = 1 + R() * R() * 5; g.fillStyle = ['#ffffff', '#ffe9a8', '#ffc6f0'][i % 3]; g.beginPath(); for (let k = 0; k < 8; k++) { const q = (k / 8) * TAU, r = k % 2 ? s * 0.4 : s * 1.3; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } g.fill(); } },
  dots(g, w, h, col, n, seed) { const R = seeded(seed || 5); g.fillStyle = col; for (let i = 0; i < n; i++) { const q = R() * TAU, r = Math.sqrt(R()) * 0.4; g.beginPath(); g.ellipse(w * (0.5 + Math.cos(q) * r), h * (0.5 + Math.sin(q) * r), w * (0.03 + R() * 0.05), h * (0.03 + R() * 0.05), 0, 0, TAU); g.fill(); } },
  cracks(g, w, h, col, seed) { const R = seeded(seed || 9); g.strokeStyle = col; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 8; for (let i = 0; i < 4; i++) { let x = w * (0.3 + R() * 0.4), y = h * (0.3 + R() * 0.4), a = R() * TAU, t = w * 0.035; for (let k = 0; k < 7; k++) { const nx = x + Math.cos(a) * w * 0.07, ny = y + Math.sin(a) * h * 0.07; if (nx < w * 0.06 || nx > w * 0.94 || ny < h * 0.06 || ny > h * 0.94) break; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (R() - 0.5) * 1.6; t *= 0.85; } } },
  grin(g, w, h, dark, teeth, glow) { g.fillStyle = dark; g.beginPath(); g.moveTo(w * 0.04, h * 0.2); g.quadraticCurveTo(w * 0.5, h * 0.5, w * 0.96, h * 0.2); g.quadraticCurveTo(w * 0.8, h * 0.96, w * 0.5, h * 0.96); g.quadraticCurveTo(w * 0.2, h * 0.96, w * 0.04, h * 0.2); g.fill(); g.save(); g.clip(); if (glow) { const r = g.createRadialGradient(w / 2, h, 2, w / 2, h, w * 0.45); r.addColorStop(0, glow); r.addColorStop(1, glow + '00'); g.fillStyle = r; g.fillRect(0, 0, w, h); } g.fillStyle = teeth; for (let i = 0; i < 7; i++) { const x = w * (0.08 + i * 0.14), y = h * (0.2 + 0.3 * Math.sin(((i + 0.5) / 7) * Math.PI) * 0.5); g.beginPath(); g.moveTo(x - w * 0.07, y - h * 0.12); g.lineTo(x + w * 0.07, y - h * 0.12); g.lineTo(x, y + h * 0.24); g.fill(); } g.restore(); },
  patch(g, w, h, col, tilt) { g.fillStyle = col; g.translate(w / 2, h / 2); g.rotate(tilt); g.beginPath(); g.ellipse(0, 0, w * 0.36, h * 0.46, 0, 0, TAU); g.fill(); },
  skull(g, w, h, col, dark) { g.fillStyle = col; g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.4, h * 0.36, 0, 0, TAU); g.fill(); g.fillRect(w * 0.3, h * 0.6, w * 0.4, h * 0.26); g.fillStyle = dark; g.beginPath(); g.ellipse(w * 0.34, h * 0.44, w * 0.11, h * 0.12, 0, 0, TAU); g.ellipse(w * 0.66, h * 0.44, w * 0.11, h * 0.12, 0, 0, TAU); g.fill(); g.fillRect(w * 0.42, h * 0.72, w * 0.03, h * 0.14); g.fillRect(w * 0.55, h * 0.72, w * 0.03, h * 0.14); },
};
const texCache = new Map();
// spec: [painter, width, height, ...args] ; opt: { rep: [x, y], rot }
export function paint(spec, opt) {
  const key = JSON.stringify([spec, opt || 0]);
  if (!texCache.has(key)) {
    const [name, w, h, ...args] = spec, c = document.createElement('canvas'); c.width = w; c.height = h;
    PAINT[name](c.getContext('2d'), w, h, ...args);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (opt) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opt.rep); t.rotation = opt.rot || 0; }
    texCache.set(key, t);
  }
  return texCache.get(key);
}
// All pictures of one character on one sheet
export function paintSheet({ w, h, list }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (const [[x, y], [name, pw, ph, ...args]] of list) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, pw, ph); g.clip(); PAINT[name](g, pw, ph, ...args); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Material from its short description
export function material(d) {
  let m;
  if (d.t === 'body') m = new BodyMat({ vertexColors: true });
  else if (d.t === 'face') m = new FaceMat({ map: paintSheet(d.sheet), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  else if (d.t === 'soft') m = new SoftMat({ vertexColors: true, roughness: 0.88 });
  else if (d.t === 'shine') m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.15 });
  else if (d.t === 'glow') m = new THREE.MeshStandardMaterial({ color: d.c, emissive: d.c, emissiveIntensity: d.i ?? 1, roughness: 0.4 });
  else if (d.t === 'lamp') { m = new THREE.MeshStandardMaterial({ vertexColors: true }); }
  else if (d.t === 'cloth') m = new SoftMat({ map: paint(d.x, d.o || { rep: [1, 1] }), roughness: 0.95 });
  else if (d.t === 'decal') { const map = paint(d.x); m = new THREE.MeshStandardMaterial({ map, color: d.k ?? 0xffffff, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, emissive: d.g || 0, emissiveMap: d.g ? map : null }); }
  if (d.n) m.name = d.n;
  if (d.n === 'eternusCrack') m.userData.crack = 1.3; // changes colour with the boss phase
  if (d.a !== undefined) { m.transparent = true; m.opacity = d.a; }
  return m;
}

// ---------------------------------------------------------------- Animation: one gentle rig, tracks only for the parts a character has
export function animate(root, o = {}) {
  const rest = {}, clips = [];
  root.traverse((q) => { if (q.name) rest[q.name] = { p: q.position.toArray(), r: q.quaternion.clone(), s: q.scale.toArray() }; });
  const P = (n, t, v) => rest[n] && new THREE.VectorKeyframeTrack(`${n}.position`, t, v.flatMap((k) => k.map((q, i) => rest[n].p[i] + q)));
  const S = (n, t, v) => rest[n] && new THREE.VectorKeyframeTrack(`${n}.scale`, t, v.flatMap((k) => (Array.isArray(k) ? k : [k, k, k]).map((q, i) => rest[n].s[i] * q)));
  const R = (n, t, v) => rest[n] && new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, t, v.flatMap((k) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...k)).multiply(rest[n].r).toArray()));
  const add = (name, d, tr) => clips.push(new THREE.AnimationClip(name, d, tr.filter(Boolean)));
  const T = (d, n) => Array.from({ length: n }, (_, i) => (d * i) / (n - 1)), O = [0, 0, 0], fly = o.fly, k = o.heavy ? 0.6 : 1;
  const flap = (d, n, a) => { if (o.noflap) return []; const t = T(d, n * 2 + 1), v = t.map((_, i) => (i % 2 ? a : -a * 0.35)); return [R('wingL', t, v.map((q) => [0, 0, q])), R('wingR', t, v.map((q) => [0, 0, -q]))]; };
  const spin = (n, d, turns = 1, ax = 1) => R(n, T(d, 5), [0, 1, 2, 3, 4].map((i) => { const v = [0, 0, 0]; v[ax] = (i / 4) * TAU * turns; return v; }));
  const orbits = (d, q = 1) => [spin('orbit', d, q), spin('ring', d, -0.5 * q || 0, 2), spin('fcrown', d, q)];
  const i5 = T(2.4, 5), idleFlap = o.beat || 5;
  add('Idle', 2.4, [
    S('body', i5, [1, [1.035, 0.97, 1.035], 1, [1.035, 0.97, 1.035], 1]), P('head', i5, [O, [0, -0.03, 0], O, [0, -0.03, 0], O]),
    R('head', i5, [O, [0, 0.1, 0.05], O, [0, -0.1, -0.05], O]), S('eyes', [0, 1.7, 1.77, 1.84, 2.4], [1, 1, [1, 0.08, 1], 1, 1]),
    R('earL', i5, [O, [0, 0, 0.09], O, [0, 0, -0.05], O]), R('earR', i5, [O, [0, 0, 0.05], O, [0, 0, -0.09], O]),
    R('armL', i5, [O, [0.06, 0, -0.1], O, [0.06, 0, -0.1], O]), R('armR', i5, [O, [0.06, 0, 0.1], O, [0.06, 0, 0.1], O]),
    R('tail', i5, [O, [0.05, 0.1, 0.14], O, [0.05, -0.1, -0.14], O]), R('btail', i5, [O, [0, 0.35, 0], O, [0, -0.35, 0], O]), R('cape', i5, [O, [0.08, 0, 0.03], O, [0.08, 0, -0.03], O]), R('tip', i5, [O, [0, 0, 0.16], O, [0, 0, -0.16], O]),
    S('star', i5, [1, 1.12, 1, 1.12, 1]), P('halo', i5, [O, [0, 0.05, 0], O, [0, 0.05, 0], O]), S('flame', T(2.4, 9), [1, [0.94, 1.12, 0.94], 1, [1.05, 0.93, 1.05], 1, [0.94, 1.12, 0.94], 1, [1.05, 0.93, 1.05], 1]),
    P('handL', i5, [O, [0, 0.18, 0.06], O, [0, -0.1, 0], O]), P('handR', i5, [O, [0, -0.1, 0], O, [0, 0.18, 0.06], O]),
    ...(fly || o.wings ? flap(2.4, idleFlap, o.amp || 0.5) : []), ...orbits(2.4),
  ]);
  const r5 = T(0.5, 5);
  add('Run', 0.5, [...(fly ? [R('rig', [0, 0.5], [[0.28, 0, 0], [0.28, 0, 0]]), ...flap(0.5, 2, 0.75)] : [
    P('rig', r5, [O, [0, 0.2 * k, 0], O, [0, 0.2 * k, 0], O]), R('rig', r5, [[0.1, 0, 0.1 * k], [0.1, 0, 0], [0.1, 0, -0.1 * k], [0.1, 0, 0], [0.1, 0, 0.1 * k]]),
    ...(rest.legL ? [] : [S('body', r5, [[1.12, 0.86, 1.12], [0.92, 1.1, 0.92], [1.12, 0.86, 1.12], [0.92, 1.1, 0.92], [1.12, 0.86, 1.12]])]),
    R('legL', r5, [[0.8, 0, 0], O, [-0.8, 0, 0], O, [0.8, 0, 0]]), R('legR', r5, [[-0.8, 0, 0], O, [0.8, 0, 0], O, [-0.8, 0, 0]]),
    R('armL', r5, [[-0.6, 0, 0], O, [0.6, 0, 0], O, [-0.6, 0, 0]]), R('armR', r5, [[0.6, 0, 0], O, [-0.6, 0, 0], O, [0.6, 0, 0]])]),
    R('cape', [0, 0.5], [[0.5, 0, 0], [0.5, 0, 0]]), R('orbit', [0, 0.5], [O, O])]);
  const h = o.heavy ? 1.5 : 1, p5 = [0, 0.2, 0.32, 0.46, 0.65].map((q) => q * h);
  add('Punch', 0.65 * h, [
    P('rig', p5, [O, [0, 0.05, -0.25], [0, 0.18, 0.6 * k], [0, 0.05, 0.2 * k], O]), R('rig', p5, [O, [-0.12, 0.2, 0], [0.18, -0.25, 0], [0.05, 0, 0], O]), S('body', p5, [1, [1.08, 0.9, 1.08], [0.94, 1.06, 1.04], 1, 1]), R('head', p5, [O, [-0.2, 0, 0], [0.2, 0, 0], O, O]),
    R('armR', p5, [O, [-2.3, 0, 0.25], [-0.7, 0, -0.3], [-0.35, 0, 0], O]), R('armL', p5, [O, [0.4, 0, -0.3], [-0.9, 0, 0], O, O]), S('star', p5, [1, 1.3, 1.9, 1.3, 1]), S('mouth', p5, [1, 1, 1.35, 1.1, 1]),
    P('handR', p5, [O, [0.1, 0.9, -0.3], [-0.5, -0.5, 0.9], [-0.2, -0.2, 0.4], O]), R('handR', p5, [O, [-0.9, 0, 0.3], [0.9, 0, -0.5], [0.4, 0, 0], O]), P('handL', p5, [O, [0, 0.5, -0.1], [0.3, -0.2, 0.8], O, O]), ...(fly || o.wings ? flap(0.65 * h, 2, 0.85) : []),
  ]);
  const h4 = [0, 0.09, 0.22, 0.4];
  add('HitReact', 0.4, [P('rig', h4, [O, [0, 0, -0.3 * k], [0, 0, -0.12 * k], O]), S('rig', h4, [1, [1.15, 0.82, 1.15], [0.95, 1.06, 0.95], 1]), S('eyes', h4, [1, [1.1, 0.15, 1], [1, 0.6, 1], 1])]);
  if (o.final) {
    const d = [0, 0.6, 1.8, 2.6, 3.0];
    add('Death', 3.0, [P('rig', d, [O, [0, 0.6, 0], [0, 1.4, 0], [0, 1.5, 0], [0, 1.5, 0]]), R('rig', d, [O, [-0.4, 0, 0.1], [0, 6, 0.2], [0, 14, 0.3], [0, 16, 0.3]]), S('rig', [0, 0.6, 1.8, 2.5, 3.0], [1, 1.08, 1, 0.25, 0.01]), P('fcrown', [0, 0.5, 1.5], [O, [0, 0.5, 0], [0.4, -2.5, 0.4]]), S('ring', [0, 1.2, 2], [1, 1.4, 0.01])]);
  } else {
    const d5 = [0, 0.2, 0.5, 0.75, 1.1], z = o.melt;
    add('Death', 1.1, z ? [S('body', d5, [1, [0.8, 1.25, 0.8], [1.3, 0.6, 1.3], [1.5, 0.2, 1.5], [1.7, 0.06, 1.7]]), S('eyes', d5, [1, [1.2, 1.2, 1], [1, 0.15, 1], [1, 0.1, 1], [1, 0.1, 1]])]
      : [P('rig', d5, [O, [0, 0.3, -0.1], [0, 0.1, -0.4], [0, 0.18, -0.5], [0, 0.12, -0.5]]), R('rig', d5, [O, [-0.3, 0, 0], [-1.4, 0, 0], [-1.3, 0, 0], [-1.5, 0, 0]]), S('eyes', d5, [1, [1.2, 1.2, 1], [1, 0.1, 1], [1, 0.08, 1], [1, 0.08, 1]]), S('orbit', d5, [1, 1, 0.5, 0.01, 0.01])]);
  }
  const w5 = T(0.9, 5);
  add('Dance', 0.9, [P('rig', w5, [O, [0, 0.4 * k, 0], O, [0, 0.4 * k, 0], O]), R('rig', w5, [[0, -0.3, 0.08], O, [0, 0.3, -0.08], O, [0, -0.3, 0.08]]), S('body', w5, [[1.08, 0.92, 1.08], 1, [1.08, 0.92, 1.08], 1, [1.08, 0.92, 1.08]]),
    R('armL', w5, [[0, 0, -1.5], [0, 0, -1.1], [0, 0, -1.5], [0, 0, -1.1], [0, 0, -1.5]]), R('armR', w5, [[0, 0, 1.1], [0, 0, 1.5], [0, 0, 1.1], [0, 0, 1.5], [0, 0, 1.1]]), P('handL', w5, [[0, 0.8, 0], [0, 1, 0], [0, 0.8, 0], [0, 1, 0], [0, 0.8, 0]]), P('handR', w5, [[0, 1, 0], [0, 0.8, 0], [0, 1, 0], [0, 0.8, 0], [0, 1, 0]]), ...(fly || o.wings ? flap(0.9, 3, 0.7) : []), ...orbits(0.9)]);
  return clips;
}
