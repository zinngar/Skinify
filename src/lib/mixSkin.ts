/**
 * Mix & match: build a skin from parts of different skins (e.g. a creeper head on a knight).
 * Each part is a fixed set of boxes in the 64x64 layout (base + its overlay), so parts can be
 * copied between any two skins, generated or hand-made.
 */
import { BASE_BOXES as B, OVERLAY_BOXES as O, FACES, faceRect, type Box } from './skinCore.ts';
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
  for (const part of parts) {
    const theme = opts.themes[part];
    let roll = createRandomSkin({ theme, wild: opts.wild, gender: opts.gender });
    for (let i = 0; i < 4 && kindOf(roll.spec) === kinds[part] && kindOf(roll.spec) !== theme; i++) {
      roll = createRandomSkin({ theme, wild: opts.wild, gender: opts.gender });
    }
    copyPart(pixels, roll.pixels, part);
    kinds[part] = kindOf(roll.spec);
  }
  return { pixels, kinds };
}
