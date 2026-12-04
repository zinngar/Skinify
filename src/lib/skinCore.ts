/**
 * Shared building blocks for the skin generators: seeded randomness, color math,
 * the 64x64 UV layout, a per-face box painter and skin validation.
 * Pure TypeScript with no DOM access.
 */

export type RGB = [number, number, number];

// ---------------------------------------------------------------------------
// Random helpers
// ---------------------------------------------------------------------------

export type Rng = () => number;

/** Small, fast seeded PRNG (mulberry32). */
export const makeRng = (seed: number): Rng => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
export const weighted = <T extends string>(rng: Rng, table: Record<T, number>): T => {
  const entries = Object.entries(table) as [T, number][];
  let r = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of entries) {
    r -= w;
    if (r < 0) return k;
  }
  return entries[entries.length - 1][0];
};

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const clamp255 = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
export const scale = (c: RGB, f: number): RGB => [clamp255(c[0] * f), clamp255(c[1] * f), clamp255(c[2] * f)];
export const mix = (a: RGB, b: RGB, t: number): RGB => [
  clamp255(a[0] + (b[0] - a[0]) * t),
  clamp255(a[1] + (b[1] - a[1]) * t),
  clamp255(a[2] + (b[2] - a[2]) * t),
];
/** Perceptually weighted RGB distance (0..~765). */
export const colorDistance = (a: RGB, b: RGB) => {
  const rm = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
};
export const hsl = (h: number, s: number, l: number): RGB => {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [clamp255(f(0) * 255), clamp255(f(8) * 255), clamp255(f(4) * 255)];
};
export const luminance = (c: RGB) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

/** Pick a color that is far enough from all `avoid` colors (falls back to the best seen). */
export const pickDistinct = (gen: () => RGB, avoid: RGB[], minDist: number): RGB => {
  let best: RGB = gen();
  let bestScore = -1;
  for (let i = 0; i < 40; i++) {
    const c = i === 0 ? best : gen();
    const score = Math.min(...avoid.map((a) => colorDistance(a, c)), Infinity);
    if (score >= minDist) return c;
    if (score > bestScore) { best = c; bestScore = score; }
  }
  return best;
};


export const WHITE: RGB = [242, 242, 242];
export const NEAR_BLACK: RGB = [24, 24, 28];

export const desaturate = (c: RGB, t: number): RGB => {
  const g = Math.round(0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]);
  return mix(c, [g, g, g], t);
};
export const jitter = (rng: Rng, h: number, s: number, l: number, dh = 8, ds = 6, dl = 5): RGB =>
  hsl(h + randInt(rng, -dh, dh), s + randInt(rng, -ds, ds), l + randInt(rng, -dl, dl));

// ---------------------------------------------------------------------------
// UV layout
// ---------------------------------------------------------------------------

export type Face = 'top' | 'bottom' | 'right' | 'front' | 'left' | 'back';
export interface Box { u: number; v: number; w: number; h: number; d: number }

export const box = (u: number, v: number, w: number, h: number, d: number): Box => ({ u, v, w, h, d });

export const BASE_BOXES = {
  head: box(0, 0, 8, 8, 8),
  body: box(16, 16, 8, 12, 4),
  rightArm: box(40, 16, 4, 12, 4),
  leftArm: box(32, 48, 4, 12, 4),
  rightLeg: box(0, 16, 4, 12, 4),
  leftLeg: box(16, 48, 4, 12, 4),
};
export const OVERLAY_BOXES = {
  hat: box(32, 0, 8, 8, 8),
  jacket: box(16, 32, 8, 12, 4),
  rightSleeve: box(40, 32, 4, 12, 4),
  leftSleeve: box(48, 48, 4, 12, 4),
  rightPants: box(0, 32, 4, 12, 4),
  leftPants: box(0, 48, 4, 12, 4),
};

export const FACES: Face[] = ['top', 'bottom', 'right', 'front', 'left', 'back'];

/** [x, y, width, height] of a box face in the texture. */
export const faceRect = (b: Box, f: Face): [number, number, number, number] => {
  const { u, v, w, h, d } = b;
  switch (f) {
    case 'top': return [u + d, v, w, d];
    case 'bottom': return [u + d + w, v, w, d];
    case 'right': return [u, v + d, d, h];
    case 'front': return [u + d, v + d, w, h];
    case 'left': return [u + d + w, v + d, d, h];
    case 'back': return [u + d + w + d, v + d, w, h];
  }
};


export type Material = 'skin' | 'hair' | 'cloth' | 'denim' | 'leather' | 'metal' | 'flat';
export type Paint = { c: RGB; m: Material } | null;

/** Per-pixel info handed to painters: `fd` is the distance from the front edge on side faces. */
export interface Px { face: Face; x: number; y: number; w: number; h: number; fd: number }

export const FACE_SHADE: Record<Face, number> = { front: 1, right: 0.94, left: 0.94, back: 0.9, top: 1.06, bottom: 0.82 };
export const NOISE: Record<Material, number> = { skin: 0.03, hair: 0.07, cloth: 0.045, denim: 0.07, leather: 0.035, metal: 0.025, flat: 0 };


export const hash = (...n: number[]) => {
  let h = 2166136261;
  for (const v of n) h = Math.imul(h ^ (v + 0x9e3779b9), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

export type BoxPainter = (b: Box, painter: (p: Px) => Paint, faceShading?: boolean) => void;

/**
 * Metal shading for every skin: a plate is shaded from its outline (asking the painter about the
 * pixels around it) — a bright top edge with a glint at the top-left corner, a shadow along the
 * bottom and right, a top-to-bottom sheen and a highlight line — so it reads as hard, raised
 * metal rather than cloth.
 */
function bevel(painter: (p: Px) => Paint, base: { c: RGB; m: Material }, f: Face, x: number, y: number, w: number, h: number): Paint {
  const metalAt = (dx: number, dy: number) => {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) return true; // carries on round the corner
    const q = painter({ face: f, x: nx, y: ny, w, h, fd: f === 'right' ? w - 1 - nx : f === 'left' ? nx : 0 });
    return !!q && q.m === 'metal';
  };
  const up = metalAt(0, -1), down = metalAt(0, 1), left = metalAt(-1, 0), right = metalAt(1, 0);
  let k = 1;
  if (!up && !down) k = 1.12; // a thin strip
  else if (!up) k = left ? 1.22 : 1.36; // top edge, brightest at the corner
  else if (!down) k = 0.7;
  else if (!left) k = 1.1;
  if (!right && up) k *= 0.84;
  k *= 1.06 - 0.14 * (y / Math.max(1, h - 1)); // sheen: lighter at the top of each face
  if (up && down && left && right && x === 1 && w >= 4) k *= 1.12; // a highlight line down the plate
  return { ...base, c: scale(base.c, k) };
}

/**
 * Cloth shading for every skin, gentler than metal: soft vertical folds (a darker crease with a lit
 * edge beside it), a little shade at hems and just under belts and collars, and a light sheen.
 */
function drape(painter: (p: Px) => Paint, base: { c: RGB; m: Material }, f: Face, x: number, y: number, w: number, h: number, fx: number, fy: number): Paint {
  const clothAt = (dy: number) => {
    const ny = y + dy;
    if (ny < 0 || ny >= h) return true;
    const q = painter({ face: f, x, y: ny, w, h, fd: f === 'right' ? w - 1 - x : f === 'left' ? x : 0 });
    return !!q && q.m === 'cloth';
  };
  // folds sit in a few columns of each face, the same down the whole column
  const fold = (cx: number) => cx > 0 && cx < w - 1 && h >= 8 && hash(fx + cx, fy, 77) < (w >= 8 ? 0.26 : 0.18);
  let k = 1.03 - 0.07 * (y / Math.max(1, h - 1));
  if (fold(x)) k *= y % 4 === 3 ? 0.94 : 0.89; // crease (broken now and then, so it isn't a stripe)
  else if (fold(x - 1)) k *= 1.05; // lit edge of the fold
  if (!clothAt(1)) k *= 0.88; // hem
  else if (!clothAt(-1)) k *= 0.93; // under a belt or collar
  return { ...base, c: scale(base.c, k) };
}

/**
 * Leather and denim shading. Leather: stiff lit top edges, shadowed bottoms, creases across the
 * face and the odd scuff. Denim: a diagonal twill, faded knees, a stitched side seam and back
 * pocket, and shade at the hem and under the belt.
 */
function wear(painter: (p: Px) => Paint, base: { c: RGB; m: Material }, f: Face, x: number, y: number, w: number, h: number, fx: number, fy: number): Paint {
  const same = (dy: number) => {
    const ny = y + dy;
    if (ny < 0 || ny >= h) return true;
    const q = painter({ face: f, x, y: ny, w, h, fd: f === 'right' ? w - 1 - x : f === 'left' ? x : 0 });
    return !!q && q.m === base.m;
  };
  const up = same(-1), down = same(1);
  let k = 1.03 - 0.07 * (y / Math.max(1, h - 1));
  if (base.m === 'leather') {
    const crease = (row: number) => row > 0 && hash(fx, fy + row, 91) < 0.2;
    if (!up) k *= 1.12;
    else if (!down) k *= 0.8;
    else if (crease(y)) k *= 0.86;
    else if (crease(y + 1)) k *= 1.07; // the lit lip above a crease
    if (hash(fx + x, fy + y, 5) < 0.05) k *= 1.15; // scuff
  } else {
    k *= (x + y) % 2 ? 0.96 : 1.02; // twill
    const limb = h === 12 && w === 4;
    if (limb && f === 'front' && y >= 4 && y <= 6 && (x === 1 || x === 2)) k *= y === 5 ? 1.22 : 1.12; // faded knees
    if (!down) k *= 0.8;
    else if (!up) k *= 0.9;
    // gold thread: a dashed side seam and the top of a back pocket
    const stitch = limb && (((f === 'right' || f === 'left') && x === 2 && y % 2 === 0 && down) || (f === 'back' && y === 2 && (x === 1 || x === 2)));
    if (stitch) return { ...base, c: mix(scale(base.c, k), [208, 160, 80], 0.4) };
  }
  return { ...base, c: scale(base.c, k) };
}

/** Returns a function that paints every face of a box into `px` via a per-pixel painter. */
export const createPainter = (px: Uint8ClampedArray, rng: Rng, post?: (p: Paint, gx: number, gy: number) => Paint): BoxPainter =>
  (b, painter, faceShading = true) => {
    for (const f of FACES) {
      const [fx, fy, fw, fh] = faceRect(b, f);
      for (let y = 0; y < fh; y++) {
        for (let x = 0; x < fw; x++) {
          // Side faces: right face's front edge is its right edge (x = w-1); left face's is x = 0.
          const fd = f === 'right' ? fw - 1 - x : f === 'left' ? x : 0;
          let p = painter({ face: f, x, y, w: fw, h: fh, fd });
          if (p && p.m === 'metal' && f !== 'top' && f !== 'bottom') p = bevel(painter, p, f, x, y, fw, fh);
          else if (p && p.m === 'cloth' && f !== 'top' && f !== 'bottom') p = drape(painter, p, f, x, y, fw, fh, fx, fy);
          else if (p && (p.m === 'leather' || p.m === 'denim') && f !== 'top' && f !== 'bottom') p = wear(painter, p, f, x, y, fw, fh, fx, fy);
          if (post) p = post(p, fx + x, fy + y);
          if (!p) continue;
          let c = faceShading ? scale(p.c, FACE_SHADE[f]) : p.c;
          const n = NOISE[p.m];
          if (n) {
            let factor = 1 + (rng() - 0.5) * 2 * n;
            // vertical strands for hair
            if (p.m === 'hair') factor *= 1 + (hash(fx + x, f.length) - 0.5) * 0.08;
            c = scale(c, factor);
          }
          const i = ((fy + y) * 64 + fx + x) * 4;
          px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
        }
      }
    }
  };


/** Blocky mottled texture: pick one of a few shades per pixel, deterministically. */
export const mottle = (c: RGB, gx: number, gy: number, seed: number, spread = 0.12): RGB => {
  const r = hash(gx, gy, seed);
  return scale(c, r < 0.2 ? 1 - spread : r < 0.4 ? 1 + spread * 0.8 : r < 0.47 ? 1 - spread * 1.8 : 1);
};


// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export const regionMask = (boxes: Box[]) => {
  const m = new Uint8Array(64 * 64);
  for (const b of boxes) {
    for (const f of FACES) {
      const [x0, y0, w, h] = faceRect(b, f);
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) m[y * 64 + x] = 1;
    }
  }
  return m;
};
export const BASE_MASK = regionMask(Object.values(BASE_BOXES));
export const OVERLAY_MASK = regionMask(Object.values(OVERLAY_BOXES));

/** Returns a list of problems (empty = valid skin). */
export function validateSkin(px: Uint8ClampedArray, masks: { base: Uint8Array; overlay: Uint8Array } = { base: BASE_MASK, overlay: OVERLAY_MASK }): string[] {
  const { base: BASE_MASK, overlay: OVERLAY_MASK } = masks;
  const problems: string[] = [];
  let holes = 0, stray = 0, partial = 0;
  for (let i = 0; i < 64 * 64; i++) {
    const a = px[i * 4 + 3];
    if (BASE_MASK[i] && a !== 255) holes++;
    if (!BASE_MASK[i] && !OVERLAY_MASK[i] && a !== 0) stray++;
    if (OVERLAY_MASK[i] && a !== 0 && a !== 255) partial++;
  }
  if (holes) problems.push(`${holes} transparent pixels in the base layer`);
  if (stray) problems.push(`${stray} pixels outside the skin layout`);
  if (partial) problems.push(`${partial} semi-transparent overlay pixels`);
  return problems;
}

