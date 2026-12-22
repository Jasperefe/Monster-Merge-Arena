// Start screen: your best friends dance in the arena you reached, with a big PLAY button.
import * as THREE from 'three';
const SPOTS = [[0, 3.2, 1.12], [-2.5, 2.3, 1], [2.5, 2.3, 1], [-1.5, 5.2, 0.86], [1.6, 5.3, 0.86]]; // x, z, size
const NARROW = [[0, 2.6, 1.1], [-1.75, 0.6, 1], [1.75, 0.6, 1], [-1.05, 5.0, 0.84], [1.1, 5.1, 0.84]];
let actors = [], group = null;
export function menuCamera(aspect) {
  return aspect < 0.8 ? { pos: new THREE.Vector3(0, 3.7, 16.5), look: new THREE.Vector3(0, 1.75, 0) } : { pos: new THREE.Vector3(0, 3.1, 15), look: new THREE.Vector3(0, 1.15, 0) };
}
export function menuCast(save, tierInfo) {
  const d = save.discovered || {}, best = (l) => Math.max(1, d[l] || 0), out = [['melee', best('melee')], ['ranged', best('ranged')], ['mage', best('mage')]];
  out.push(['melee', best('melee') > 1 ? best('melee') - 1 : 2], ['ranged', best('ranged') > 1 ? best('ranged') - 1 : 2]);
  return out.map(([l, t]) => ({ model: tierInfo(l, t).model, fly: l === 'ranged' }));
}
export async function buildMenu(scene, cast, load, clone, aspect) {
  group = new THREE.Group(); const spots = aspect < 0.8 ? NARROW : SPOTS;
  await Promise.all(cast.map(async (c, i) => {
    const t = await load(c.model), o = clone(t.scene), h = 2.5 * spots[i][2], s = h / Math.max(t.fit.h, t.fit.w * 0.98), g = new THREE.Group();
    o.scale.setScalar(s); o.position.y = -t.fit.minY * s; g.add(o); g.position.set(spots[i][0], 0, spots[i][1]); g.rotation.y = -spots[i][0] * 0.1; o.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
    const mixer = new THREE.AnimationMixer(o), clip = (n) => mixer.clipAction(t.animations.find((a) => a.name === n)), idle = clip('Idle'), dance = clip('Dance'); idle.play(); mixer.update(Math.random() * 2);
    actors.push({ g, o, mixer, idle, dance, fly: c.fly, k: Math.random() * 6, next: 0.6 + i * 1.1, on: false, i }); group.add(g);
  }));
  scene.add(group);
}
const swap = (a, on) => { if (a.on === on) return; a.on = on; const [x, y] = on ? [a.idle, a.dance] : [a.dance, a.idle]; y.reset().play(); y.crossFadeFrom(x, 0.25, false); };
export function updateMenu(dt, time) {
  for (const a of actors) {
    a.next -= dt; if (a.next < 0) { swap(a, !a.on); a.next = a.on ? 1.8 + Math.random() : 3.5 + Math.random() * 4; }
    a.mixer.update(dt); a.g.position.y = a.fly ? 0.45 + Math.sin(time * 2.2 + a.k) * 0.14 : 0;
  }
}
// A tap on a friend makes it dance
export function pokeMenu(x, y, camera, w, h) {
  let best = null, bd = 0.09; const v = new THREE.Vector3();
  for (const a of actors) { v.copy(a.g.position); v.y += 1.2; v.project(camera); const dx = ((v.x + 1) / 2 - x / w) * (w / h), dy = (1 - v.y) / 2 - y / h, d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = a; } }
  if (best) { swap(best, true); best.next = 2.2; } return !!best;
}
export function closeMenu(scene) {
  if (!group) return; scene.remove(group);
  for (const a of actors) { a.mixer.stopAllAction(); a.mixer.uncacheRoot(a.o); a.o.traverse((m) => { if (m.skeleton) m.skeleton.dispose(); }); }
  actors = []; group = null;
}
