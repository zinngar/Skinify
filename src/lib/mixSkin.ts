/**
 * Mix & match: build a skin from parts of different skins (e.g. a creeper head on a knight).
 * Each part is a fixed set of boxes in the 64x64 layout (base + its overlay), so parts can be
 * copied between any two skins, generated or hand-made.
 */
import { BASE_BOXES as B, OVERLAY_BOXES as O, FACES, faceRect, type Box, type RGB } from './skinCore.ts';
import { createRandomSkin, kindOf, type GenderChoice, type Theme } from './randomSkin.ts';

export type MixPart = 'head' | 'body' | 'arms' | 'legs';
export const MIX_PARTS: MixPart[] = ['head', 'body', 'arms', 'legs'];

const PART_BOXES: Record<MixPart, Box[]> = {
  head: [B.head, O.hat],
  body: [B.body, O.jacket],
  arms: [B.rightArm, B.leftArm, O.rightSleeve, O.leftSleeve],
  legs: [B.rightLeg, B.leftLeg, O.rightPants, O.leftPants],
};

/** Copy one part (every face of its base and overlay boxes) from `src` into `dst` (64x64 RGBA). */
export function copyPart(dst: Uint8ClampedArray, src: Uint8ClampedArray, part: MixPart) {
  for (const b of PART_BOXES[part]) {
    for (const f of FACES) {
      const [fx, fy, fw, fh] = faceRect(b, f);
      for (let y = fy; y < fy + fh; y++) {
        const i = (y * 64 + fx) * 4;
        dst.set(src.subarray(i, i + fw * 4), i);
      }
    }
  }
}

/** Where bare skin usually shows: the cheeks (front of the head, under the hairline and above most beards) and the hands. */
const TONE_SAMPLES: Partial<Record<MixPart, [number, number, number, number][]>> = {
  // [x, y, w, h] in a classic-arm skin
  head: [[8, 10, 8, 4], [8, 14, 1, 2], [15, 14, 1, 2]],
  arms: [[44, 30, 4, 2], [36, 62, 4, 2]],
};

/** Could this be a skin colour (warm, not grey, not neon)? Keeps creeper green or robot grey out. */
const skinLike = ([r, g, b]: RGB) => {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max < 25 || max === min || max !== r) return false;
  const s = (max - min) / max;
  let h = ((g - b) / (max - min)) * 60;
  if (h < 0) h += 360;
  return (h <= 50 || h >= 345) && s >= 0.12 && s <= 0.78;
};

/**
 * The skin tone of the given parts of a skin (classic arms), or null if they show no skin:
 * the colour most of the sampled pixels are close to (so shading noise, eyes and beards don't win), averaged.
 */
export function sampleSkinTone(px: Uint8ClampedArray, parts: MixPart[]): RGB | null {
  const cols: RGB[] = [];
  for (const part of parts) {
    for (const [x0, y0, w, h] of TONE_SAMPLES[part] ?? []) {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        const i = (y * 64 + x) * 4;
        if (px[i + 3] === 255) cols.push([px[i], px[i + 1], px[i + 2]]);
      }
    }
  }
  const near = (a: RGB, b: RGB) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= 30;
  let best: RGB[] = [];
  for (const c of cols) {
    if (!skinLike(c)) continue;
    const group = cols.filter((d) => near(c, d));
    if (group.length > best.length) best = group;
  }
  if (best.length < 4) return null;
  return [0, 1, 2].map((c) => Math.round(best.reduce((a, p) => a + p[c], 0) / best.length)) as RGB;
}

export interface MixResult {
  pixels: Uint8ClampedArray;
  /** What each part now is ('creeper', 'knight', ...); kept parts keep their old kind. */
  kinds: Record<MixPart, string | null>;
}

/**
 * Re-roll `parts` of `current`, each from its own theme. A part that rolls the same kind
 * it already was is rolled again (when the theme has more than one kind), so a re-roll is visible.
 */
export function mixParts(opts: {
  current: Uint8ClampedArray;
  kinds: Record<MixPart, string | null>;
  themes: Record<MixPart, Theme>;
  parts: MixPart[];
  /** Parts to keep even if they are empty. Other empty parts are filled in, so a skin is never half blank. */
  locked?: MixPart[];
  wild?: boolean;
  gender?: GenderChoice;
  /** Give new people the skin tone of the parts that are kept (when those show skin). */
  matchTone?: boolean;
  /** Take parts that come from the same theme from one roll, so they match (one outfit). */
  together?: boolean;
}): MixResult {
  const pixels = new Uint8ClampedArray(opts.current);
  const kinds = { ...opts.kinds };
  const empty = (part: MixPart) => {
    const z = new Uint8ClampedArray(64 * 64 * 4);
    copyPart(z, opts.current, part);
    for (let i = 3; i < z.length; i += 4) if (z[i]) return false;
    return true;
  };
  const parts = MIX_PARTS.filter((p) => opts.parts.includes(p) || (!opts.locked?.includes(p) && empty(p)));
  const kept = MIX_PARTS.filter((p) => !parts.includes(p));
  const skinTone = (opts.matchTone && sampleSkinTone(opts.current, kept)) || undefined;
  const shared = new Map<Theme, ReturnType<typeof createRandomSkin>>();
  for (const part of parts) {
    const theme = opts.themes[part];
    const o = { theme, wild: opts.wild, gender: opts.gender, skinTone };
    let roll = (opts.together && shared.get(theme)) || createRandomSkin(o);
    for (let i = 0; i < 4 && !shared.has(theme) && kindOf(roll.spec) === kinds[part] && kindOf(roll.spec) !== theme; i++) {
      roll = createRandomSkin(o);
    }
    shared.set(theme, roll);
    copyPart(pixels, roll.pixels, part);
    kinds[part] = kindOf(roll.spec);
  }
  return { pixels, kinds };
}
