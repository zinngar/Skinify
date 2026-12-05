/**
 * Totem pictures: the front of a skin squeezed into a small 16 × 16 figure (the face at full
 * size, the body, arms and legs shrunk under it), plus a Java Edition resource pack that shows
 * it in place of the totem item.
 */
import type { ArmModel } from './armModel';
import { canvasPng as pngBytes, makeZip } from './zip.ts';

export const TOTEM_POSES = { out: 'Arms out', down: 'Arms down', up: 'Arms up' } as const;
export type TotemPose = keyof typeof TOTEM_POSES;
export const TOTEM_POSE_IDS = Object.keys(TOTEM_POSES) as TotemPose[];

export interface TotemOptions {
  pose: TotemPose;
  /** A dark line around the figure, so it reads on any background. */
  outline: boolean;
}

export const TOTEM_SIZE = 16;
type C = [number, number, number, number];
const CLEAR: C = [0, 0, 0, 0];

/** The front of one body part with its outer layer on top, as rows of colours. */
const front = (skin: Uint8ClampedArray, bx: number, by: number, ox: number, oy: number, w: number, h: number): C[][] => {
  const rows: C[][] = [];
  for (let y = 0; y < h; y++) {
    const row: C[] = [];
    for (let x = 0; x < w; x++) {
      const o = ((oy + y) * 64 + ox + x) * 4;
      const b = ((by + y) * 64 + bx + x) * 4;
      const i = skin[o + 3] >= 128 ? o : b;
      row.push(skin[i + 3] >= 128 ? [skin[i], skin[i + 1], skin[i + 2], 255] : CLEAR);
    }
    rows.push(row);
  }
  return rows;
};

/**
 * Shrinks `src` to w × h. Each cell takes the most common colour of the pixels it covers (not the
 * average), so pixel art stays crisp instead of going muddy.
 */
const shrink = (src: C[][], w: number, h: number): C[][] => {
  const sh = src.length, sw = src[0].length;
  const out: C[][] = [];
  for (let y = 0; y < h; y++) {
    const row: C[] = [];
    const y0 = Math.floor((y * sh) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * sh) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * sw) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * sw) / w));
      const counts = new Map<number, { c: C; n: number }>();
      let clear = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const c = src[sy][sx];
          if (c[3] === 0) { clear++; continue; }
          // close shades count as one colour, so shading doesn't split the vote
          const k = ((c[0] >> 4) << 8) | ((c[1] >> 4) << 4) | (c[2] >> 4);
          const e = counts.get(k);
          if (e) e.n++;
          else counts.set(k, { c, n: 1 });
        }
      }
      const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
      row.push(best && best.n * 2 >= clear ? best.c : CLEAR);
    }
    out.push(row);
  }
  return out;
};

/** Turns rows a quarter turn: the top of the part ends up on the right (`toRight`) or the left. */
const turn = (src: C[][], toRight: boolean): C[][] => {
  const h = src.length, w = src[0].length;
  const out: C[][] = [];
  for (let y = 0; y < w; y++) {
    const row: C[] = [];
    for (let x = 0; x < h; x++) row.push(toRight ? src[x][w - 1 - y] : src[h - 1 - x][y]);
    out.push(row);
  }
  return out;
};

/** The 16 × 16 totem picture of a skin, as RGBA. */
export function skinTotem(skin: Uint8ClampedArray, model: ArmModel, opts: TotemOptions): Uint8ClampedArray<ArrayBuffer> {
  const N = TOTEM_SIZE;
  const grid: C[][] = Array.from({ length: N }, () => Array.from({ length: N }, () => CLEAR));
  const put = (part: C[][], x: number, y: number) => {
    part.forEach((row, dy) => row.forEach((c, dx) => {
      if (c[3] && y + dy >= 0 && y + dy < N && x + dx >= 0 && x + dx < N) grid[y + dy][x + dx] = c;
    }));
  };
  const aw = model === 'slim' ? 3 : 4;
  const head = front(skin, 8, 8, 40, 8, 8, 8);
  const body = front(skin, 20, 20, 20, 36, 8, 12);
  // the skin's right arm and leg are on the left of the picture (we see the figure from the front)
  const rArm = front(skin, 44, 20, 44, 36, aw, 12);
  const lArm = front(skin, 36, 52, 52, 52, aw, 12);
  const rLeg = front(skin, 4, 20, 4, 36, 4, 12);
  const lLeg = front(skin, 20, 52, 4, 52, 4, 12);

  // Rows: head 0–7, body 8–12, legs 13–15 (one row of air left for the outline at the sides)
  put(shrink(body, 6, 5), 5, 8);
  put(shrink(rLeg, 3, 3), 5, 13);
  put(shrink(lLeg, 3, 3), 8, 13);
  if (opts.pose === 'out') {
    // straight out sideways, two pixels thick, shoulders against the body
    put(turn(shrink(rArm, 2, 4), false), 1, 8);
    put(turn(shrink(lArm, 2, 4), true), 11, 8);
  } else if (opts.pose === 'down') {
    put(shrink(rArm, 2, 5), 3, 8);
    put(shrink(lArm, 2, 5), 11, 8);
  } else {
    // raised beside the head, hands up
    const r = shrink(rArm, 2, 6), l = shrink(lArm, 2, 6);
    // a column of air between arm and head, so the outline can show it
    put(r.slice().reverse(), 1, 3);
    put(l.slice().reverse(), 13, 3);
    put([[r[0][0], r[0][1], r[0][1]]], 2, 8); // shoulders reach across to the body
    put([[l[0][0], l[0][0], l[0][1]]], 11, 8);
  }
  put(head, 4, 0);

  if (opts.outline) {
    const filled = grid.map((row) => row.map((c) => c[3] > 0));
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (filled[y][x]) continue;
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => filled[y + dy]?.[x + dx]);
        if (near) grid[y][x] = [24, 20, 28, 255];
      }
    }
  }
  const px = new Uint8ClampedArray(N * N * 4);
  grid.forEach((row, y) => row.forEach((c, x) => px.set(c, (y * N + x) * 4)));
  return px;
}

/** The totem drawn `scale` times bigger with square pixels, on a canvas. */
export const totemCanvas = (px: Uint8ClampedArray<ArrayBuffer>, scale = 1): HTMLCanvasElement => {
  const small = document.createElement('canvas');
  small.width = small.height = TOTEM_SIZE;
  small.getContext('2d')!.putImageData(new ImageData(px, TOTEM_SIZE, TOTEM_SIZE), 0, 0);
  if (scale === 1) return small;
  const big = document.createElement('canvas');
  big.width = big.height = TOTEM_SIZE * scale;
  const ctx = big.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, big.width, big.height);
  return big;
};


/**
 * A Java Edition resource pack that swaps the totem item's picture for this one. It declares a
 * wide range of pack versions so current releases accept it.
 */
export async function totemPack(px: Uint8ClampedArray<ArrayBuffer>, name = 'My totem'): Promise<Blob> {
  const mcmeta = {
    pack: {
      pack_format: 34,
      supported_formats: { min_inclusive: 15, max_inclusive: 999 },
      min_format: 15,
      max_format: 999,
      description: `${name} · made with Skin Studio`,
    },
  };
  return makeZip([
    { name: 'pack.mcmeta', data: JSON.stringify(mcmeta, null, 2) },
    { name: 'pack.png', data: await pngBytes(totemCanvas(px, 8)) },
    { name: 'assets/minecraft/textures/item/totem_of_undying.png', data: await pngBytes(totemCanvas(px)) },
  ]);
}
