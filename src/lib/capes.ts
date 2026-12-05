import { box, faceRect, hash, hsl, luminance, makeRng, mix, pick, scale, type RGB, type Rng } from './skinCore';
import { STAMPS, STAMP_IDS } from './paintOps';

/** Cape designs. The pattern goes on the outside (seen from behind); the inside is plain. */
export const CAPE_DESIGNS = {
  solid: 'Plain',
  border: 'Trim',
  stripes: 'Stripes',
  split: 'Split',
  chevron: 'Chevron',
  emblem: 'Emblem',
  stars: 'Starry',
  flame: 'Flames',
  checks: 'Checks',
  fade: 'Fade',
} as const;
export type CapeDesign = keyof typeof CAPE_DESIGNS;
export const CAPE_DESIGN_IDS = Object.keys(CAPE_DESIGNS) as CapeDesign[];

export interface CapeSpec {
  design: CapeDesign;
  /** Main, accent and detail colours. */
  colors: [RGB, RGB, RGB];
  /** Picks the emblem shape and small variations. */
  seed: number;
}

const key = (c: RGB) => ((c[0] >> 4) << 8) | ((c[1] >> 4) << 4) | (c[2] >> 4);

/** The skin's outfit colours: the most common colours on the body and arms, most used first. */
export const skinColors = (skin: Uint8ClampedArray): RGB[] => {
  const counts = new Map<number, { c: RGB; n: number }>();
  const add = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * 64 + x) * 4;
        if (skin[i + 3] < 128) continue;
        const c: RGB = [skin[i], skin[i + 1], skin[i + 2]];
        const k = key(c);
        const e = counts.get(k);
        if (e) e.n++;
        else counts.set(k, { c, n: 1 });
      }
    }
  };
  add(16, 20, 56, 32); // body and right arm
  add(16, 36, 56, 48); // jacket and sleeve
  add(32, 52, 48, 64); // left arm
  add(0, 20, 16, 32); // right leg
  add(16, 52, 32, 64); // left leg
  // The face's most common colour is the skin tone: arms and hands use it too, so leave it out
  const tones = new Map<number, { c: RGB; n: number }>();
  for (let y = 9; y < 16; y++) {
    for (let x = 8; x < 16; x++) {
      const i = (y * 64 + x) * 4;
      const c: RGB = [skin[i], skin[i + 1], skin[i + 2]];
      const e = tones.get(key(c));
      if (e) e.n++;
      else tones.set(key(c), { c, n: 1 });
    }
  }
  const tone = [...tones.values()].sort((a, b) => b.n - a.n)[0]?.c;
  const near = (a: RGB, b: RGB) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 70;
  const sorted = [...counts.values()].sort((a, b) => b.n - a.n).map((e) => e.c);
  const outfit = sorted.filter((c) => !tone || !near(c, tone));
  const all = outfit.length >= 2 ? outfit : sorted;
  // Keep colours that differ from the ones already chosen
  const out: RGB[] = [];
  for (const c of all) {
    if (out.every((o) => Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) + Math.abs(o[2] - c[2]) > 110)) out.push(c);
    if (out.length === 3) break;
  }
  return out;
};

/** A cape matching the skin; `seed` varies the design and which colour leads. */
export const matchingCape = (skin: Uint8ClampedArray | null, seed: number, design?: CapeDesign): CapeSpec => {
  const rng = makeRng(seed);
  let cols = skin ? skinColors(skin) : [];
  while (cols.length < 3) {
    const h = Math.floor(rng() * 360);
    if (cols.length === 0) cols.push(hsl(h, 55, 35));
    else cols.push(luminance(cols[0]) > 0.55 ? scale(cols[0], 0.45) : cols.length === 1 ? hsl(45, 75, 60) : hsl(h, 15, 88));
  }
  if (rng() < 0.3) cols = [cols[1], cols[0], cols[2]];
  return { design: design ?? pick(rng, CAPE_DESIGN_IDS), colors: [cols[0], cols[1], cols[2]], seed };
};

/** Random colours that go together, for "surprise me". */
export const randomCape = (seed: number, design?: CapeDesign): CapeSpec => {
  const rng = makeRng(seed);
  const h = Math.floor(rng() * 360);
  const scheme = rng();
  const a = hsl(h, 50 + rng() * 30, 25 + rng() * 20);
  const b = scheme < 0.5 ? hsl((h + 180) % 360, 70, 55) : hsl((h + 30 + rng() * 30) % 360, 75, 55);
  const c = rng() < 0.5 ? hsl(45, 80, 60) : hsl(h, 15, 88);
  return { design: design ?? pick(rng, CAPE_DESIGN_IDS), colors: [a, b, c], seed };
};

const CAPE_BOX = box(0, 0, 10, 16, 1);
/** Where the elytra take their texture from in a cape image. */
const ELYTRA_BOX = box(22, 0, 10, 20, 2);

/** The colour of pixel (x, y) on the outside of the cape (10 × 16). */
const outside = (spec: CapeSpec, x: number, y: number, rng: Rng): RGB => {
  const [a, b, c] = spec.colors;
  const edge = x === 0 || x === 9 || y === 0 || y === 15;
  switch (spec.design) {
    case 'solid':
      return y === 15 ? scale(a, 0.8) : a;
    case 'border':
      return edge ? b : (x === 1 || x === 8 || y === 1 || y === 14) && (x + y) % 2 === 0 ? mix(a, b, 0.35) : a;
    case 'stripes':
      return Math.floor(y / 2) % 2 === 0 ? a : b;
    case 'split':
      return x < 5 ? a : b;
    case 'chevron': {
      const d = (Math.abs(x - 4.5) - 0.5 + 15 - y) % 6;
      return d < 2 ? b : d < 3 ? c : a;
    }
    case 'emblem': {
      const shape = STAMPS[STAMP_IDS[spec.seed % STAMP_IDS.length]];
      const sx = x - 2, sy = y - 4;
      // A ring around the emblem, the emblem itself in the accent colour
      if (sx >= 0 && sx < 5 && sy >= 0 && sy < 5 && shape[sy][sx] === '#') return c;
      if (x >= 1 && x <= 8 && y >= 3 && y <= 10 && (x === 1 || x === 8 || y === 3 || y === 10)) return b;
      return edge && y === 15 ? b : a;
    }
    case 'stars': {
      const night = mix(a, [10, 12, 30], 0.4);
      const hv = hash(x, y, spec.seed);
      if (hv < 0.07) return c;
      if (hv < 0.11) return mix(night, c, 0.45);
      return mix(night, b, (y / 15) * 0.3);
    }
    case 'flame': {
      const height = 7 + Math.sin(x * 1.7 + spec.seed) * 2 + rng() * 1.2;
      const fy = 15 - y;
      if (fy < height - 3) return c;
      if (fy < height) return b;
      return a;
    }
    case 'checks':
      return (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0 ? a : b;
    case 'fade':
      return mix(a, b, y / 15);
  }
};

/** Draws the cape as a 64 × 32 RGBA texture. */
export const paintCape = (spec: CapeSpec): Uint8ClampedArray<ArrayBuffer> => {
  const px = new Uint8ClampedArray(64 * 32 * 4);
  const rng = makeRng(spec.seed * 7 + 3);
  const set = (x: number, y: number, c: RGB) => {
    const i = (y * 64 + x) * 4;
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  };
  const cloth = (c: RGB, x: number, y: number) => {
    // A fold every few columns and a soft light from the top
    const fold = x % 3 === 2 ? 0.93 : x % 3 === 0 ? 1.03 : 1;
    const n = 1 + (hash(x, y, spec.seed + 11) - 0.5) * 0.06;
    return scale(c, fold * n * (1.06 - (y / 15) * 0.12));
  };
  const inside = scale(spec.colors[0], 0.7);
  for (const f of ['front', 'back', 'left', 'right', 'top', 'bottom'] as const) {
    const [fx, fy, w, h] = faceRect(CAPE_BOX, f);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let c: RGB;
        if (f === 'front') c = cloth(outside(spec, x, y, rng), x, y);
        else if (f === 'back') c = cloth(inside, x, y);
        else c = scale(spec.design === 'border' || spec.design === 'emblem' ? spec.colors[1] : spec.colors[0], 0.8);
        set(fx + x, fy + y, c);
      }
    }
  }
  // The elytra (wings) share the cape image: the same design stretched down each wing, with
  // a darker rib every few rows so it reads as feathered membrane.
  for (const f of ['front', 'back', 'left', 'right', 'top', 'bottom'] as const) {
    const [fx, fy, w, h] = faceRect(ELYTRA_BOX, f);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let c: RGB;
        if (f === 'front' || f === 'back') {
          const sy = Math.min(15, Math.floor((y * 16) / 20));
          c = cloth(outside(spec, x, sy, rng), x, sy);
          if (y % 5 === 4) c = scale(c, 0.85);
          if (f === 'back') c = scale(c, 0.85);
        } else c = scale(spec.design === 'border' || spec.design === 'emblem' ? spec.colors[1] : spec.colors[0], 0.75);
        set(fx + x, fy + y, c);
      }
    }
  }
  return px;
};

/** The cape as a PNG data URL. */
export const capeDataUrl = (spec: CapeSpec): string => {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(new ImageData(paintCape(spec), 64, 32), 0, 0);
  return canvas.toDataURL('image/png');
};

/** Just the outside of the cape (10 × 16), as a data URL, for previews. */
export const capeFrontUrl = (spec: CapeSpec): string => {
  const full = paintCape(spec);
  const canvas = document.createElement('canvas');
  canvas.width = 10;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(10, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) for (let k = 0; k < 4; k++) img.data[(y * 10 + x) * 4 + k] = full[((y + 1) * 64 + x + 1) * 4 + k];
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
};
