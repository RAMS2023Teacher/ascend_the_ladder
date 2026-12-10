// A tiny block renderer: no 3D library, just a canvas.
// A model is a set of coloured unit cubes. x runs right, y runs up, z runs toward the viewer.
// The camera looks from slightly above (pitch) and can be turned left or right (yaw).
// For every cube it paints the faces that can be seen: top, front, and one side.

export class Vox {
  constructor() { this.m = new Map(); }
  set(x, y, z, c) { if (c) this.m.set(x + ',' + y + ',' + z, [x, y, z, c]); else this.m.delete(x + ',' + y + ',' + z); return this; }
  has(x, y, z) { return this.m.has(x + ',' + y + ',' + z); }
  /** A solid box from (x,y,z), w wide, h tall, d deep. `c` may be a colour or a function of (x,y,z). */
  box(x, y, z, w, h, d, c) {
    const f = typeof c === 'function' ? c : null;
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) this.set(i, j, k, f ? f(i, j, k) : c);
    return this;
  }
  add(other, dx = 0, dy = 0, dz = 0) {
    for (const [x, y, z, c] of other.m.values()) this.set(x + dx, y + dy, z + dz, c);
    return this;
  }
}

const shadeCache = new Map();
/** A colour made lighter (f > 1) or darker (f < 1). */
export function shade(hex, f) {
  const key = hex + f.toFixed(3);
  let out = shadeCache.get(key);
  if (out) return out;
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  out = 'rgb(' + ch(n >> 16) + ',' + ch((n >> 8) & 255) + ',' + ch(n & 255) + ')';
  shadeCache.set(key, out);
  return out;
}

/** A steady pseudo-random number 0..1 for a block, so textures do not shimmer between draws. */
export function noise(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Where model points land on screen for a camera. Returns { p(x,y,z) -> [sx, sy], depth(x,y,z) }.
 * Screen units are "one block wide when faced head-on".
 */
export function camera(yawDeg, pitchDeg) {
  const a = (yawDeg * Math.PI) / 180, b = (pitchDeg * Math.PI) / 180;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return {
    sa, ca,
    p: (x, y, z) => [x * ca + z * sa, -y * cb + (-x * sa + z * ca) * sb],
    depth: (x, y, z) => (-x * sa + z * ca) * cb + y * sb,
  };
}

/**
 * Paint a model. Returns { canvas, at(x,y,z) -> [px, py] on that canvas, scale }.
 * opts: scale (px per block), yaw, pitch, grain (0..1 texture strength), pad (px), into (a canvas to reuse).
 */
export function render(vox, opts = {}) {
  const scale = opts.scale || 6, grain = opts.grain == null ? 0.08 : opts.grain, pad = opts.pad == null ? 2 : opts.pad;
  const cam = camera(opts.yaw || 0, opts.pitch == null ? 28 : opts.pitch);
  const cubes = [...vox.m.values()];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y, z] of cubes) {
    for (let i = 0; i < 8; i++) {
      const [sx, sy] = cam.p(x + (i & 1), y + ((i >> 1) & 1), z + ((i >> 2) & 1));
      if (sx < minX) minX = sx; if (sx > maxX) maxX = sx; if (sy < minY) minY = sy; if (sy > maxY) maxY = sy;
    }
  }
  if (!cubes.length) { minX = minY = 0; maxX = maxY = 1; }
  if (opts.bounds) ({ minX, maxX, minY, maxY } = opts.bounds);
  const canvas = opts.into || document.createElement('canvas');
  canvas.width = Math.ceil((maxX - minX) * scale + pad * 2);
  canvas.height = Math.ceil((maxY - minY) * scale + pad * 2);
  const g = canvas.getContext('2d');
  const at = (x, y, z) => { const [sx, sy] = cam.p(x, y, z); return [(sx - minX) * scale + pad, (sy - minY) * scale + pad]; };

  cubes.sort((p, q) => cam.depth(p[0], p[1], p[2]) - cam.depth(q[0], q[1], q[2]));
  const side = cam.sa < -0.02 ? 1 : cam.sa > 0.02 ? -1 : 0; // which side face the camera can see
  const quad = (a, b, c, d, fill) => {
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath();
    g.fillStyle = fill; g.fill(); g.strokeStyle = fill; g.lineWidth = 0.6; g.stroke();
  };
  for (const [x, y, z, c] of cubes) {
    const n = 1 + (noise(x, y, z) - 0.5) * 2 * grain;
    if (side && !vox.has(x + side, y, z)) {
      const sx = side > 0 ? x + 1 : x;
      quad(at(sx, y, z), at(sx, y, z + 1), at(sx, y + 1, z + 1), at(sx, y + 1, z), shade(c, 0.68 * n));
    }
    if (!vox.has(x, y, z + 1)) quad(at(x, y, z + 1), at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1), shade(c, 0.86 * n));
    if (!vox.has(x, y + 1, z)) quad(at(x, y + 1, z), at(x + 1, y + 1, z), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1), shade(c, 1.08 * n));
  }
  return { canvas, at, scale, bounds: { minX, maxX, minY, maxY } };
}
