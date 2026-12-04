import type { ArmModel } from './armModel.ts';

/** [srcX, srcY, w, h, dstX, dstY] front faces (base, then overlay) laid out as a standing figure. */
const parts = (arm: number): [number, number, number, number, number, number][] => {
  const body = arm;
  return [
    [8, 8, 8, 8, body, 0], [40, 8, 8, 8, body, 0], // head, hat
    [20, 20, 8, 12, body, 8], [20, 36, 8, 12, body, 8], // body, jacket
    [44, 20, arm, 12, 0, 8], [44, 36, arm, 12, 0, 8], // right arm (on the viewer's left)
    [36, 52, arm, 12, body + 8, 8], [52, 52, arm, 12, body + 8, 8], // left arm
    [4, 20, 4, 12, body, 20], [4, 36, 4, 12, body, 20], // right leg
    [20, 52, 4, 12, body + 4, 20], [4, 52, 4, 12, body + 4, 20], // left leg
  ];
};

const cache = new Map<string, string>();

/** A small front view (PNG data URL) of a skin texture, for lists of saved skins. */
export function frontView(src: HTMLImageElement, key: string, model: ArmModel): string {
  const hit = cache.get(key);
  if (hit) return hit;
  const arm = model === 'slim' ? 3 : 4;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const dx = (16 - (arm * 2 + 8)) / 2;
  for (const [sx, sy, w, h, x, y] of parts(arm)) ctx.drawImage(src, sx, sy, w, h, dx + x, y, w, h);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

/** Back faces laid out as a standing figure seen from behind (the right arm is on the viewer's right). */
const backParts = (arm: number): [number, number, number, number, number, number][] => {
  const body = arm;
  return [
    [24, 8, 8, 8, body, 0], [56, 8, 8, 8, body, 0], // head, hat
    [32, 20, 8, 12, body, 8], [32, 36, 8, 12, body, 8], // body, jacket
    [40 + arm, 52, arm, 12, 0, 8], [56 + arm, 52, arm, 12, 0, 8], // left arm, sleeve
    [48 + arm, 20, arm, 12, body + 8, 8], [48 + arm, 36, arm, 12, body + 8, 8], // right arm, sleeve
    [28, 52, 4, 12, body, 20], [12, 52, 4, 12, body, 20], // left leg, pants
    [12, 20, 4, 12, body + 4, 20], [12, 36, 4, 12, body + 4, 20], // right leg, pants
  ];
};

/** A front or back view at `scale` pixels per skin pixel (PNG data URL), for the gallery. */
export function figureView(src: HTMLImageElement, model: ArmModel, side: 'front' | 'back', scale = 1): string {
  const arm = model === 'slim' ? 3 : 4;
  const canvas = document.createElement('canvas');
  canvas.width = 16 * scale;
  canvas.height = 32 * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const dx = (16 - (arm * 2 + 8)) / 2;
  for (const [sx, sy, w, h, x, y] of side === 'front' ? parts(arm) : backParts(arm)) {
    ctx.drawImage(src, sx, sy, w, h, (dx + x) * scale, y * scale, w * scale, h * scale);
  }
  return canvas.toDataURL();
}
