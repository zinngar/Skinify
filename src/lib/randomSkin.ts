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
export type EyeStyle = 'classic' | 'big' | 'lashes' | 'dots' | 'hollow';
export type MouthStyle = 'none' | 'line' | 'lips' | 'smile';
export type FacialHair = 'none' | 'stubble' | 'mustache' | 'beard';
export type Accessory = 'none' | 'beanie' | 'sunglasses';
export type TopStyle = 'tshirt' | 'longsleeve' | 'hoodie' | 'jacket' | 'stripes' | 'tank';
export type BottomStyle = 'jeans' | 'pants' | 'shorts';

export type MobKind = 'zombie' | 'skeleton' | 'creeper' | 'enderman' | 'spider';
/** 'human', any mob ('mob'), or one specific mob. */
export type Theme = 'human' | 'mob' | MobKind;
export const MOB_KINDS: MobKind[] = ['zombie', 'skeleton', 'creeper', 'enderman', 'spider'];

export interface MobSpec {
  kind: MobKind;
  /** Flavor within the kind, e.g. zombie: classic/drowned/husk; skeleton: bone/wither/stray. */
  variant: string;
  base: RGB;
  alt: RGB;
  eye: RGB;
  /** Small layout choice for eyes/markings (meaning depends on the kind). */
  pattern: number;
  /** Optional extras: helmet color, suit/robe/marking/aura flags. */
  extra: { helmet: RGB | null; flag: boolean; flag2: boolean };
  /** Zombie only: fraction of clothing pixels that are torn. */
  tear: number;
}

export interface SkinSpec {
  seed: number;
  mob?: MobSpec;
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
  const eyes = weighted<EyeStyle>(rng, { classic: 40, big: 20, lashes: 20, dots: 20, hollow: 0 });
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


// ---------------------------------------------------------------------------
// Mob themes
// ---------------------------------------------------------------------------

const desaturate = (c: RGB, t: number): RGB => {
  const g = Math.round(0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]);
  return mix(c, [g, g, g], t);
};
const jitter = (rng: Rng, h: number, s: number, l: number, dh = 8, ds = 6, dl = 5): RGB =>
  hsl(h + randInt(rng, -dh, dh), s + randInt(rng, -ds, ds), l + randInt(rng, -dl, dl));
const HELMETS = ['#a7a9ad', '#d8b542', '#7a5232', '#5d6b73'].map(hex);

const ZOMBIE_VARIANTS = { classic: 50, drowned: 25, husk: 25 } as const;

/** Zombies are humans with rotten skin, drab torn clothes and hollow eyes. */
const zombify = (rng: Rng, wild: boolean, spec: SkinSpec, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) => {
  const mob = spec.mob!;
  if (parts.skin) {
    mob.variant = weighted(rng, ZOMBIE_VARIANTS);
    const hue = wild ? randInt(rng, 0, 359) : null;
    spec.skin = mob.variant === 'drowned' ? jitter(rng, hue ?? 178, 38, 44)
      : mob.variant === 'husk' ? jitter(rng, hue ?? 40, 32, 55)
      : jitter(rng, hue ?? 105, 36, 40);
  }
  if (parts.hair) {
    spec.hair.style = weighted<HairStyle>(rng, { bald: 40, short: 20, sidePart: 15, spiky: 15, long: 10, bob: 0, buzz: 0, mohawk: 0 });
    spec.hair.color = desaturate(pickDistinct(() => pick(rng, HAIR.slice(0, 7)), [spec.skin], 90), 0.3);
  }
  if (parts.face) {
    spec.face = {
      ...spec.face,
      eyes: 'hollow', brows: false, blush: false, facialHair: 'none',
      mouth: rng() < 0.6 ? 'line' : 'none',
      eyeColor: rng() < 0.5 ? hex('#1d2a1a') : pick(rng, [hex('#c23b2b'), hex('#d9c84a'), hex('#4ad9c8')]),
      accessory: rng() < 0.15 ? 'beanie' : 'none',
    };
  }
  if (parts.outfit) {
    const o = spec.outfit;
    for (const k of ['topColor', 'accent', 'bottomColor', 'shoes'] as const) o[k] = scale(desaturate(o[k], 0.35), 0.9);
    if (mob.variant === 'drowned' && rng() < 0.5) o.top = 'tank';
    mob.tear = 0.08 + rng() * 0.12;
  }
  // keep clothes readable against the new skin
  if (colorDistance(spec.outfit.topColor, spec.skin) < 70) spec.outfit.topColor = scale(spec.outfit.topColor, 0.6);
};

const genMobPalette = (rng: Rng, wild: boolean, mob: MobSpec) => {
  const hue = wild ? randInt(rng, 0, 359) : null;
  switch (mob.kind) {
    case 'skeleton':
      if (mob.variant === 'wither') { mob.base = jitter(rng, hue ?? 0, 4, 22, 10, 4, 4); mob.alt = scale(mob.base, 0.55); }
      else if (mob.variant === 'stray') { mob.base = jitter(rng, hue ?? 200, 16, 74); mob.alt = jitter(rng, hue ?? 205, 20, 38); }
      else { mob.base = jitter(rng, hue ?? 45, 14, 82, 6, 6, 4); mob.alt = scale(mob.base, 0.4); }
      mob.eye = rng() < 0.35 ? pick(rng, [hex('#e04040'), hex('#40c0ff'), hex('#f0d040')]) : scale(mob.base, 0.18);
      break;
    case 'creeper':
      mob.base = jitter(rng, hue ?? 112, 52, 42, 10, 8, 5);
      mob.alt = jitter(rng, (hue ?? 112) + randInt(rng, -25, 25), 45, 30);
      mob.eye = rng() < 0.75 ? scale(mob.base, 0.12) : jitter(rng, (hue ?? 112) + 180, 70, 45);
      break;
    case 'enderman':
      mob.base = jitter(rng, hue ?? 280, 18, 9, 15, 6, 2);
      mob.alt = scale(mob.base, 1.8);
      mob.eye = pick(rng, [hsl(300, 90, 60), hsl(300, 90, 60), hsl(130, 80, 55), hsl(0, 85, 55), hsl(185, 85, 55), hsl(45, 90, 55)]);
      break;
    case 'spider':
      mob.base = jitter(rng, hue ?? 22, 22, 18, 8, 6, 4);
      mob.alt = jitter(rng, hue ?? 25, 20, 32);
      mob.eye = pick(rng, [hex('#d4202a'), hex('#d4202a'), hex('#b030d0'), hex('#30d040'), hex('#f0a020')]);
      break;
    case 'zombie':
      break;
  }
};

const MOB_VARIANTS: Record<Exclude<MobKind, 'zombie'>, Record<string, number>> = {
  skeleton: { bone: 55, wither: 25, stray: 20 },
  creeper: { classic: 60, mossy: 25, charged: 15 },
  enderman: { classic: 65, suit: 35 },
  spider: { classic: 60, marked: 40 },
};

const genMobExtras = (rng: Rng, mob: MobSpec) => {
  mob.pattern = randInt(rng, 0, 2);
  mob.extra = {
    helmet: mob.kind === 'skeleton' && rng() < 0.35 ? pick(rng, HELMETS) : null,
    flag: rng() < 0.5,
    flag2: rng() < 0.5,
  };
};

const genMob = (rng: Rng, wild: boolean, kind: MobKind, seed: number): SkinSpec => {
  // Start from a human spec so zombies can wear clothes; other kinds only use `mob`.
  const skin = genSkin(rng, false);
  const hair = genHair(rng, false, skin);
  const spec: SkinSpec = { seed, skin, hair, face: genFace(rng, false, skin), outfit: genOutfit(rng, wild, skin, hair.color) };
  const mob: MobSpec = { kind, variant: 'classic', base: skin, alt: skin, eye: skin, pattern: 0, extra: { helmet: null, flag: false, flag2: false }, tear: 0 };
  spec.mob = mob;
  if (kind === 'zombie') {
    zombify(rng, wild, spec, { skin: true, hair: true, face: true, outfit: true });
  } else {
    mob.variant = weighted(rng, MOB_VARIANTS[kind as Exclude<MobKind, 'zombie'>]);
    genMobPalette(rng, wild, mob);
    genMobExtras(rng, mob);
  }
  return spec;
};

/** Which re-roll buttons make sense for a spec. */
export const rerollsFor = (spec: SkinSpec | null): RerollPart[] => {
  if (!spec) return [];
  if (!spec.mob || spec.mob.kind === 'zombie') return ['skin', 'hair', 'face', 'outfit', 'colors'];
  return ['face', 'outfit', 'colors'];
};

const resolveTheme = (rng: Rng, theme: Theme): MobKind | null =>
  theme === 'human' ? null : theme === 'mob' ? pick(rng, MOB_KINDS) : theme;

/** Make a whole new spec, or re-roll one part of an existing spec. */
export function generateSpec(opts: { wild?: boolean; seed?: number; base?: SkinSpec | null; part?: RerollPart; theme?: Theme } = {}): SkinSpec {
  const wild = !!opts.wild;
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 32);
  const rng = makeRng(seed);
  const base = opts.base;
  const part = base ? opts.part ?? 'all' : 'all';

  if (!base || part === 'all') {
    const kind = resolveTheme(rng, opts.theme ?? 'human');
    if (kind) return genMob(rng, wild, kind, seed);
    const skin = genSkin(rng, wild);
    const hair = genHair(rng, wild, skin);
    return { seed, skin, hair, face: genFace(rng, wild, skin), outfit: genOutfit(rng, wild, skin, hair.color) };
  }

  const spec: SkinSpec = structuredClone(base);
  spec.seed = seed;

  if (spec.mob && spec.mob.kind !== 'zombie') {
    const mob = spec.mob;
    if (part === 'face') {
      // new eye layout, and sometimes a new eye color (body colors stay)
      mob.pattern = (mob.pattern + 1 + randInt(rng, 0, 1)) % 3;
      if (rng() < 0.5) {
        const { base: b0, alt: a0 } = mob;
        genMobPalette(rng, wild, mob);
        mob.base = b0; mob.alt = a0;
      }
    } else if (part === 'outfit') {
      mob.variant = weighted(rng, MOB_VARIANTS[mob.kind as Exclude<MobKind, 'zombie'>]);
      const keep = mob.pattern;
      genMobExtras(rng, mob);
      mob.pattern = keep;
      if (mob.kind === 'skeleton') genMobPalette(rng, wild, mob); // variant changes bone color
    }
    else genMobPalette(rng, wild, mob);
    return spec;
  }
  if (spec.mob?.kind === 'zombie') {
    if (part === 'colors') {
      spec.outfit = { ...spec.outfit, ...genOutfitColors(rng, wild, spec.skin, spec.outfit.top, spec.hair.color) };
      zombify(rng, wild, spec, { skin: true, hair: true, outfit: true });
    } else if (part === 'outfit') {
      spec.outfit = genOutfit(rng, wild, spec.skin, spec.hair.color);
      zombify(rng, wild, spec, { outfit: true });
    } else {
      zombify(rng, wild, spec, { [part]: true });
    }
    return spec;
  }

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

type BoxPainter = (b: Box, painter: (p: Px) => Paint, faceShading?: boolean) => void;

/** Returns a function that paints every face of a box into `px` via a per-pixel painter. */
const createPainter = (px: Uint8ClampedArray, rng: Rng, post?: (p: Paint, gx: number, gy: number) => Paint): BoxPainter =>
  (b, painter, faceShading = true) => {
    for (const f of FACES) {
      const [fx, fy, fw, fh] = faceRect(b, f);
      for (let y = 0; y < fh; y++) {
        for (let x = 0; x < fw; x++) {
          // Side faces: right face's front edge is its right edge (x = w-1); left face's is x = 0.
          const fd = f === 'right' ? fw - 1 - x : f === 'left' ? x : 0;
          let p = painter({ face: f, x, y, w: fw, h: fh, fd });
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

/** Render a spec to RGBA pixels (64 * 64 * 4). */
export function renderSkin(spec: SkinSpec): Uint8ClampedArray {
  if (spec.mob && spec.mob.kind !== 'zombie') return renderMob(spec, spec.mob);
  const px = new Uint8ClampedArray(64 * 64 * 4);
  const rng = makeRng(spec.seed ^ 0x5bd1e995);
  const { skin, hair, face, outfit } = spec;

  const browColor = hair.style === 'bald' || hair.style === 'buzz' || hair.style === 'mohawk'
    ? scale(hair.color, 0.75) : scale(hair.color, 0.8);
  const facialHairColor = scale(hair.color, 0.9);
  const shaved = mix(skin, hair.color, 0.22);
  // Blush only reads as blush on natural (warm) skin tones, not on green/blue fantasy skin
  const naturalSkin = skin[0] > skin[1] && skin[1] >= skin[2];

  const zombie = spec.mob?.kind === 'zombie' ? spec.mob : null;
  const paintBox = createPainter(px, rng, zombie
    // torn clothes: holes come in 2x2 clusters so they read as rips, not speckles
    ? (p, gx, gy) => (p && (p.m === 'cloth' || p.m === 'denim') && hash(gx >> 1, gy >> 1, spec.seed & 0xffff) < zombie.tear
      ? { c: scale(skin, 0.85), m: 'skin' } : p)
    : undefined);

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
        case 'hollow':
          if (y === 4 && (mirrorX === 1 || mirrorX === 2)) return { c: mirrorX === 2 ? mix(iris, NEAR_BLACK, 0.5) : scale(skin, 0.35), m: 'flat' };
          if (y === 3 && mirrorX === 2) return { c: scale(skin, 0.7), m: 'skin' };
          break;
        case 'dots':
          if (y === 4 && mirrorX === 2) return { c: mix(iris, NEAR_BLACK, 0.6), m: 'flat' };
          break;
      }
      if (face.brows && face.eyes !== 'big' && face.eyes !== 'lashes' && face.eyes !== 'hollow' && y === 3 && (mirrorX === 1 || mirrorX === 2)) {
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
// Mob rendering
// ---------------------------------------------------------------------------

/** Blocky mottled texture: pick one of a few shades per pixel, deterministically. */
const mottle = (c: RGB, gx: number, gy: number, seed: number, spread = 0.12): RGB => {
  const r = hash(gx, gy, seed);
  return scale(c, r < 0.2 ? 1 - spread : r < 0.4 ? 1 + spread * 0.8 : r < 0.47 ? 1 - spread * 1.8 : 1);
};

function renderMob(spec: SkinSpec, mob: MobSpec): Uint8ClampedArray {
  const px = new Uint8ClampedArray(64 * 64 * 4);
  const rng = makeRng(spec.seed ^ 0x2545f491);
  const sd = spec.seed & 0xffff;
  const { base, alt, eye } = mob;
  const paintBox = createPainter(px, rng);
  const at = (b: Box, f: Face, x: number, y: number): [number, number] => {
    const [fx, fy] = faceRect(b, f);
    return [fx + x, fy + y];
  };
  const mot = (b: Box, p: Px, c: RGB, spread?: number): Paint => {
    const [x, y] = at(b, p.face, p.x, p.y);
    return { c: mottle(c, x, y, sd, spread), m: 'flat' };
  };
  const B = BASE_BOXES;
  const limbs = [B.rightArm, B.leftArm, B.rightLeg, B.leftLeg];

  switch (mob.kind) {
    case 'creeper': {
      const mouth = scale(eye, 1.15);
      const mossy = mob.variant === 'mossy';
      const tint = (b: Box, p: Px) => {
        const [x, y] = at(b, p.face, p.x, p.y);
        if (mossy && hash(x, y, sd + 7) < 0.18) return { c: mix(base, hex('#6b5a2e'), 0.6), m: 'flat' } as Paint;
        if (hash(x, y, sd + 3) < 0.12) return { c: mix(base, alt, 0.8), m: 'flat' } as Paint;
        return mot(b, p, base, 0.14);
      };
      // Eye/mouth layout variants: 0 classic, 1 eyes one row lower, 2 wider mouth
      const eyeTop = mob.pattern === 1 ? 3 : 2;
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          const { x, y } = p;
          const mx = x <= 3 ? x : 7 - x;
          if ((mx === 1 || mx === 2) && (y === eyeTop || y === eyeTop + 1)) return { c: eye, m: 'flat' };
          const m0 = eyeTop + 2;
          if ((mx === 3 && y >= m0 && y <= m0 + 2) || (mx === 2 && y >= m0 + 1 && y <= m0 + 3 && y <= 7)) return { c: mouth, m: 'flat' };
          if (mob.pattern === 2 && mx === 1 && y === m0 + 3 && y <= 7) return { c: mouth, m: 'flat' };
        }
        return tint(B.head, p);
      });
      paintBox(B.body, (p) => tint(B.body, p));
      for (const l of [B.rightArm, B.leftArm]) paintBox(l, (p) => tint(l, p));
      for (const l of [B.rightLeg, B.leftLeg]) paintBox(l, (p) => (p.face !== 'top' && (p.y >= 10 || p.face === 'bottom') ? mot(l, p, scale(base, 0.7)) : tint(l, p)));
      if (mob.variant === 'charged') {
        const aura = hsl(195, 90, 70);
        for (const o of Object.values(OVERLAY_BOXES)) {
          paintBox(o, (p) => {
            const [x, y] = at(o, p.face, p.x, p.y);
            return (x + y + (sd % 3)) % 5 === 0 && hash(x, y, sd) < 0.6 ? { c: aura, m: 'flat' } : null;
          }, false);
        }
      }
      break;
    }

    case 'skeleton': {
      const gap = mob.variant === 'wither' ? scale(base, 0.45) : alt;
      const bone = (b: Box, p: Px, c = base) => mot(b, p, c, 0.06);
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          const { x, y } = p;
          const mx = x <= 3 ? x : 7 - x;
          // eye sockets (pattern 1: taller sockets) with an optional glowing pupil
          const sockTop = mob.pattern === 1 ? 2 : 3;
          if ((mx === 1 || mx === 2) && y >= sockTop && y <= 4) {
            return { c: y === 4 && mx === 2 && colorDistance(eye, gap) > 80 ? eye : scale(gap, 0.6), m: 'flat' };
          }
          if (y === 5 && (x === 3 || x === 4)) return { c: scale(gap, 0.8), m: 'flat' }; // nose hole
          if (y === 6 && x >= 1 && x <= 6) return { c: x % 2 === 0 ? scale(gap, 0.7) : scale(base, 1.04), m: 'flat' }; // teeth
          if (y === 7) return bone(B.head, p, scale(base, 0.88));
        }
        return bone(B.head, p);
      });
      // Rib cage: dark body with bones on top
      paintBox(B.body, (p) => {
        const { face: f, x, y } = p;
        if (f === 'top' || f === 'bottom') return bone(B.body, p);
        const spine = (f === 'front' || f === 'back') && (x === 3 || x === 4);
        const rib = y >= 1 && y <= 7 && y % 2 === 1 && (f === 'right' || f === 'left' || (x >= 1 && x <= 6));
        const collar = y === 0;
        const pelvis = y >= 10 || (y === 9 && (f === 'front' || f === 'back') && x >= 1 && x <= 6);
        if (spine || rib || collar || pelvis) return bone(B.body, p);
        return { c: gap, m: 'flat' };
      });
      // Thin bones: only the middle of each limb face is bone; joints and hands/feet are full width
      for (const l of limbs) {
        paintBox(l, (p) => {
          if (p.face === 'top' || p.face === 'bottom') return bone(l, p);
          if (p.y === 5 || p.y >= 10 || p.x === 1 || p.x === 2) return bone(l, p, p.y === 5 ? scale(base, 1.05) : base);
          return { c: gap, m: 'flat' };
        });
      }
      // Stray: tattered robe
      if (mob.variant === 'stray') {
        const robe = (b: Box, maxY: number) => paintBox(b, (p) => {
          if (p.face === 'bottom' || p.y > maxY) return null;
          const [x, y] = at(b, p.face, p.x, p.y);
          if (p.y >= maxY - 2 && hash(x, y, sd + 11) < 0.45) return null; // ragged hem
          return { c: mottle(alt, x, y, sd, 0.1), m: 'flat' };
        }, false);
        robe(OVERLAY_BOXES.jacket, 11);
        robe(OVERLAY_BOXES.rightPants, 6);
        robe(OVERLAY_BOXES.leftPants, 6);
      }
      if (mob.extra.helmet) {
        const hc = mob.extra.helmet;
        paintBox(OVERLAY_BOXES.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return { c: scale(hc, 1.05), m: 'flat' };
          if (p.y <= 1) return { c: hc, m: 'flat' };
          if (p.y === 2) return { c: scale(hc, 0.78), m: 'flat' };
          if ((p.face === 'right' || p.face === 'left') && p.y <= 5 && p.fd >= 2 && p.fd <= 5) return { c: scale(hc, 0.9), m: 'flat' };
          return null;
        }, false);
      }
      break;
    }

    case 'enderman': {
      const suit = mob.variant === 'suit';
      const skinP = (b: Box, p: Px) => {
        const [x, y] = at(b, p.face, p.x, p.y);
        if (mob.extra.flag && hash(x, y, sd + 5) < 0.025) return { c: mix(eye, base, 0.4), m: 'flat' } as Paint; // particles
        return mot(b, p, base, 0.25);
      };
      // eye layouts: 0 = 3-wide glowing slits, 1 = 2-wide, 2 = slits with a dim row above
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          const mx = p.x <= 3 ? p.x : 7 - p.x;
          const wide = mob.pattern === 1 ? mx >= 1 && mx <= 2 : mx <= 2;
          if (p.y === 4 && wide) return { c: mx === 2 ? mix(eye, WHITE, 0.55) : mx === 1 ? eye : scale(eye, 0.65), m: 'flat' };
          if (mob.pattern === 2 && p.y === 3 && wide) return { c: mix(eye, base, 0.75), m: 'flat' };
        }
        return skinP(B.head, p);
      });
      paintBox(B.body, (p) => {
        if (suit && p.face !== 'top' && p.face !== 'bottom') {
          if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y <= 7) return { c: p.y === 0 ? WHITE : scale(eye, 0.8), m: 'flat' }; // tie
          if (p.face === 'front' && (p.x === 2 || p.x === 5) && p.y <= 1) return { c: WHITE, m: 'flat' }; // collar
          return mot(B.body, p, mix(base, hex('#2a2a35'), 0.6), 0.08);
        }
        return skinP(B.body, p);
      });
      for (const l of limbs) {
        const sleeve = suit && (l === B.rightArm || l === B.leftArm);
        paintBox(l, (p) => (sleeve && p.face !== 'bottom' && p.y <= 9 ? mot(l, p, mix(base, hex('#2a2a35'), 0.6), 0.08) : skinP(l, p)));
      }
      break;
    }

    case 'spider': {
      const hairy = (b: Box, p: Px) => {
        const [x, y] = at(b, p.face, p.x, p.y);
        return { c: hash(x, y, sd + 9) < 0.15 ? scale(alt, 0.9) : mottle(base, x, y, sd, 0.2), m: 'flat' } as Paint;
      };
      // eye clusters
      // eye clusters (kept apart so they never merge into a bar)
      const EYES: [number, number][][] = [
        [[1, 4], [2, 4], [5, 4], [6, 4], [2, 2], [5, 2]],
        [[1, 3], [6, 3], [2, 4], [5, 4], [1, 5], [6, 5]],
        [[0, 3], [2, 3], [5, 3], [7, 3], [1, 5], [6, 5]],
      ];
      const eyes = EYES[mob.pattern];
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          if (eyes.some(([ex, ey]) => ex === p.x && ey === p.y)) return { c: (p.x + p.y) % 2 ? scale(eye, 1.2) : eye, m: 'flat' };
          if (p.y === 6 && (p.x === 2 || p.x === 5)) return { c: mix(alt, WHITE, 0.5), m: 'flat' }; // fangs
          if (p.y === 7 && (p.x === 2 || p.x === 5)) return { c: mix(alt, WHITE, 0.3), m: 'flat' };
        }
        return hairy(B.head, p);
      });
      paintBox(B.body, (p) => {
        // hourglass marking on the back
        if (mob.variant === 'marked' && p.face === 'back' && p.y >= 3 && p.y <= 8) {
          const half = Math.abs(p.y - 5.5);
          if (Math.abs(p.x - 3.5) <= half - 0.5) return { c: eye, m: 'flat' };
        }
        return hairy(B.body, p);
      });
      // segmented legs
      for (const l of limbs) {
        paintBox(l, (p) => (p.face !== 'top' && p.face !== 'bottom' && (p.y === 3 || p.y === 7 || p.y === 11)
          ? mot(l, p, alt, 0.08) : hairy(l, p)));
      }
      break;
    }

    case 'zombie':
      break;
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
export function createRandomSkin(opts: { wild?: boolean; base?: SkinSpec | null; part?: RerollPart; theme?: Theme } = {}) {
  const before = opts.base && opts.part && opts.part !== 'all' ? renderSkin(opts.base) : null;
  let fallback: { spec: SkinSpec; pixels: Uint8ClampedArray } | null = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    const spec = generateSpec(opts);
    const pixels = renderSkin(spec);
    if (validateSkin(pixels).length) continue;
    // A re-roll that changes nothing feels broken, so try again
    if (before && pixels.every((v, i) => v === before[i])) { fallback ??= { spec, pixels }; continue; }
    return { spec, pixels };
  }
  if (fallback) return fallback;
  throw new Error('Could not generate a valid skin');
}
