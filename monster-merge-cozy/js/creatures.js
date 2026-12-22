// Small props for the arenas (the characters live in cozy.js)
import * as THREE from "three";
var TAU = Math.PI * 2;
var geoCache = /* @__PURE__ */ new Map();
function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}
var sphere = (seg = 20) => geo("s" + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
var cone = (seg = 10) => geo("c" + seg, () => new THREE.ConeGeometry(1, 1, seg));
var cyl = (seg = 12) => geo("y" + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg));
var torus = () => geo("t", () => new THREE.TorusGeometry(1, 0.32, 10, 24));
function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
}
function M(g, m, opts = {}) {
  const mesh = new THREE.Mesh(g, m);
  if (opts.p) mesh.position.set(...opts.p);
  if (opts.r) mesh.rotation.set(...opts.r);
  if (opts.s !== void 0) Array.isArray(opts.s) ? mesh.scale.set(...opts.s) : mesh.scale.setScalar(opts.s);
  return mesh;
}
function G(name, p = [0, 0, 0], r = [0, 0, 0]) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...p);
  g.rotation.set(...r);
  return g;
}
var Anim = class {
  constructor(root) {
    this.rest = {};
    root.traverse((o) => {
      if (o.name) this.rest[o.name] = { p: o.position.toArray(), r: [o.rotation.x, o.rotation.y, o.rotation.z], s: o.scale.toArray() };
    });
    this.clips = [];
  }
  P(node, times, offs) {
    const b = this.rest[node].p;
    return new THREE.VectorKeyframeTrack(`${node}.position`, times, offs.flatMap((o) => [b[0] + o[0], b[1] + o[1], b[2] + o[2]]));
  }
  R(node, times, offs) {
    const b = this.rest[node].r;
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    const out = [];
    for (const o of offs) {
      q.setFromEuler(e.set(b[0] + o[0], b[1] + o[1], b[2] + o[2]));
      out.push(q.x, q.y, q.z, q.w);
    }
    return new THREE.QuaternionKeyframeTrack(`${node}.quaternion`, times, out);
  }
  S(node, times, ks) {
    const b = this.rest[node].s;
    return new THREE.VectorKeyframeTrack(`${node}.scale`, times, ks.flatMap((k) => Array.isArray(k) ? [b[0] * k[0], b[1] * k[1], b[2] * k[2]] : [b[0] * k, b[1] * k, b[2] * k]));
  }
  add(name, duration, tracks) {
    this.clips.push(new THREE.AnimationClip(name, duration, tracks.filter(Boolean)));
  }
};
var T = (dur, n) => Array.from({ length: n }, (_, i) => dur * i / (n - 1));
function buildSnowman() {
  const snow = mat(16186367, { roughness: 0.7 });
  const coal = mat(1710626, { roughness: 0.6 });
  const wood = mat(6964258, { roughness: 0.9 });
  const root = G("root");
  const rig = G("rig");
  root.add(rig);
  rig.add(M(sphere(22), snow, { p: [0, 0.82, 0], s: [0.92, 0.82, 0.92] }));
  const mid = G("mid", [0, 1.62, 0]);
  rig.add(mid);
  mid.add(M(sphere(20), snow, { p: [0, 0.35, 0], s: 0.66 }));
  for (const y of [0.55, 0.25, -0.05]) mid.add(M(sphere(8), coal, { p: [0, y, 0.64 - Math.abs(y - 0.25) * 0.1], s: 0.075 }));
  const scarfM = mat(15218250, { roughness: 0.8 });
  mid.add(M(torus(), scarfM, { p: [0, 0.92, 0], r: [Math.PI / 2, 0, 0], s: [0.46, 0.46, 0.5] }));
  mid.add(M(cyl(6), scarfM, { p: [0.28, 0.62, 0.38], r: [0.3, 0, 0.25], s: [0.09, 0.5, 0.04] }));
  const head = G("head", [0, 2.95, 0]);
  rig.add(head);
  head.add(M(sphere(20), snow, { s: 0.48 }));
  head.add(M(cone(10), mat(16747039, { roughness: 0.6 }), { p: [0, -0.02, 0.62], r: [Math.PI / 2, 0, 0], s: [0.08, 0.38, 0.08] }));
  const sEyes = G("eyes", [0, 0.12, 0.41]);
  head.add(sEyes);
  for (const x of [-0.16, 0.16]) sEyes.add(M(sphere(8), coal, { p: [x, 0, 0], s: 0.065 }));
  for (let i = 0; i < 5; i++) {
    const a = -0.6 + i * 0.3;
    head.add(M(sphere(6), coal, { p: [Math.sin(a) * 0.24, -0.2 - Math.cos(a * 1.2) * 0.04, 0.42], s: 0.04 }));
  }
  for (const x of [-1, 1]) head.add(M(cyl(6), coal, { p: [x * 0.16, 0.25, 0.42], r: [0, 0, x * 0.4 + Math.PI / 2], s: [0.03, 0.14, 0.03] }));
  const hat = mat(2236972, { roughness: 0.5 });
  head.add(M(cyl(16), hat, { p: [0, 0.4, 0], s: [0.46, 0.05, 0.46] }));
  head.add(M(cyl(16), hat, { p: [0, 0.66, 0], s: [0.3, 0.5, 0.3] }));
  head.add(M(cyl(16), mat(3836648), { p: [0, 0.48, 0], s: [0.31, 0.1, 0.31] }));
  for (const side of [-1, 1]) {
    const arm = G(side < 0 ? "armL" : "armR", [side * 0.55, 2.15, 0]);
    rig.add(arm);
    arm.add(M(cyl(6), wood, { p: [side * 0.45, 0.18, 0], r: [0, 0, side * -1.15], s: [0.05, 1, 0.05] }));
    arm.add(M(cyl(6), wood, { p: [side * 0.82, 0.48, 0], r: [0, 0, side * -0.3], s: [0.035, 0.32, 0.035] }));
    arm.add(M(cyl(6), wood, { p: [side * 0.92, 0.3, 0], r: [0, 0, side * -1.7], s: [0.035, 0.28, 0.035] }));
  }
  const A = new Anim(root);
  A.add("Idle", 2, [
    A.R("rig", T(2, 3), [[0, 0, 0.02], [0, 0, -0.02], [0, 0, 0.02]]),
    A.R("mid", [0, 0.2, 1.2, 2], [[0, 0, 0.05], [0, 0, 0.06], [0, 0, -0.06], [0, 0, 0.05]]),
    A.R("head", [0, 0.4, 0.9, 1.4, 2], [[0, 0.1, -0.05], [0, 0.35, 0], [0, 0.3, 0.05], [0, -0.25, 0.05], [0, 0.1, -0.05]]),
    A.R("armL", T(2, 5), [[0, 0, 0], [0, 0, 0.12], [0, 0, 0], [0, 0, 0.05], [0, 0, 0]]),
    A.R("armR", T(2, 5), [[0, 0, 0], [0, 0, -0.05], [0, 0, 0], [0, 0, -0.12], [0, 0, 0]]),
    A.S("eyes", [0, 1.5, 1.57, 1.64, 2], [1, 1, [1, 0.1, 1], 1, 1])
  ]);
  const hp = [0, 0.12, 0.28, 0.42, 0.5];
  A.add("Run", 0.5, [
    A.P("rig", hp, [[0, 0, 0], [0, 0.25, 0], [0, 0.4, 0], [0, 0.05, 0], [0, 0, 0]]),
    A.S("rig", hp, [[1.08, 0.92, 1.08], [0.96, 1.05, 0.96], [1, 1, 1], [1.04, 0.96, 1.04], [1.08, 0.92, 1.08]]),
    A.R("rig", [0, 0.5], [[0.12, 0, 0], [0.12, 0, 0]]),
    A.R("head", hp, [[0.05, 0, 0], [-0.1, 0, 0], [-0.05, 0, 0], [0.12, 0, 0], [0.05, 0, 0]]),
    A.R("armL", T(0.5, 3), [[0.4, 0, 0.2], [-0.4, 0, -0.1], [0.4, 0, 0.2]]),
    A.R("armR", T(0.5, 3), [[-0.4, 0, -0.2], [0.4, 0, 0.1], [-0.4, 0, -0.2]])
  ]);
  const sw = [0, 0.22, 0.34, 0.45, 0.7];
  A.add("Punch", 0.7, [
    A.R("armR", sw, [[0, 0, 0], [0.7, -0.9, 0.6], [-0.9, 1, -0.3], [-0.6, 0.7, -0.2], [0, 0, 0]]),
    A.R("armL", sw, [[0, 0, 0], [-0.3, 0, -0.3], [0.3, 0, 0.2], [0.1, 0, 0.1], [0, 0, 0]]),
    A.R("rig", sw, [[0, 0, 0], [-0.12, 0.35, 0], [0.22, -0.35, 0], [0.12, -0.2, 0], [0, 0, 0]]),
    A.R("head", sw, [[0, 0, 0], [-0.1, 0.2, 0], [0.15, -0.25, 0], [0.05, -0.1, 0], [0, 0, 0]])
  ]);
  A.add("HitReact", 0.45, [
    A.R("rig", T(0.45, 5), [[0, 0, 0], [-0.3, 0, 0.15], [0.08, 0, -0.06], [-0.02, 0, 0.02], [0, 0, 0]]),
    A.R("head", T(0.45, 5), [[0, 0, 0], [-0.3, 0.3, 0.3], [0.1, -0.1, -0.1], [0, 0, 0], [0, 0, 0]]),
    A.R("mid", T(0.45, 4), [[0, 0, 0], [0, 0, -0.12], [0, 0, 0.06], [0, 0, 0]]),
    A.S("eyes", T(0.45, 3), [1, [1, 0.15, 1], 1])
  ]);
  A.add("Death", 1.1, [
    A.P("head", [0, 0.25, 0.6, 0.85, 1.1], [[0, 0, 0], [0.2, 0.45, 0.15], [0.8, -1.7, 0.5], [1.05, -2, 0.6], [1.2, -2.05, 0.65]]),
    A.R("head", [0, 0.6, 1.1], [[0, 0, 0], [0.6, 1.8, 1.4], [0.8, 2.6, 2.4]]),
    A.R("mid", [0, 0.3, 1.1], [[0, 0, 0], [0, 0, 0.2], [0, 0, -0.35]]),
    A.R("armL", [0, 0.3, 1.1], [[0, 0, 0], [0, 0, 0.5], [0, 0, 1]]),
    A.R("armR", [0, 0.3, 1.1], [[0, 0, 0], [0, 0, -0.5], [0, 0, -1]]),
    A.S("rig", [0, 0.5, 0.8, 1.1], [1, 1, [1.12, 0.78, 1.12], [1.15, 0.72, 1.15]]),
    A.S("eyes", [0, 0.3, 1.1], [1, [1, 0.1, 1], [1, 0.1, 1]])
  ]);
  A.add("Dance", 0.9, [
    A.R("rig", T(0.9, 5), [[0, 0, 0], [0, 1.57, 0.1], [0, 3.14, 0], [0, 4.71, -0.1], [0, 6.28, 0]]),
    A.P("rig", T(0.9, 5), [[0, 0, 0], [0, 0.25, 0], [0, 0, 0], [0, 0.25, 0], [0, 0, 0]]),
    A.R("armL", T(0.9, 3), [[0, 0, -0.8], [0, 0, 0.2], [0, 0, -0.8]]),
    A.R("armR", T(0.9, 3), [[0, 0, 0.8], [0, 0, -0.2], [0, 0, 0.8]])
  ]);
  return { scene: root, animations: A.clips };
}
var faceGeos = null;
function pumpkinFace() {
  if (faceGeos) return faceGeos;
  const tri = new THREE.Shape();
  tri.moveTo(-0.5, -0.4);
  tri.lineTo(0.5, -0.4);
  tri.lineTo(0, 0.5);
  tri.closePath();
  const mouth = new THREE.Shape();
  mouth.moveTo(-1, 0.2);
  const teeth = [[-0.75, -0.15], [-0.5, 0.1], [-0.25, -0.25], [0, 0.05], [0.25, -0.25], [0.5, 0.1], [0.75, -0.15], [1, 0.2]];
  for (const [x, y] of teeth) mouth.lineTo(x, y);
  mouth.quadraticCurveTo(0, -0.95, -1, 0.2);
  faceGeos = { tri: new THREE.ShapeGeometry(tri), mouth: new THREE.ShapeGeometry(mouth) };
  return faceGeos;
}
function buildPumpkinHead(glow = 16765498) {
  const g = new THREE.Group();
  const orange = mat(16747039, { roughness: 0.55 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    g.add(M(sphere(16), orange, { p: [Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32], s: [0.36, 0.52, 0.36] }));
  }
  g.add(M(sphere(14), orange, { s: [0.5, 0.5, 0.5] }));
  g.add(M(cyl(6), mat(3832362), { p: [0, 0.55, 0], r: [0.2, 0, 0.2], s: [0.07, 0.25, 0.07] }));
  const f = pumpkinFace();
  const fm = new THREE.MeshBasicMaterial({ color: glow, side: THREE.DoubleSide });
  for (const x of [-0.24, 0.24]) g.add(M(f.tri, fm, { p: [x, 0.14, 0.685], s: 0.16 }));
  g.add(M(f.mouth, fm, { p: [0, -0.16, 0.69], s: [0.3, 0.2, 1] }));
  return g;
}
function snowmanProp() {
  return buildSnowman().scene;
}
export {
  buildPumpkinHead,
  snowmanProp
};
