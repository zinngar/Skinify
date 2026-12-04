/**
 * Checks a skin for things that look wrong in the game, each with a fix:
 * see-through pixels on the body (shown black), half-transparent outer pixels, pixels outside the
 * skin layout, and a solid outer head layer (an old 64x32 skin's background covering the face).
 */
import { BASE_MASK, OVERLAY_BOXES, OVERLAY_MASK, faceRect, FACES } from './skinCore.ts';
import { SLIM_BASE_MASK, SLIM_OVERLAY_MASK, type ArmModel } from './armModel.ts';

export type IssueId = 'holes' | 'partial' | 'stray' | 'solidHat';
export interface SkinIssue { id: IssueId; count: number; title: string; detail: string; fix: string }

const masks = (model: ArmModel) => (model === 'slim' ? { base: SLIM_BASE_MASK, over: SLIM_OVERLAY_MASK } : { base: BASE_MASK, over: OVERLAY_MASK });

const HAT: number[] = (() => {
  const out: number[] = [];
  for (const f of FACES) {
    const [x0, y0, w, h] = faceRect(OVERLAY_BOXES.hat, f);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) out.push(y * 64 + x);
  }
  return out;
})();

/** The hat layer is fully opaque and nearly one colour: an old-style background, not a real hat. */
const solidHat = (px: Uint8ClampedArray) => {
  if (HAT.some((i) => px[i * 4 + 3] < 255)) return false;
  const first = HAT[0] * 4;
  const same = HAT.filter((i) => Math.abs(px[i * 4] - px[first]) + Math.abs(px[i * 4 + 1] - px[first + 1]) + Math.abs(px[i * 4 + 2] - px[first + 2]) < 12).length;
  return same >= HAT.length * 0.9;
};

export function checkSkin(px: Uint8ClampedArray, model: ArmModel): SkinIssue[] {
  const { base, over } = masks(model);
  let holes = 0, partial = 0, stray = 0;
  for (let i = 0; i < 64 * 64; i++) {
    const a = px[i * 4 + 3];
    if (base[i] && a < 255) holes++;
    else if (over[i] && a > 0 && a < 255) partial++;
    else if (!base[i] && !over[i] && a > 0) stray++;
  }
  const issues: SkinIssue[] = [];
  if (holes) issues.push({
    id: 'holes', count: holes, title: `${holes} see-through pixel${holes > 1 ? 's' : ''} on the body`,
    detail: 'The inner layer must be solid. In the game these show up black (or as the colour hidden under them).',
    fix: 'Fill them from the colours around them',
  });
  if (partial) issues.push({
    id: 'partial', count: partial, title: `${partial} half-transparent outer pixel${partial > 1 ? 's' : ''}`,
    detail: 'Java shows outer-layer pixels either solid or not at all, so faded pixels look different in the game.',
    fix: 'Make each one solid or clear',
  });
  if (solidHat(px)) issues.push({
    id: 'solidHat', count: HAT.length, title: 'The outer head layer is one solid colour',
    detail: 'Old skins often have a filled background here, which covers the whole face in the game.',
    fix: 'Clear the outer head layer',
  });
  if (stray) issues.push({
    id: 'stray', count: stray, title: `${stray} pixel${stray > 1 ? 's' : ''} outside the skin areas`,
    detail: 'The game never shows these, so they are harmless, but they make the file messy.',
    fix: 'Clear them',
  });
  return issues;
}

/** Apply the fix for one issue to a copy of `px`. */
export function fixSkin(px: Uint8ClampedArray, model: ArmModel, id: IssueId): Uint8ClampedArray {
  const out = new Uint8ClampedArray(px);
  const { base, over } = masks(model);
  if (id === 'partial') {
    for (let i = 0; i < 64 * 64; i++) if (over[i] && !base[i]) out[i * 4 + 3] = out[i * 4 + 3] >= 128 ? 255 : 0;
  } else if (id === 'stray') {
    for (let i = 0; i < 64 * 64; i++) if (!base[i] && !over[i]) out.fill(0, i * 4, i * 4 + 4);
  } else if (id === 'solidHat') {
    for (const i of HAT) out.fill(0, i * 4, i * 4 + 4);
  } else if (id === 'holes') {
    // half-transparent pixels keep their colour; empty ones grow in from solid neighbours
    for (let i = 0; i < 64 * 64; i++) if (base[i] && out[i * 4 + 3] > 0) out[i * 4 + 3] = 255;
    for (let pass = 0; pass < 64; pass++) {
      const todo: number[] = [];
      for (let i = 0; i < 64 * 64; i++) if (base[i] && out[i * 4 + 3] < 255) todo.push(i);
      if (!todo.length) break;
      const fills: [number, number[]][] = [];
      for (const i of todo) {
        const x = i % 64, y = (i / 64) | 0;
        const n = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]
          .filter(([a, b]) => a >= 0 && a < 64 && b >= 0 && b < 64 && base[b * 64 + a] && out[(b * 64 + a) * 4 + 3] === 255)
          .map(([a, b]) => (b * 64 + a) * 4);
        if (n.length) fills.push([i, [0, 1, 2].map((c) => Math.round(n.reduce((s, j) => s + out[j + c], 0) / n.length))]);
      }
      if (!fills.length) {
        // a face with no solid pixels at all: a neutral grey
        for (const i of todo) out.set([128, 128, 128, 255], i * 4);
        break;
      }
      for (const [i, c] of fills) out.set([...c, 255], i * 4);
    }
  }
  return out;
}
