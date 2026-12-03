/**
 * Procedural Minecraft skin generator.
 *
 * Skins are built from a `SkinSpec` (skin tone, hair, face, outfit) so parts can be
 * re-rolled independently. Rendering paints every face of every box at its exact UV
 * location in the 64x64 layout, so details wrap around the model consistently, and
 * `validateSkin` checks the result (no holes, nothing outside the UV map).
 *
 * Pure TypeScript with no DOM access, so it can be tested outside the browser.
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

const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
const weighted = <T extends string>(rng: Rng, table: Record<T, number>): T => {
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

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp255 = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
const scale = (c: RGB, f: number): RGB => [clamp255(c[0] * f), clamp255(c[1] * f), clamp255(c[2] * f)];
const mix = (a: RGB, b: RGB, t: number): RGB => [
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
const hsl = (h: number, s: number, l: number): RGB => {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [clamp255(f(0) * 255), clamp255(f(8) * 255), clamp255(f(4) * 255)];
};
const luminance = (c: RGB) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

/** Pick a color that is far enough from all `avoid` colors (falls back to the best seen). */
const pickDistinct = (gen: () => RGB, avoid: RGB[], minDist: number): RGB => {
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

// ---------------------------------------------------------------------------
// Palettes
// ---------------------------------------------------------------------------

const SKIN_TONES = ['#f7dcc8', '#f0c9aa', '#e6b892', '#d9a47c', '#c98d64', '#b67652', '#9a5f3e', '#7d4a2f', '#623822', '#4a2a19'].map(hex);
const WILD_SKIN = ['#86b86e', '#6f97c9', '#93a88c', '#a283c4', '#b9d3df', '#d98f8f'].map(hex);
const HAIR = ['#1d1612', '#2f1f16', '#4a2e1d', '#6b4026', '#8c3a1c', '#b4561f', '#b8914a', '#dcbc6e', '#ece0bd', '#8d8d8d', '#d9d9d9'].map(hex);
const WILD_HAIR = ['#e05a9c', '#3c6fd8', '#37a35c', '#7d4cc6', '#25a7a7', '#c8302f', '#f0f0f0', '#f2b134'].map(hex);
const EYES = ['#3d2414', '#5a3a1e', '#2f6db5', '#3f87c9', '#4d8a3b', '#7b6a36', '#66788a', '#232323'].map(hex);
const WILD_EYES = ['#9b3bd6', '#d63b3b', '#e0b030', '#2fd0c0', '#ff6ec7'].map(hex);
const CLOTHES = [
  '#22304f', '#2e4a7d', '#3b6fb6', '#1f5c4a', '#3c7a3e', '#6b7a2e', '#7a1f2b', '#a8323e', '#c8662a',
  '#d6a23a', '#5a3d7a', '#8c4f9e', '#d98aa8', '#2d2d33', '#4a4a52', '#8d8f94', '#e8e6e0', '#3a8c8c', '#6e4a2f',
].map(hex);
const PANTS = ['#2b3a55', '#3b5279', '#5a77a3', '#26262b', '#3d3d44', '#6f6a5d', '#b8a47e', '#5b4330', '#4d5a36', '#7a7f87'].map(hex);
const SHOES = ['#1e1e22', '#3a2a1e', '#5e3f26', '#ededed', '#7a7f87', '#8c2a2a', '#2a3f73'].map(hex);
const BELTS = ['#2a1d14', '#1c1c1c', '#4a3020'].map(hex);
const BUCKLES = ['#d1b25a', '#c4c4c4'].map(hex);
const WHITE: RGB = [242, 242, 242];
const NEAR_BLACK: RGB = [24, 24, 28];

// ---------------------------------------------------------------------------
// Spec
// ---------------------------------------------------------------------------

export type HairStyle = 'short' | 'sidePart' | 'long' | 'bob' | 'spiky' | 'buzz' | 'mohawk' | 'bald';
export type EyeStyle = 'classic' | 'big' | 'lashes' | 'dots';
export type MouthStyle = 'none' | 'line' | 'lips' | 'smile';
export type FacialHair = 'none' | 'stubble' | 'mustache' | 'beard';
export type Accessory = 'none' | 'beanie' | 'sunglasses';
export type TopStyle = 'tshirt' | 'longsleeve' | 'hoodie' | 'jacket' | 'stripes' | 'tank';
export type BottomStyle = 'jeans' | 'pants' | 'shorts';

export interface SkinSpec {
  seed: number;
  skin: RGB;
  hair: { style: HairStyle; color: RGB; flip: boolean };
  face: {
    eyes: EyeStyle; eyeColor: RGB; brows: boolean; mouth: MouthStyle;
    facialHair: FacialHair; blush: boolean; accessory: Accessory; accessoryColor: RGB;
  };
  outfit: {
    top: TopStyle; topColor: RGB; accent: RGB; tucked: boolean;
    bottom: BottomStyle; bottomColor: RGB; shoes: RGB; sole: RGB; belt: RGB; buckle: RGB;
  };
}

export type RerollPart = 'all' | 'skin' | 'hair' | 'face' | 'outfit' | 'colors';

const genSkin = (rng: Rng, wild: boolean): RGB =>
  wild && rng() < 0.35 ? pick(rng, WILD_SKIN) : pick(rng, SKIN_TONES);

const genHairColor = (rng: Rng, wild: boolean, skin: RGB): RGB =>
  pickDistinct(() => (wild && rng() < 0.5 ? pick(rng, WILD_HAIR) : pick(rng, HAIR)), [skin], 120);

const genHair = (rng: Rng, wild: boolean, skin: RGB): SkinSpec['hair'] => ({
  style: weighted<HairStyle>(rng, { short: 24, sidePart: 20, long: 16, bob: 10, spiky: 10, buzz: 8, mohawk: wild ? 8 : 3, bald: 4 }),
  color: genHairColor(rng, wild, skin),
  flip: rng() < 0.5,
});

const genEyeColor = (rng: Rng, wild: boolean, skin: RGB) =>
  pickDistinct(() => (wild && rng() < 0.4 ? pick(rng, WILD_EYES) : pick(rng, EYES)), [skin], 70);

const genFace = (rng: Rng, wild: boolean, skin: RGB): SkinSpec['face'] => {
  const eyes = weighted<EyeStyle>(rng, { classic: 40, big: 20, lashes: 20, dots: 20 });
  const facialHair = eyes === 'lashes' ? 'none' : weighted<FacialHair>(rng, { none: 68, stubble: 12, mustache: 8, beard: 12 });
  return {
    eyes,
    eyeColor: genEyeColor(rng, wild, skin),
    brows: rng() < 0.6,
    mouth: weighted<MouthStyle>(rng, { none: 25, line: 30, lips: eyes === 'lashes' ? 40 : 15, smile: 30 }),
    facialHair,
    blush: eyes === 'lashes' ? rng() < 0.5 : rng() < 0.12,
    accessory: weighted<Accessory>(rng, { none: 72, beanie: 15, sunglasses: 13 }),
    accessoryColor: pick(rng, CLOTHES),
  };
};

const genTopColor = (rng: Rng, wild: boolean): RGB =>
  wild ? hsl(randInt(rng, 0, 359), randInt(rng, 55, 85), randInt(rng, 38, 60))
    : rng() < 0.7 ? pick(rng, CLOTHES) : hsl(randInt(rng, 0, 359), randInt(rng, 35, 65), randInt(rng, 28, 55));

const genOutfitColors = (rng: Rng, wild: boolean, skin: RGB, top: TopStyle, hairColor: RGB) => {
  const topColor = pickDistinct(() => genTopColor(rng, wild), [skin, hairColor], 110);
  const accent = pickDistinct(() => {
    const r = rng();
    if (r < 0.35) return luminance(topColor) > 0.5 ? NEAR_BLACK : WHITE;
    if (r < 0.7) return pick(rng, CLOTHES);
    // complementary-ish hue
    const h = (Math.atan2(topColor[1] - topColor[2], topColor[0] - topColor[1]) * 180) / Math.PI;
    return hsl(h + randInt(rng, 150, 210), randInt(rng, 40, 70), randInt(rng, 40, 65));
  }, [topColor, skin], top === 'stripes' ? 140 : 110);
  const bottomColor = pickDistinct(() => (wild && rng() < 0.4 ? genTopColor(rng, true) : pick(rng, PANTS)), [topColor, skin], 110);
  const shoes = pickDistinct(() => pick(rng, SHOES), [bottomColor, skin], 90);
  const sole = rng() < 0.5 ? WHITE : scale(shoes, 0.6);
  return { topColor, accent, bottomColor, shoes, sole, belt: pick(rng, BELTS), buckle: pick(rng, BUCKLES) };
};

const genOutfit = (rng: Rng, wild: boolean, skin: RGB, hairColor: RGB): SkinSpec['outfit'] => {
  const top = weighted<TopStyle>(rng, { tshirt: 24, longsleeve: 14, hoodie: 20, jacket: 16, stripes: 14, tank: 8 });
  const tuckable = top === 'tshirt' || top === 'longsleeve' || top === 'tank' || top === 'stripes';
  return {
    top,
    tucked: tuckable && rng() < 0.45,
    bottom: weighted<BottomStyle>(rng, { jeans: 45, pants: 35, shorts: 20 }),
    ...genOutfitColors(rng, wild, skin, top, hairColor),
  };
};

/** Make a whole new spec, or re-roll one part of an existing spec. */
export function generateSpec(opts: { wild?: boolean; seed?: number; base?: SkinSpec | null; part?: RerollPart } = {}): SkinSpec {
  const wild = !!opts.wild;
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 32);
  const rng = makeRng(seed);
  const base = opts.base;
  const part = base ? opts.part ?? 'all' : 'all';

  if (!base || part === 'all') {
    const skin = genSkin(rng, wild);
    const hair = genHair(rng, wild, skin);
    return { seed, skin, hair, face: genFace(rng, wild, skin), outfit: genOutfit(rng, wild, skin, hair.color) };
  }

  const spec: SkinSpec = structuredClone(base);
  spec.seed = seed;
  switch (part) {
    case 'skin':
      spec.skin = pickDistinct(() => genSkin(rng, wild), [base.skin], 40);
      break;
    case 'hair':
      spec.hair = genHair(rng, wild, spec.skin);
      break;
    case 'face':
      spec.face = genFace(rng, wild, spec.skin);
      break;
    case 'outfit':
      spec.outfit = genOutfit(rng, wild, spec.skin, spec.hair.color);
      break;
    case 'colors': {
      spec.hair.color = genHairColor(rng, wild, spec.skin);
      spec.face.eyeColor = genEyeColor(rng, wild, spec.skin);
      spec.face.accessoryColor = pick(rng, CLOTHES);
      spec.outfit = { ...spec.outfit, ...genOutfitColors(rng, wild, spec.skin, spec.outfit.top, spec.hair.color) };
      break;
    }
  }
  // Keep colors that depend on the skin tone readable after a partial re-roll
  if (colorDistance(spec.hair.color, spec.skin) < 70) spec.hair.color = genHairColor(rng, wild, spec.skin);
  if (colorDistance(spec.face.eyeColor, spec.skin) < 60) spec.face.eyeColor = genEyeColor(rng, wild, spec.skin);
  if (colorDistance(spec.outfit.topColor, spec.skin) < 80) {
    spec.outfit = { ...spec.outfit, ...genOutfitColors(rng, wild, spec.skin, spec.outfit.top, spec.hair.color) };
  }
  return spec;
}

// ---------------------------------------------------------------------------
// UV layout
// ---------------------------------------------------------------------------

type Face = 'top' | 'bottom' | 'right' | 'front' | 'left' | 'back';
interface Box { u: number; v: number; w: number; h: number; d: number }

const box = (u: number, v: number, w: number, h: number, d: number): Box => ({ u, v, w, h, d });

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

const FACES: Face[] = ['top', 'bottom', 'right', 'front', 'left', 'back'];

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

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

type Material = 'skin' | 'hair' | 'cloth' | 'denim' | 'flat';
type Paint = { c: RGB; m: Material } | null;

/** Per-pixel info handed to painters: `fd` is the distance from the front edge on side faces. */
interface Px { face: Face; x: number; y: number; w: number; h: number; fd: number }

const FACE_SHADE: Record<Face, number> = { front: 1, right: 0.94, left: 0.94, back: 0.9, top: 1.06, bottom: 0.82 };
const NOISE: Record<Material, number> = { skin: 0.03, hair: 0.07, cloth: 0.045, denim: 0.07, flat: 0 };

// Hair shapes: rows of hair per column on the front (F), per front-distance on the sides (S), and on the back (B)
const HAIR_SHAPES: Record<HairStyle, { F: number[]; S: number[]; B: number }> = {
  short: { F: [2, 1, 1, 1, 1, 1, 1, 2], S: [2, 2, 2, 3, 3, 3, 4, 4], B: 4 },
  sidePart: { F: [3, 3, 2, 1, 1, 1, 1, 2], S: [2, 2, 3, 3, 3, 4, 4, 4], B: 4 },
  long: { F: [3, 2, 2, 1, 1, 2, 2, 3], S: [3, 4, 7, 8, 8, 8, 8, 8], B: 8 },
  bob: { F: [3, 3, 3, 3, 3, 3, 3, 3], S: [3, 4, 5, 6, 6, 6, 6, 6], B: 6 },
  spiky: { F: [2, 1, 2, 1, 1, 2, 1, 2], S: [2, 2, 2, 3, 3, 3, 4, 4], B: 4 },
  buzz: { F: [1, 1, 1, 1, 1, 1, 1, 1], S: [1, 1, 1, 1, 1, 2, 2, 2], B: 2 },
  mohawk: { F: [0, 0, 0, 2, 2, 0, 0, 0], S: [0, 0, 0, 0, 0, 0, 0, 0], B: 0 },
  bald: { F: [0, 0, 0, 0, 0, 0, 0, 0], S: [0, 0, 0, 0, 0, 0, 0, 0], B: 0 },
};

const hash = (...n: number[]) => {
  let h = 2166136261;
  for (const v of n) h = Math.imul(h ^ (v + 0x9e3779b9), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

/** Render a spec to RGBA pixels (64 * 64 * 4). */
export function renderSkin(spec: SkinSpec): Uint8ClampedArray {
  const px = new Uint8ClampedArray(64 * 64 * 4);
  const rng = makeRng(spec.seed ^ 0x5bd1e995);
  const { skin, hair, face, outfit } = spec;

  const browColor = hair.style === 'bald' || hair.style === 'buzz' || hair.style === 'mohawk'
    ? scale(hair.color, 0.75) : scale(hair.color, 0.8);
  const facialHairColor = scale(hair.color, 0.9);
  const shaved = mix(skin, hair.color, 0.22);
  // Blush only reads as blush on natural (warm) skin tones, not on green/blue fantasy skin
  const naturalSkin = skin[0] > skin[1] && skin[1] >= skin[2];

  const paintBox = (b: Box, painter: (p: Px) => Paint, faceShading = true) => {
    for (const f of FACES) {
      const [fx, fy, fw, fh] = faceRect(b, f);
      for (let y = 0; y < fh; y++) {
        for (let x = 0; x < fw; x++) {
          // Side faces: right face's front edge is its right edge (x = w-1); left face's is x = 0.
          const fd = f === 'right' ? fw - 1 - x : f === 'left' ? x : 0;
          const p = painter({ face: f, x, y, w: fw, h: fh, fd });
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

  // ----- Head -----
  const shape = HAIR_SHAPES[hair.style];
  const F = hair.flip ? [...shape.F].reverse() : shape.F;
  const sideDepth = (f: Face, fd: number) => {
    // Match the front edge so the hairline wraps around the corner without a step
    if (fd === 0) return f === 'right' ? F[0] : F[7];
    return shape.S[fd];
  };
  const hairPaint = (y: number, depth: number): Paint =>
    ({ c: y === depth - 1 && depth < 8 ? scale(hair.color, 0.8) : hair.color, m: 'hair' });

  paintBox(BASE_BOXES.head, ({ face: f, x, y, fd }) => {
    const sk: Paint = { c: skin, m: 'skin' };
    if (f === 'top') {
      if (hair.style === 'bald') return sk;
      if (hair.style === 'mohawk') return x === 3 || x === 4 ? { c: hair.color, m: 'hair' } : { c: shaved, m: 'skin' };
      return { c: hair.color, m: 'hair' };
    }
    if (f === 'bottom') {
      return face.facialHair === 'beard' ? { c: facialHairColor, m: 'hair' } : { c: skin, m: 'skin' };
    }
    if (f === 'back') {
      const depth = hair.style === 'mohawk' ? (x === 3 || x === 4 ? 6 : 0) : shape.B;
      if (y < depth) return hairPaint(y, depth);
      if (hair.style === 'mohawk' && y < 3) return { c: shaved, m: 'skin' };
      return sk;
    }
    if (f === 'right' || f === 'left') {
      const depth = sideDepth(f, fd);
      if (y < depth) return hairPaint(y, depth);
      if (hair.style === 'mohawk' && y < 3) return { c: shaved, m: 'skin' };
      if (face.facialHair === 'beard' && fd <= 2 && y >= 5) return { c: facialHairColor, m: 'hair' };
      if (face.accessory === 'sunglasses' && y === 4 && fd <= 1) return { c: NEAR_BLACK, m: 'flat' };
      return sk;
    }

    // ----- front: the face -----
    const depth = F[x];
    if (y < depth) return hairPaint(y, depth);

    const mirrorX = x <= 3 ? x : 7 - x; // 0..3, symmetric
    const iris = face.eyeColor;

    // Facial hair (drawn under the mouth logic below)
    let base: Paint = sk;
    if (face.blush && naturalSkin && y === 5 && (x === 1 || x === 6)) base = { c: mix(skin, hex('#e06a7a'), 0.35), m: 'skin' };
    if (y === 5 && (x === 3 || x === 4)) base = { c: scale(skin, 0.9), m: 'skin' }; // nose
    if (face.facialHair === 'stubble' && y >= 6 && x >= 1 && x <= 6) base = { c: mix(skin, facialHairColor, 0.3), m: 'skin' };
    if (face.facialHair === 'beard' && (y >= 6 || (y === 5 && (x === 0 || x === 7)))) base = { c: facialHairColor, m: 'hair' };
    if (face.facialHair === 'mustache' && y === 6 && x >= 2 && x <= 5) base = { c: facialHairColor, m: 'hair' };

    // Mouth (row 6, or row 7 under a mustache)
    const mouthRow = face.facialHair === 'mustache' ? 7 : 6;
    if (y === mouthRow && face.mouth !== 'none') {
      const dark = face.facialHair === 'beard' ? scale(facialHairColor, 0.6) : scale(skin, 0.68);
      if (face.mouth === 'line' && (x === 3 || x === 4)) return { c: dark, m: 'flat' };
      if (face.mouth === 'lips' && (x === 3 || x === 4)) return { c: mix(skin, hex('#b84a5a'), 0.5), m: 'flat' };
      if (face.mouth === 'smile' && x >= 2 && x <= 5) return { c: x === 2 || x === 5 ? scale(skin, 0.86) : dark, m: 'flat' };
    }

    // Eyes
    if (face.accessory === 'sunglasses') {
      if (y === 4 && x >= 1 && x <= 6) return { c: x === 3 || x === 4 ? scale(face.accessoryColor, 0.6) : NEAR_BLACK, m: 'flat' };
      if (y === 3 && (x === 1 || x === 2 || x === 5 || x === 6)) return { c: scale(face.accessoryColor, 0.6), m: 'flat' };
    } else {
      switch (face.eyes) {
        case 'classic':
          if (y === 4 && mirrorX === 1) return { c: WHITE, m: 'flat' };
          if (y === 4 && mirrorX === 2) return { c: iris, m: 'flat' };
          break;
        case 'big':
          if ((y === 3 || y === 4) && mirrorX === 1) return { c: WHITE, m: 'flat' };
          if ((y === 3 || y === 4) && mirrorX === 2) return { c: y === 4 ? scale(iris, 0.7) : iris, m: 'flat' };
          break;
        case 'lashes':
          if (y === 4 && mirrorX === 1) return { c: WHITE, m: 'flat' };
          if (y === 4 && mirrorX === 2) return { c: iris, m: 'flat' };
          if (y === 3 && mirrorX === 1) return { c: scale(hair.style === 'bald' ? NEAR_BLACK : browColor, 0.7), m: 'flat' };
          break;
        case 'dots':
          if (y === 4 && mirrorX === 2) return { c: mix(iris, NEAR_BLACK, 0.6), m: 'flat' };
          break;
      }
      if (face.brows && face.eyes !== 'big' && face.eyes !== 'lashes' && y === 3 && (mirrorX === 1 || mirrorX === 2)) {
        return { c: browColor, m: 'flat' };
      }
    }
    return base;
  });

  // ----- Body -----
  const o = outfit;
  const shirtEnd = o.tucked ? 9 : 10; // last row of the top
  const isLongSleeve = o.top === 'longsleeve' || o.top === 'hoodie' || o.top === 'jacket';
  const pantsMat: Material = o.bottom === 'jeans' ? 'denim' : 'cloth';
  const topMat: Material = 'cloth';

  const topRow = (y: number): RGB => {
    if (o.top === 'stripes' && y % 3 === 2) return o.accent;
    if (!o.tucked && y === shirtEnd) return scale(o.topColor, 0.86); // hem
    return o.topColor;
  };

  paintBox(BASE_BOXES.body, ({ face: f, x, y }) => {
    if (f === 'top') return { c: o.top === 'tank' && x >= 2 && x <= 5 ? skin : o.topColor, m: 'cloth' };
    if (f === 'bottom') return { c: o.bottomColor, m: pantsMat };

    if (y > shirtEnd) {
      if (o.tucked && y === 10) {
        return f === 'front' && (x === 3 || x === 4) ? { c: o.buckle, m: 'flat' } : { c: o.belt, m: 'cloth' };
      }
      return { c: o.bottomColor, m: pantsMat };
    }

    if (f === 'back') {
      if (hair.style === 'long' && y <= 2) return { c: y === 2 ? scale(hair.color, 0.8) : hair.color, m: 'hair' };
      if (o.top === 'hoodie' && y <= 2 && x >= 1 && x <= 6) return { c: scale(o.topColor, y === 2 ? 0.78 : 0.88), m: 'cloth' };
      if (o.top === 'tank' && y === 0 && x >= 2 && x <= 5) return { c: skin, m: 'skin' };
      return { c: topRow(y), m: topMat };
    }
    if (f !== 'front') return { c: topRow(y), m: topMat };

    // front details
    switch (o.top) {
      case 'tshirt':
      case 'stripes':
      case 'longsleeve':
        if (y === 0 && (x === 3 || x === 4)) return { c: skin, m: 'skin' };
        break;
      case 'tank':
        if (y === 0 && x >= 2 && x <= 5) return { c: skin, m: 'skin' };
        if (y === 1 && (x === 3 || x === 4)) return { c: skin, m: 'skin' };
        break;
      case 'hoodie':
        if (y === 0 && x >= 2 && x <= 5) return { c: scale(o.topColor, 0.75), m: 'cloth' };
        if (y >= 1 && y <= 3 && (x === 2 || x === 5)) return { c: y === 3 ? scale(o.accent, 0.85) : o.accent, m: 'flat' };
        if (y === 7 && x >= 1 && x <= 6) return { c: scale(o.topColor, 0.78), m: 'cloth' };
        if ((y === 8 || y === 9) && x >= 1 && x <= 6) return { c: scale(o.topColor, 0.9), m: 'cloth' };
        break;
      case 'jacket':
        if (x === 3 || x === 4) return { c: o.accent, m: 'cloth' };
        if ((x === 2 || x === 5) && y <= 2) return { c: scale(o.topColor, 0.78), m: 'cloth' };
        if (x === 2 || x === 5) return { c: scale(o.topColor, 0.9), m: 'cloth' };
        break;
    }
    return { c: topRow(y), m: topMat };
  });

  // ----- Arms -----
  const sleeveEnd = o.top === 'tank' ? -1 : isLongSleeve ? 9 : 3;
  const armPaint = ({ face: f, y }: Px): Paint => {
    if (f === 'top') return sleeveEnd >= 0 ? { c: o.topColor, m: 'cloth' } : { c: skin, m: 'skin' };
    if (f === 'bottom') return { c: skin, m: 'skin' };
    if (y <= sleeveEnd) {
      if (isLongSleeve && y === sleeveEnd) return { c: o.top === 'jacket' ? scale(o.topColor, 0.82) : scale(o.topColor, 0.85), m: 'cloth' };
      if (!isLongSleeve && y === sleeveEnd) return { c: o.top === 'stripes' ? o.accent : scale(o.topColor, 0.88), m: 'cloth' };
      return { c: topRow(y), m: 'cloth' };
    }
    return { c: skin, m: 'skin' };
  };
  paintBox(BASE_BOXES.rightArm, armPaint);
  paintBox(BASE_BOXES.leftArm, armPaint);

  // ----- Legs -----
  const pantsEnd = o.bottom === 'shorts' ? 4 : 9;
  const legPaint = ({ face: f, y }: Px): Paint => {
    if (f === 'top') return { c: o.bottomColor, m: pantsMat };
    if (f === 'bottom') return { c: o.sole, m: 'cloth' };
    if (y >= 11) return { c: o.sole, m: 'cloth' };
    if (y === 10) return { c: o.shoes, m: 'cloth' };
    if (y <= pantsEnd) return { c: y === pantsEnd ? scale(o.bottomColor, 0.88) : o.bottomColor, m: pantsMat };
    return { c: skin, m: 'skin' };
  };
  paintBox(BASE_BOXES.rightLeg, legPaint);
  paintBox(BASE_BOXES.leftLeg, legPaint);

  // ----- Overlay: beanie -----
  if (face.accessory === 'beanie') {
    const c = face.accessoryColor;
    paintBox(OVERLAY_BOXES.hat, ({ face: f, y }) => {
      if (f === 'bottom') return null;
      if (f === 'top') return { c, m: 'cloth' };
      if (y <= 1) return { c, m: 'cloth' };
      if (y === 2) return { c: scale(c, 0.8), m: 'cloth' }; // folded brim
      return null;
    });
  }

  return px;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const regionMask = (boxes: Box[]) => {
  const m = new Uint8Array(64 * 64);
  for (const b of boxes) {
    for (const f of FACES) {
      const [x0, y0, w, h] = faceRect(b, f);
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) m[y * 64 + x] = 1;
    }
  }
  return m;
};
const BASE_MASK = regionMask(Object.values(BASE_BOXES));
const OVERLAY_MASK = regionMask(Object.values(OVERLAY_BOXES));

/** Returns a list of problems (empty = valid skin). */
export function validateSkin(px: Uint8ClampedArray): string[] {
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

/** Generate (or re-roll) and render a valid skin. Retries with a new seed if validation ever fails. */
export function createRandomSkin(opts: { wild?: boolean; base?: SkinSpec | null; part?: RerollPart } = {}) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const spec = generateSpec(opts);
    const pixels = renderSkin(spec);
    if (validateSkin(pixels).length === 0) return { spec, pixels };
  }
  throw new Error('Could not generate a valid skin');
}
