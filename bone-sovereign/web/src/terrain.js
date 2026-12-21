// Height field, biome colours and collision helpers for the overworld.
import * as THREE from 'three';
import { WORLD, REGIONS, REGION, ROADS } from './data.js';

// ---------------------------------------------------------------- noise
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const perm = new Uint8Array(512);
{
  const r = rng(1214);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const grad = (h, x, y) => ((h & 1) ? -x : x) + ((h & 2) ? -y : y) * 0.9;
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
export function noise(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
  x -= Math.floor(x); y -= Math.floor(y);
  const u = fade(x), v = fade(y);
  const a = perm[X] + Y, b = perm[X + 1] + Y;
  const l1 = grad(perm[a], x, y) + u * (grad(perm[b], x - 1, y) - grad(perm[a], x, y));
  const l2 = grad(perm[a + 1], x, y - 1) + u * (grad(perm[b + 1], x - 1, y - 1) - grad(perm[a + 1], x, y - 1));
  return l1 + v * (l2 - l1);
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 1, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- roads
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  const x = ax + dx * t - px, z = az + dz * t - pz;
  return Math.sqrt(x * x + z * z);
}
export function roadDist(x, z) {
  let d = 1e9;
  for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) {
    d = Math.min(d, segDist(x, z, r[i][0], r[i][1], r[i + 1][0], r[i + 1][1]));
  }
  return d;
}

// ---------------------------------------------------------------- raw height
export function rawHeight(x, z) {
  let h = fbm(x * 0.0035 + 3, z * 0.0035 - 7) * 26 + fbm(x * 0.016, z * 0.016) * 4 + 6;
  const d = Math.max(Math.abs(x), Math.abs(z));
  const e = smooth(600, 790, d);
  h += e * e * 150 + e * Math.abs(fbm(x * 0.01, z * 0.01)) * 60;
  const hl = REGION.hills;
  const dh = Math.hypot(x - hl.x, z - hl.z);
  h += (1 - smooth(40, 200, dh)) * 20 + (1 - smooth(60, 160, dh)) * Math.abs(fbm(x * 0.03, z * 0.03)) * 18;
  const lk = REGION.lake;
  const dl = Math.hypot(x - lk.x, z - lk.z) + fbm(x * 0.02, z * 0.02) * 18;
  h = mix(h, Math.min(h, -6 + dl * 0.03), 1 - smooth(lk.r * 0.62, lk.r * 1.0, dl));
  for (const r of REGIONS) {
    if (!r.flat) continue;
    const dd = Math.hypot(x - r.x, z - r.z);
    h = mix(h, r.h, 1 - smooth(r.r * 0.8, r.r * 1.35, dd));
  }
  const rd = roadDist(x, z);
  if (rd < 14) h = mix(h, h * 0.92 + 0.6, (1 - smooth(4, 14, rd)) * 0.5);
  return h;
}

// ---------------------------------------------------------------- grid + exact ground
const N = WORLD.cells, HALF = WORLD.half, CELL = (HALF * 2) / N;
export const heights = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
  heights[j * (N + 1) + i] = rawHeight(-HALF + i * CELL, -HALF + j * CELL);
}
const H = (i, j) => heights[Math.min(N, Math.max(0, j)) * (N + 1) + Math.min(N, Math.max(0, i))];

export function terrainAt(x, z) {
  const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL;
  const i = Math.floor(fx), j = Math.floor(fz);
  const u = fx - i, v = fz - j;
  if (u + v <= 1) return H(i, j) + u * (H(i + 1, j) - H(i, j)) + v * (H(i, j + 1) - H(i, j));
  return H(i + 1, j + 1) + (1 - u) * (H(i, j + 1) - H(i + 1, j + 1)) + (1 - v) * (H(i + 1, j) - H(i + 1, j + 1));
}

export function regionAt(x, z) {
  let best = null, bd = 1e9;
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.x, z - r.z) / r.r;
    if (d < 1 && d < bd) { bd = d; best = r; }
  }
  return best;
}

// ---------------------------------------------------------------- biome colour
const C = s => new THREE.Color(s);
const COL = {
  grass: C('#5f7f37'), grass2: C('#75903f'), forest: C('#3c5a2a'), dry: C('#8b7d55'),
  rock: C('#7b756b'), rockHi: C('#a29d93'), snow: C('#e9eef2'), sand: C('#c4b48a'),
  tomb: C('#3a3340'), tomb2: C('#4a3a52'), road: C('#9a8262'), cobble: C('#8e8a83'), mud: C('#5a4a36'),
};

export function groundColor(x, z, h, slope, out) {
  const n = fbm(x * 0.03, z * 0.03);
  out.copy(COL.grass).lerp(COL.grass2, 0.5 + n * 0.8);
  const f = REGION.forest;
  const df = Math.hypot(x - f.x, z - f.z) / f.r;
  if (df < 1.1) out.lerp(COL.forest, 1 - smooth(0.7, 1.1, df));
  const hl = REGION.hills;
  const dh = Math.hypot(x - hl.x, z - hl.z) / hl.r;
  if (dh < 1.3) out.lerp(COL.dry, (1 - smooth(0.6, 1.3, dh)) * 0.9);
  const tb = REGION.veilgrave;
  const dt = Math.hypot(x - tb.x, z - tb.z) / tb.r;
  if (dt < 1.3) out.lerp(n > 0 ? COL.tomb : COL.tomb2, 1 - smooth(0.6, 1.25, dt));
  if (h < WORLD.water + 1.6) out.lerp(COL.sand, 1 - smooth(WORLD.water + 0.4, WORLD.water + 1.6, h));
  if (h < WORLD.water - 1) out.lerp(COL.mud, 0.7);
  const rd = roadDist(x, z);
  if (rd < 6) out.lerp(COL.road, (1 - smooth(2.5, 6, rd)) * 0.85);
  const ct = REGION.city;
  if (Math.abs(x - ct.x) < 80 && Math.abs(z - ct.z) < 80) out.lerp(COL.cobble, 0.75 + n * 0.2);
  if (slope > 0.55) out.lerp(COL.rock, smooth(0.55, 0.9, slope));
  if (h > 60) out.lerp(COL.rockHi, smooth(60, 95, h));
  if (h > 118) out.lerp(COL.snow, smooth(118, 135, h));
  return out;
}

export function buildTerrainMesh() {
  const verts = (N + 1) * (N + 1);
  const pos = new Float32Array(verts * 3), col = new Float32Array(verts * 3);
  const c = new THREE.Color();
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const k = j * (N + 1) + i;
    const x = -HALF + i * CELL, z = -HALF + j * CELL, h = heights[k];
    pos.set([x, h, z], k * 3);
    const sx = (H(i + 1, j) - H(i - 1, j)) / (2 * CELL), sz = (H(i, j + 1) - H(i, j - 1)) / (2 * CELL);
    groundColor(x, z, h, Math.hypot(sx, sz), c);
    col.set([c.r, c.g, c.b], k * 3);
  }
  const idx = new Uint32Array(N * N * 6);
  let p = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + (N + 1), d = a + 1, e = b + 1;
    idx.set([a, b, d, d, b, e], p); p += 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  return mesh;
}

// Minimap image (one pixel per grid cell)
export function minimapCanvas(size = 256) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const c = new THREE.Color();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const wx = -HALF + (x + 0.5) / size * HALF * 2, wz = -HALF + (y + 0.5) / size * HALF * 2;
    const h = terrainAt(wx, wz);
    const hx = terrainAt(wx + 4, wz) - h, hz = terrainAt(wx, wz + 4) - h;
    if (h < WORLD.water - 0.2) c.set('#2f5f80');
    else groundColor(wx, wz, h, Math.hypot(hx, hz) / 4, c);
    const shade = 1 + (-hx - hz) * 0.06;
    const k = (y * size + x) * 4;
    img.data[k] = Math.min(255, c.r * 255 * shade * 1.15) ** 1;
    img.data[k + 1] = Math.min(255, c.g * 255 * shade * 1.15);
    img.data[k + 2] = Math.min(255, c.b * 255 * shade * 1.15);
    img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// ---------------------------------------------------------------- colliders
// circles {x,z,r} and oriented boxes {x,z,hw,hd,c,s}; floors add walkable tops.
export class Colliders {
  constructor(cell = 32) { this.cell = cell; this.map = new Map(); this.floors = []; }
  _key(i, j) { return i * 100003 + j; }
  _add(o, minx, minz, maxx, maxz) {
    const c = this.cell;
    for (let i = Math.floor(minx / c); i <= Math.floor(maxx / c); i++)
      for (let j = Math.floor(minz / c); j <= Math.floor(maxz / c); j++) {
        const k = this._key(i, j);
        if (!this.map.has(k)) this.map.set(k, []);
        this.map.get(k).push(o);
      }
  }
  circle(x, z, r) { const o = { t: 0, x, z, r }; this._add(o, x - r, z - r, x + r, z + r); return o; }
  box(x, z, hw, hd, rot = 0) {
    const o = { t: 1, x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot) };
    const R = Math.hypot(hw, hd);
    this._add(o, x - R, z - R, x + R, z + R);
    return o;
  }
  floor(x, z, hw, hd, rot, top) { this.floors.push({ x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot), top }); }
  floorAt(x, z) {
    let best = -Infinity;
    for (const f of this.floors) {
      const dx = x - f.x, dz = z - f.z;
      const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c;
      if (Math.abs(lx) <= f.hw && Math.abs(lz) <= f.hd && f.top > best) best = f.top;
    }
    return best;
  }
  // push point (radius r) out of everything; returns adjusted {x,z}
  resolve(p, r) {
    const c = this.cell;
    const list = this.map.get(this._key(Math.floor(p.x / c), Math.floor(p.z / c)));
    if (!list) return p;
    for (let it = 0; it < 2; it++) for (const o of list) {
      if (o.t === 0) {
        const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
        if (d < m && d > 1e-6) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; }
      } else {
        const dx = p.x - o.x, dz = p.z - o.z;
        // world -> local (rotation by -rot about y; three's rotation.y maps local x to (c, -s))
        let lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
        const qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz));
        let ex = lx - qx, ez = lz - qz;
        const d = Math.hypot(ex, ez);
        if (d < r) {
          if (d > 1e-6) { lx = qx + ex / d * r; lz = qz + ez / d * r; }
          else {
            const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz);
            if (px < pz) lx = Math.sign(lx || 1) * (o.hw + r); else lz = Math.sign(lz || 1) * (o.hd + r);
          }
          p.x = o.x + lx * o.c + lz * o.s;
          p.z = o.z - lx * o.s + lz * o.c;
        }
      }
    }
    return p;
  }
}
