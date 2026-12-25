// Loads the finished cozy characters (small files made in the character workshop)
import * as THREE from 'three';
import { material, animate } from './cozy-core.js?v=20261225101327';

const lin = new Float32Array(256); { const c = new THREE.Color(); for (let i = 0; i < 256; i++) { c.setRGB(i / 255, 0, 0, THREE.SRGBColorSpace); lin[i] = c.r; } }
const ONE = new THREE.Matrix4();
export function decode(buf) {
  // File layout: header length, header (JSON), mesh data. Every point belongs to one bone and is stored in that bone's own space.
  const hl = new DataView(buf).getUint32(0, true), { nodes, meshes, opt, fit } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), B = 4 + hl;
  const bones = nodes.map((r) => { const g = new THREE.Bone(); g.name = r.n; g.position.fromArray(r.t); g.quaternion.fromArray(r.q); g.scale.fromArray(r.s); return g; });
  nodes.forEach((r, i) => { if (r.p >= 0) bones[r.p].add(bones[i]); });
  const animations = animate(bones[0], opt), scene = new THREE.Group(), skeleton = new THREE.Skeleton(bones, bones.map(() => ONE.clone())); scene.add(bones[0]);
  const unpack = (q, n, v) => { const a = new Uint16Array(buf, B + q.at, v * n), o = new Float32Array(v * n); for (let i = 0; i < o.length; i++) o[i] = q.lo[i % n] + a[i] * q.sc[i % n]; return new THREE.BufferAttribute(o, n); };
  for (const m of meshes) {
    const geo = new THREE.BufferGeometry(), si = new Uint8Array(m.v * 4), sw = new Uint8Array(m.v * 4), b = new Uint8Array(buf, B + m.B, m.v);
    for (let i = 0; i < m.v; i++) { si[i * 4] = b[i]; sw[i * 4] = 255; }
    geo.setAttribute('position', unpack(m.P, 3, m.v));
    const n = new Int8Array(buf, B + m.N, m.v * 3), N = new Float32Array(m.v * 3); for (let i = 0; i < N.length; i++) N[i] = n[i] / 127; geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (m.C !== undefined) { const c = new Uint8Array(buf, B + m.C, m.v * 4), C = new Float32Array(m.v * 4); for (let i = 0; i < C.length; i++) C[i] = i % 4 === 3 ? c[i] / 255 : m.d.t === 'body' ? lin[c[i]] : c[i] / 255; geo.setAttribute('color', new THREE.BufferAttribute(C, 4)); }
    if (m.U) geo.setAttribute('uv', unpack(m.U, 2, m.v));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, B + m.I, m.i), 1));
    const mesh = new THREE.SkinnedMesh(geo, material(m.d)); mesh.renderOrder = m.o; mesh.frustumCulled = false; if (m.d.t === 'decal' || m.d.t === 'face') mesh.userData.keepShadow = true;
    mesh.bind(skeleton, ONE); scene.add(mesh);
  }
  return { scene, animations, fit };
}
// Every character that exists as a file; f = it flies
const FLY = 'R1 R2 R3 R4 R5 R6 R7 R8 R9 R10 R11 R12 R13 R14 R15'.split(' ').map((q) => 'C_' + q).concat('P_Bat_Eye P_Bat_Sand P_Bat_Frost P_Wisp_Fire P_Wisp_Crystal P_Pumpkin Flying_Squidle Flying_Ghost_Skull Flying_Tribal Flying_Hywirl B_Sky P_Wisp_Candy P_Parrot P_Jelly P_Balloon P_Bulb P_Cloud P_Wisp_Star P_Wisp_Void B_Dragon'.split(' '));
const flySet = new Set(FLY);
export const cozyFlying = (name) => flySet.has(name);
export async function loadCozy(name) {
  const get = async () => { const r = await fetch(`assets/models/cozy/${name}.bin`); if (!r.ok) throw new Error('Character file missing: ' + name); return r.arrayBuffer(); };
  let buf; try { buf = await get(); } catch { buf = await get(); } // one retry on a shaky connection
  return decode(buf);
}
