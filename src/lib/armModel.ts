/**
 * Classic (Steve, 4-px) and slim (Alex, 3-px) arms. Both use the same 64x64 layout except the
 * four arm boxes, which are one pixel narrower in a slim skin. The generators paint classic arms;
 * `toSlim` squeezes them (dropping one column of the front, back, top and bottom faces) and
 * `toClassic` widens them again by repeating a column, so classic -> slim -> classic keeps a slim
 * skin's pixels exactly.
 */
import { BASE_BOXES, OVERLAY_BOXES, box, regionMask, validateSkin, type Box } from './skinCore.ts';

export type ArmModel = 'classic' | 'slim';

/** Top-left corner of each arm box (base and overlay). */
const ARMS: [number, number][] = [[40, 16], [32, 48], [40, 32], [48, 48]];

/** For each column of a slim 3-wide face, the classic column it comes from (front/top/bottom, back). */
const KEEP_FRONT = [0, 1, 3];
const KEEP_BACK = [0, 2, 3];
/** For each column of a classic 4-wide face, the slim column it is rebuilt from. */
const WIDEN_FRONT = [0, 1, 1, 2];
const WIDEN_BACK = [0, 1, 1, 2];

/** Remap the arm boxes of `src` into a new array. `faces` lists [srcX, dstX, columns] per strip. */
function remap(src: Uint8ClampedArray, strips: (u: number) => { y0: number; rows: number; segs: [number, number, number[]][] }[], width: (u: number) => [number, number][]) {
  const out = new Uint8ClampedArray(src);
  for (const [u, v] of ARMS) {
    // clear the whole 16x16 arm area first, then copy each strip into place
    for (const [x0, x1] of width(u)) {
      for (let y = v; y < v + 16; y++) for (let x = x0; x < x1; x++) out.fill(0, (y * 64 + x) * 4, (y * 64 + x) * 4 + 4);
    }
    for (const { y0, rows, segs } of strips(u)) {
      for (let y = v + y0; y < v + y0 + rows; y++) {
        for (const [sx, dx, cols] of segs) {
          cols.forEach((c, i) => {
            const s = (y * 64 + sx + c) * 4, d = (y * 64 + dx + i) * 4;
            out.set(src.subarray(s, s + 4), d);
          });
        }
      }
    }
  }
  return out;
}

const area = (u: number): [number, number][] => [[u, u + 16]];

/** A classic skin's texture with slim (3-px) arms. */
export const toSlim = (px: Uint8ClampedArray) => remap(px, (u) => [
  // top and bottom faces
  { y0: 0, rows: 4, segs: [[u + 4, u + 4, KEEP_FRONT], [u + 8, u + 7, KEEP_FRONT]] },
  // right, front, left, back faces
  { y0: 4, rows: 12, segs: [[u, u, [0, 1, 2, 3]], [u + 4, u + 4, KEEP_FRONT], [u + 8, u + 7, [0, 1, 2, 3]], [u + 12, u + 11, KEEP_BACK]] },
], area);

/** A slim skin's texture with classic (4-px) arms. */
export const toClassic = (px: Uint8ClampedArray) => remap(px, (u) => [
  { y0: 0, rows: 4, segs: [[u + 4, u + 4, WIDEN_FRONT], [u + 7, u + 8, WIDEN_FRONT]] },
  { y0: 4, rows: 12, segs: [[u, u, [0, 1, 2, 3]], [u + 4, u + 4, WIDEN_FRONT], [u + 7, u + 8, [0, 1, 2, 3]], [u + 11, u + 12, WIDEN_BACK]] },
], area);

export const convertArms = (px: Uint8ClampedArray, from: ArmModel, to: ArmModel) =>
  from === to ? new Uint8ClampedArray(px) : to === 'slim' ? toSlim(px) : toClassic(px);

const slimBoxes = (boxes: Record<string, Box>) =>
  Object.values(boxes).map((b) => (ARMS.some(([u, v]) => u === b.u && v === b.v) ? box(b.u, b.v, 3, b.h, b.d) : b));
export const SLIM_BASE_MASK = regionMask(slimBoxes(BASE_BOXES));
export const SLIM_OVERLAY_MASK = regionMask(slimBoxes(OVERLAY_BOXES));
export const validateSlimSkin = (px: Uint8ClampedArray) => validateSkin(px, { base: SLIM_BASE_MASK, overlay: SLIM_OVERLAY_MASK });

/**
 * Guess whether a skin image has slim arms: the strip a classic right arm uses for its back face
 * (x 54-55) is empty while the rest of the arm is painted.
 */
export function detectArmModel(px: Uint8ClampedArray): ArmModel {
  const a = (x: number, y: number) => px[(y * 64 + x) * 4 + 3];
  let painted = 0;
  for (let y = 20; y < 32; y++) {
    for (let x = 40; x < 54; x++) if (a(x, y)) painted++;
    if (a(54, y) || a(55, y)) return 'classic';
  }
  return painted > 100 ? 'slim' : 'classic';
}
