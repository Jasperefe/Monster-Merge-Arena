// Arena themes: sky, light and ambient particles (the scenery is in worlds.js).
// The arena changes every 10 levels and cycles after the last theme.

import * as THREE from 'three';
import { t } from './i18n.js?v=20261225101327';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- Theme definitions
export const THEMES = [
  {
    id: 'meadow', world: 'meadow', name: 'GREEN MEADOW',
    sky: [0x3fa9ff, 0xa8e2ff, 0xe9f8ff], stars: 0, fog: 0xbfe8ff,
    hemi: [0xe4f4ff, 0x7a8f4c, 1.5], sun: [0xfff0d6, 2.6], exposure: 1.05,
    particles: 'pollen',
  },
  {
    id: 'desert', world: 'desert', name: 'SUNSET DUNES',
    sky: [0x86caff, 0xfff0d8, 0xfff0d8], stars: 0, fog: 0xf3d2a0,
    hemi: [0xfff1d8, 0xc9a066, 1.55], sun: [0xffdcaa, 2.8], exposure: 1.05,
    particles: 'sand',
  },
  {
    id: 'snow', world: 'snow', name: 'FROZEN PEAKS',
    sky: [0x6aa6e0, 0xd2ebff, 0xffffff], stars: 0, fog: 0xe2f1ff,
    hemi: [0xeaf6ff, 0x9ab4cc, 1.6], sun: [0xf2f8ff, 2.5], exposure: 1.0,
    particles: 'snow',
  },
  {
    id: 'lava', world: 'volcano', name: 'MAGMA CORE',
    sky: [0x9a6cc0, 0xffb296, 0xffe2b4], stars: 0, fog: 0xe89a74,
    hemi: [0xffe2d0, 0xc05a30, 1.6], sun: [0xffd0a0, 2.6], exposure: 1.05,
    particles: 'embers',
  },
  {
    id: 'night', world: 'grave', name: 'HAUNTED HOLLOW',
    sky: [0x3c3aa8, 0x8c7ce4, 0xd8b8f4], stars: 1, fog: 0x8a78c8,
    hemi: [0xd0ccff, 0x5a5088, 1.9], sun: [0xdfe4ff, 2.4], exposure: 1.1,
    particles: 'fireflies',
  },
  {
    id: 'cosmos', world: 'sky', name: 'CRYSTAL COSMOS',
    sky: [0x90a8ff, 0xe4ccff, 0xffe6f2], stars: 0, fog: 0xf0d4f6,
    hemi: [0xf4ecff, 0xc0a0e0, 1.6], sun: [0xfff0e0, 2.4], exposure: 1.0,
    particles: 'sparkles',
  },
];

// Arenas 7-14
THEMES.push(
  { id: 'candy', world: 'candy', sky: [0x8ad0ff, 0xffd6ea, 0xfff2e0], stars: 0, fog: 0xffd8e8, hemi: [0xfff0f6, 0xe8b8c8, 1.55], sun: [0xfff2dc, 2.4], exposure: 1.0, particles: 'sugar' },
  { id: 'pirate', world: 'pirate', sky: [0x3aa8ff, 0xaee8ff, 0xfff4d8], stars: 0, fog: 0xc4ecf8, hemi: [0xeaf8ff, 0xd8b078, 1.5], sun: [0xfff0d0, 2.7], exposure: 1.03, particles: 'pollen' },
  { id: 'sea', world: 'sea', sky: [0x1f6ac0, 0x4ab0e0, 0x8ae0e8], stars: 0, fog: 0x4aa4d4, hemi: [0xc8f0ff, 0x4a90b0, 1.75], sun: [0xe0fcff, 2.3], exposure: 1.02, particles: 'bubbles' },
  { id: 'jungle', world: 'jungle', sky: [0x4ac0d8, 0xc0f0d0, 0xf8f8c8], stars: 0, fog: 0xbfe8c0, hemi: [0xeaffe8, 0x5a7a3a, 1.5], sun: [0xfff0c0, 2.6], exposure: 1.03, particles: 'fireflies' },
  { id: 'toy', world: 'toy', sky: [0x8ab8ff, 0xd8e4ff, 0xfff0e0], stars: 0, fog: 0xe4e4fa, hemi: [0xfff6ee, 0xd8a878, 1.55], sun: [0xfff0d8, 2.4], exposure: 1.0, particles: 'confetti' },
  { id: 'clock', world: 'clock', sky: [0x5a6a9a, 0xe0b88a, 0xffe0a8], stars: 0, fog: 0xd8b088, hemi: [0xffeed8, 0x8a6a50, 1.55], sun: [0xffe0b0, 2.6], exposure: 1.04, particles: 'steam' },
  { id: 'storm', world: 'storm', sky: [0x24306a, 0x5a70b8, 0xa8b8e8], stars: 0, fog: 0x7a8cc8, hemi: [0xd0dcff, 0x4a5488, 1.85], sun: [0xe8ecff, 2.4], exposure: 1.08, particles: 'rain' },
  { id: 'moon', world: 'moon', sky: [0x1a1a58, 0x4a4aa8, 0xa898e0], stars: 1, fog: 0x7a78c0, hemi: [0xe0e0ff, 0x6a68a8, 1.8], sun: [0xf0f0ff, 2.4], exposure: 1.06, particles: 'sparkles' },
);
// The Void Throne: levels 141-150, home of the final boss
export const VOID_THEME = THEMES.length;
THEMES.push({ id: 'void', world: 'void', sky: [0x1a0c48, 0x5a2a9a, 0xc070d0], stars: 1, fog: 0x5a3090, hemi: [0xe8dcff, 0x5a3a8a, 1.9], sun: [0xfff0f8, 2.6], exposure: 1.1, particles: 'sparkles' });
export const themeIndex = (level) => Math.floor((level - 1) / 10) % THEMES.length;

// ---------------------------------------------------------------- Shaders & textures
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
// ---------------------------------------------------------------- Ambient particles
// spawn(theme, glow, puff, C, dt) called every frame
const acc = { v: 0 };
const SWEET = [[1, 0.42, 0.6], [1, 0.8, 0.25], [0.45, 0.85, 0.4], [0.4, 0.75, 1], [0.72, 0.5, 1]];
export function ambientParticles(theme, glow, puff, dt) {
  const rates = { pollen: 7, sand: 16, snow: 34, embers: 22, fireflies: 7, sparkles: 14, sugar: 14, bubbles: 9, confetti: 7, steam: 6, rain: 60 };
  const rate = rates[theme.particles] || 0;
  acc.v += rate * dt;
  const v = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  while (acc.v >= 1) {
    acc.v -= 1;
    switch (theme.particles) {
      case 'pollen':
        p.set(rand(-14, 14), rand(0.5, 4), rand(-14, 10));
        glow.spawn(p, v.set(rand(-0.5, 0.5), rand(0, 0.3), rand(-0.5, 0.5)), col.setRGB(1.2, 1.4, 0.5), rand(0.12, 0.2), rand(2.5, 4), -0.2);
        break;
      case 'sand':
        p.set(-16, rand(0.1, 2.5), rand(-14, 12));
        puff.spawn(p, v.set(rand(9, 14), rand(-0.2, 0.4), rand(-1, 1)), col.setRGB(0.95, 0.82, 0.6), rand(0.25, 0.6), rand(2, 3), 0);
        break;
      case 'snow':
        p.set(rand(-18, 18), rand(10, 16), rand(-18, 12));
        puff.spawn(p, v.set(rand(-0.3, 0.6), 0, rand(-0.3, 0.3)), col.setRGB(1, 1, 1), rand(0.12, 0.26), rand(5, 8), 4);
        break;
      case 'embers': {
        p.set(rand(-16, 16), rand(-1, 1), rand(-14, 12)); if (Math.abs(p.x) < 7) p.x += Math.sign(p.x || 1) * 7;
        glow.spawn(p, v.set(rand(-0.4, 0.4), rand(1, 2.5), rand(-0.4, 0.4)), col.setRGB(2.4, rand(0.5, 1.0), 0.15), rand(0.12, 0.26), rand(1.6, 2.8), -3);
        break;
      }
      case 'fireflies':
        p.set(rand(-9, 9) * (Math.random() < 0.7 ? 1 : 0.4) + (Math.random() < 0.5 ? -1 : 1) * 0, rand(0.4, 3), rand(-12, 10));
        if (Math.abs(p.x) < 5.5 && Math.random() < 0.7) p.x = Math.sign(p.x || 1) * rand(5.5, 8);
        glow.spawn(p, v.set(rand(-0.6, 0.6), rand(-0.2, 0.4), rand(-0.6, 0.6)), col.setRGB(1.1, 2.0, 0.5), rand(0.22, 0.32), rand(2, 3.5), 0);
        break;
      case 'sugar': case 'confetti': {
        const c = SWEET[(Math.random() * SWEET.length) | 0], q = theme.particles === 'sugar';
        p.set(rand(-16, 16), rand(9, 14), rand(-18, 10));
        puff.spawn(p, v.set(rand(-0.4, 0.5), q ? -0.4 : -0.2, rand(-0.3, 0.3)), q ? col.setRGB(1, 0.94, 0.98) : col.setRGB(...c), rand(0.12, 0.24), rand(5, 8), q ? 2 : 1.4);
        break;
      }
      case 'bubbles':
        p.set(rand(-16, 16), rand(0.2, 2), rand(-18, 10)); if (Math.abs(p.x) < 6) p.x += Math.sign(p.x || 1) * 6;
        glow.spawn(p, v.set(rand(-0.3, 0.3), rand(1.2, 2.2), rand(-0.2, 0.2)), col.setRGB(0.6, 1.1, 1.3), rand(0.14, 0.32), rand(3, 5), -0.3);
        break;
      case 'steam':
        p.set((Math.random() < 0.5 ? -1 : 1) * rand(8, 14), rand(0.2, 2.5), rand(-16, 10));
        puff.spawn(p, v.set(rand(-0.3, 0.3), rand(1, 1.8), 0), col.setRGB(1, 0.98, 0.95), rand(0.5, 1.0), rand(2, 3.2), -0.5);
        break;
      case 'rain':
        p.set(rand(-20, 20), rand(12, 16), rand(-22, 12));
        glow.spawn(p, v.set(-1.5, -20, 0), col.setRGB(0.5, 0.7, 1.2), rand(0.07, 0.13), 0.8, 6);
        break;
      case 'sparkles': {
        const pink = Math.random() < 0.5;
        p.set(rand(-20, 20), rand(-2, 10), rand(-20, 10));
        glow.spawn(p, v.set(0, rand(0.1, 0.5), 0), pink ? col.setRGB(2, 0.8, 1.8) : col.setRGB(0.7, 1.6, 2.2), rand(0.18, 0.34), rand(1, 2), 0);
        break;
      }
    }
  }
}

// Arena names shown to the player come from i18n.js
for (const th of THEMES) Object.defineProperty(th, 'name', { get: () => t(`ar_${th.id}`), enumerable: true });
