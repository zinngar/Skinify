/**
 * Pixel operations shared by the 2D editor and painting on the 3D model: brush, eraser,
 * darken/lighten, and mirror drawing (the matching pixel on the other side of the body).
 */
import { BASE_BOXES, BASE_MASK, OVERLAY_BOXES, OVERLAY_MASK, FACES, box, faceRect, regionMask, type Box } from './skinCore.ts';
import type { ArmModel } from './armModel.ts';

export type ToolId = 'brush' | 'eraser' | 'picker' | 'fill' | 'line' | 'rect' | 'darken' | 'lighten' | 'gradient' | 'noise' | 'stamp' | 'pattern' | 'select' | 'outline' | 'text';
export type Point = { x: number; y: number };
/** Which layer the brush may paint: both, the inner (base) layer only, or the outer layer only. */
export type LayerTarget = 'both' | 'inner' | 'outer';
export type BodyPart = 'head' | 'body' | 'arms' | 'legs';
export const BODY_PARTS: BodyPart[] = ['head', 'body', 'arms', 'legs'];

const PART_MASKS: Record<BodyPart, Uint8Array> = {
  head: regionMask([BASE_BOXES.head, OVERLAY_BOXES.hat]),
  body: regionMask([BASE_BOXES.body, OVERLAY_BOXES.jacket]),
  arms: regionMask([BASE_BOXES.rightArm, BASE_BOXES.leftArm, OVERLAY_BOXES.rightSleeve, OVERLAY_BOXES.leftSleeve]),
  legs: regionMask([BASE_BOXES.rightLeg, BASE_BOXES.leftLeg, OVERLAY_BOXES.rightPants, OVERLAY_BOXES.leftPants]),
};

/**
 * The pixels the brush may change (1) for a layer choice and protected body parts, or null when
 * everything may be painted.
 */
export function editMask(layer: LayerTarget, protectedParts: BodyPart[]): Uint8Array | null {
  if (layer === 'both' && !protectedParts.length) return null;
  const m = new Uint8Array(64 * 64);
  for (let i = 0; i < m.length; i++) {
    const inLayer = layer === 'inner' ? BASE_MASK[i] : layer === 'outer' ? OVERLAY_MASK[i] : BASE_MASK[i] || OVERLAY_MASK[i];
    m[i] = inLayer && !protectedParts.some((p) => PART_MASKS[p][i]) ? 1 : 0;
  }
  return m;
}

const slim = (b: Box) => box(b.u, b.v, 3, b.h, b.d);

/** Each box and the box that mirrors it (left and right limbs swap; head and body mirror onto themselves). */
const pairs = (model: ArmModel): [Box, Box][] => {
  const arm = (b: Box) => (model === 'slim' ? slim(b) : b);
  const B = BASE_BOXES, O = OVERLAY_BOXES;
  return [
    [B.head, B.head], [B.body, B.body], [B.rightLeg, B.leftLeg], [B.leftLeg, B.rightLeg],
    [arm(B.rightArm), arm(B.leftArm)], [arm(B.leftArm), arm(B.rightArm)],
    [O.hat, O.hat], [O.jacket, O.jacket], [O.rightPants, O.leftPants], [O.leftPants, O.rightPants],
    [arm(O.rightSleeve), arm(O.leftSleeve)], [arm(O.leftSleeve), arm(O.rightSleeve)],
  ];
};

const buildMirror = (model: ArmModel) => {
  const map = new Int16Array(64 * 64).fill(-1);
  for (const [a, b] of pairs(model)) {
    for (const f of FACES) {
      // the right face mirrors onto the left face; every face is flipped left-to-right
      const g = f === 'right' ? 'left' : f === 'left' ? 'right' : f;
      const [ax, ay, w, h] = faceRect(a, f);
      const [bx, by] = faceRect(b, g);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) map[(ay + y) * 64 + ax + x] = (by + y) * 64 + bx + (w - 1 - x);
    }
  }
  return map;
};
const MIRRORS: Record<ArmModel, Int16Array> = { classic: buildMirror('classic'), slim: buildMirror('slim') };

/** The pixel that mirrors (x, y) across the middle of the body, or null outside the skin layout. */
export function mirrorPoint(x: number, y: number, model: ArmModel): Point | null {
  if (x < 0 || x >= 64 || y < 0 || y >= 64) return null;
  const i = MIRRORS[model][y * 64 + x];
  return i < 0 ? null : { x: i % 64, y: Math.floor(i / 64) };
}

/** Pixels on a straight line from a to b (Bresenham). */
export function linePoints(a: Point, b: Point): Point[] {
  const out: Point[] = [];
  let { x, y } = a;
  const dx = Math.abs(b.x - x), dy = -Math.abs(b.y - y);
  const sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    out.push({ x, y });
    if (x === b.x && y === b.y) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return out;
}

/** Pixels on the outline of the rectangle with corners a and b. */
export function rectPoints(a: Point, b: Point): Point[] {
  const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
  const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
  const out: Point[] = [];
  for (let x = x0; x <= x1; x++) out.push({ x, y: y0 }, { x, y: y1 });
  for (let y = y0 + 1; y < y1; y++) out.push({ x: x0, y }, { x: x1, y });
  return out;
}

/** A square brush of `size` pixels centered on p. */
export function brushPoints(p: Point, size: number): Point[] {
  const off = Math.floor(size / 2);
  const out: Point[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) out.push({ x: p.x - off + x, y: p.y - off + y });
  return out;
}

export interface PaintOptions {
  /**
   * brush paints, eraser clears, darken/lighten shade what is there, noise paints the colour in
   * slightly varied shades (shading and noise change a pixel once per stroke).
   */
  mode: 'brush' | 'eraser' | 'darken' | 'lighten' | 'noise';
  color: string;
  mirror: boolean;
  model: ArmModel;
  /** Pixels already shaded in this stroke, so going over them again doesn't keep darkening. */
  touched?: Set<number>;
  /** Only pixels set in this mask change (see editMask). */
  mask?: Uint8Array | null;
}

/** Apply a paint mode to the given pixels (and their mirror images) on a 64x64 canvas. */
export function paintPoints(ctx: CanvasRenderingContext2D, points: Point[], o: PaintOptions) {
  const all: Point[] = [];
  for (const p of points) {
    all.push(p);
    if (o.mirror) { const m = mirrorPoint(p.x, p.y, o.model); if (m) all.push(m); }
  }
  ctx.fillStyle = o.color;
  for (const { x, y } of all) {
    if (x < 0 || x >= 64 || y < 0 || y >= 64) continue;
    if (o.mask && !o.mask[y * 64 + x]) continue;
    if (o.mode === 'brush') ctx.fillRect(x, y, 1, 1);
    else if (o.mode === 'eraser') ctx.clearRect(x, y, 1, 1);
    else {
      const key = y * 64 + x;
      if (o.touched?.has(key)) continue;
      o.touched?.add(key);
      if (o.mode === 'noise') {
        const f = 0.86 + Math.random() * 0.26;
        const [r, g, b] = [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(o.color.slice(i, i + 2), 16) * f))));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 1, 1);
        continue;
      }
      const px = ctx.getImageData(x, y, 1, 1);
      const d = px.data;
      if (!d[3]) continue;
      for (let i = 0; i < 3; i++) d[i] = o.mode === 'darken' ? Math.round(d[i] * 0.82) : Math.round(d[i] + (255 - d[i]) * 0.2);
      ctx.putImageData(px, x, y);
    }
  }
}

/**
 * The pixels a gradient started at `p` fills: the connected area of p's colour, inside the skin
 * layout (and the mask, if any).
 */
export function fillRegion(px: Uint8ClampedArray, p: Point, mask?: Uint8Array | null, tolerance = 0): number[] {
  const start = p.y * 64 + p.x;
  const ok = (i: number) => (BASE_MASK[i] || OVERLAY_MASK[i]) && (!mask || mask[i]);
  if (!ok(start)) return [];
  const t = start * 4;
  // the same colour, or (with a tolerance) a close shade of it; never mixing see-through and solid
  const same = (i: number) => {
    const j = i * 4;
    if ((px[j + 3] === 0) !== (px[t + 3] === 0)) return false;
    const d = Math.abs(px[j] - px[t]) + Math.abs(px[j + 1] - px[t + 1]) + Math.abs(px[j + 2] - px[t + 2]) + Math.abs(px[j + 3] - px[t + 3]);
    return d <= tolerance;
  };
  const seen = new Uint8Array(64 * 64);
  const out: number[] = [];
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const i = stack.pop()!;
    out.push(i);
    const x = i % 64, y = (i / 64) | 0;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || nx >= 64 || ny < 0 || ny >= 64) continue;
      const j = ny * 64 + nx;
      if (seen[j] || !ok(j) || !same(j)) continue;
      seen[j] = 1;
      stack.push(j);
    }
  }
  return out;
}

/** Fill `region` with a gradient from colour a (at point `from`) to colour b (at `to`). */
export function paintGradient(px: Uint8ClampedArray, region: number[], from: Point, to: Point, a: string, b: string) {
  const ca = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const cb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const dx = to.x - from.x, dy = to.y - from.y;
  const len2 = dx * dx + dy * dy || 1;
  for (const i of region) {
    const x = i % 64, y = (i / 64) | 0;
    const t = Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / len2));
    for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.round(ca[c] + (cb[c] - ca[c]) * t);
    px[i * 4 + 3] = 255;
  }
}

// ---------------------------------------------------------------------------
// Stamps, pattern fills and copying one side of the body to the other
// ---------------------------------------------------------------------------

/** Small shapes for the stamp tool, centred on the tapped pixel. */
export const STAMPS = {
  star: ['..#..', '.###.', '#####', '.###.', '.#.#.'],
  heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  diamond: ['..#..', '.###.', '#####', '.###.', '..#..'],
  circle: ['.###.', '#####', '#####', '#####', '.###.'],
  smile: ['#...#', '.....', '#...#', '.###.', '.....'],
  bolt: ['..##.', '.##..', '####.', '..##.', '.##..'],
  skull: ['.###.', '#.#.#', '#####', '.###.', '.#.#.'],
  flower: ['.#.#.', '#####', '.#.#.', '#####', '.#.#.'],
  cross: ['..#..', '..#..', '#####', '..#..', '..#..'],
  note: ['..##.', '..#.#', '..#..', '###..', '##...'],
} as const;
export type StampId = keyof typeof STAMPS;
export const STAMP_IDS = Object.keys(STAMPS) as StampId[];

/** The pixels of a stamp centred on p. */
export function stampPoints(p: Point, id: StampId): Point[] {
  const rows = STAMPS[id];
  const out: Point[] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') out.push({ x: p.x - 2 + x, y: p.y - 2 + y }); }));
  return out;
}

/** Two-colour patterns for the pattern fill (brush colour and the second colour). */
export const PATTERNS = {
  stripes: (x: number, y: number) => y % 2 === 0,
  wide: (x: number, y: number) => y % 4 < 2,
  columns: (x: number) => x % 2 === 0,
  checks: (x: number, y: number) => (x + y) % 2 === 0,
  bigChecks: (x: number, y: number) => ((x >> 1) + (y >> 1)) % 2 === 0,
  diagonal: (x: number, y: number) => (x + y) % 4 < 2,
  dots: (x: number, y: number) => x % 3 !== 1 || y % 3 !== 1,
  zigzag: (x: number, y: number) => (y + Math.abs((x % 4) - 2)) % 4 < 2,
  plaid: (x: number, y: number) => x % 4 !== 0 && y % 4 !== 0,
} as const;
export type PatternId = keyof typeof PATTERNS;
export const PATTERN_IDS = Object.keys(PATTERNS) as PatternId[];

/** Fill `region` with a pattern of colours a (pattern) and b (background), aligned to the texture. */
export function paintPattern(px: Uint8ClampedArray, region: number[], id: PatternId, a: string, b: string) {
  const ca = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const cb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  for (const i of region) {
    const c = PATTERNS[id](i % 64, (i / 64) | 0) ? ca : cb;
    for (let k = 0; k < 3; k++) px[i * 4 + k] = c[k];
    px[i * 4 + 3] = 255;
  }
}

/**
 * Which side of the body each pixel is on, as seen from the front: 1 = the viewer's left (the
 * player's right arm and leg), 2 = the viewer's right, 0 = not on the skin.
 */
const buildSides = (model: ArmModel) => {
  const side = new Uint8Array(64 * 64);
  const arm = (b: Box) => (model === 'slim' ? slim(b) : b);
  const B = BASE_BOXES, O = OVERLAY_BOXES;
  const whole: [Box, number][] = [[B.rightLeg, 1], [O.rightPants, 1], [arm(B.rightArm), 1], [arm(O.rightSleeve), 1], [B.leftLeg, 2], [O.leftPants, 2], [arm(B.leftArm), 2], [arm(O.leftSleeve), 2]];
  for (const [b, s] of whole) for (const f of FACES) {
    const [fx, fy, w, h] = faceRect(b, f);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) side[(fy + y) * 64 + fx + x] = s;
  }
  for (const b of [B.head, B.body, O.hat, O.jacket]) for (const f of FACES) {
    const [fx, fy, w, h] = faceRect(b, f);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // the player's right side faces the viewer's left; seen from behind, the back face is flipped
      const s = f === 'right' ? 1 : f === 'left' ? 2 : f === 'back' ? (x >= w / 2 ? 1 : 2) : x < w / 2 ? 1 : 2;
      side[(fy + y) * 64 + fx + x] = s;
    }
  }
  return side;
};
const SIDES: Record<ArmModel, Uint8Array> = { classic: buildSides('classic'), slim: buildSides('slim') };

/** Copy one side of the body onto the other, mirrored: from 'left' or 'right' as seen from the front. */
export function copySide(px: Uint8ClampedArray, from: 'left' | 'right', model: ArmModel) {
  const src = from === 'left' ? 1 : 2;
  const sides = SIDES[model], map = MIRRORS[model];
  const out = new Uint8ClampedArray(px);
  for (let i = 0; i < 64 * 64; i++) {
    if (sides[i] !== src || map[i] < 0) continue;
    const j = map[i];
    for (let k = 0; k < 4; k++) out[j * 4 + k] = px[i * 4 + k];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Outlines and moving a selected area
// ---------------------------------------------------------------------------

/** How different a shade may be and still count as the same area when outlining (shaded skins vary a little per pixel). */
export const OUTLINE_TOLERANCE = 60;

/** Darken the edge of `region` (pixels next to a different colour or the edge of the area) so it reads as outlined. */
export function outlineRegion(px: Uint8ClampedArray, region: number[], factor = 0.6) {
  const inside = new Uint8Array(64 * 64);
  for (const i of region) inside[i] = 1;
  const edge = region.filter((i) => {
    const x = i % 64, y = (i / 64) | 0;
    return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(([nx, ny]) => nx < 0 || nx >= 64 || ny < 0 || ny >= 64 || !inside[ny * 64 + nx]);
  });
  // A region that is all edge (a thin line) would just turn dark: leave those alone
  if (edge.length === region.length && region.length > 2) return 0;
  for (const i of edge) for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.round(px[i * 4 + c] * factor);
  return edge.length;
}

export interface Rect { x: number; y: number; w: number; h: number }

/** The rectangle between two corners (inclusive), clipped to the texture. */
export const rectBetween = (a: Point, b: Point): Rect => {
  const x0 = Math.max(0, Math.min(a.x, b.x)), y0 = Math.max(0, Math.min(a.y, b.y));
  const x1 = Math.min(63, Math.max(a.x, b.x)), y1 = Math.min(63, Math.max(a.y, b.y));
  return { x: x0, y: y0, w: Math.max(0, x1 - x0 + 1), h: Math.max(0, y1 - y0 + 1) };
};

export const inRect = (r: Rect, p: Point) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

/**
 * Move (or copy) the pixels of `r` by (dx, dy) and return the new texture. Moved pixels leave
 * transparency behind; pixels that land outside the texture, or outside the mask, are dropped.
 */
export function moveRect(src: Uint8ClampedArray, r: Rect, dx: number, dy: number, copy: boolean, mask?: Uint8Array | null): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src);
  if (!copy) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const i = y * 64 + x;
      if (!mask || mask[i]) out.fill(0, i * 4, i * 4 + 4);
    }
  }
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const tx = x + dx, ty = y + dy;
    if (tx < 0 || tx >= 64 || ty < 0 || ty >= 64) continue;
    const j = ty * 64 + tx;
    if (mask && !mask[j]) continue;
    const i = (y * 64 + x) * 4;
    out.set(src.subarray(i, i + 4), j * 4);
  }
  return out;
}

/** Mirror the pixels inside `r` left to right. */
export function flipRect(px: Uint8ClampedArray, r: Rect) {
  const src = new Uint8ClampedArray(px);
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const from = (y * 64 + (r.x + r.w - 1 - (x - r.x))) * 4;
    px.set(src.subarray(from, from + 4), (y * 64 + x) * 4);
  }
}

// ---------------------------------------------------------------------------
// Pixel text
// ---------------------------------------------------------------------------

/** A 3 × 5 pixel font: five rows of three cells per character ('#' = lit). */
const FONT: Record<string, string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'], D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'], G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'], J: ['..#', '..#', '..#', '#.#', '.#.'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'], P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '##.', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'], S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'], 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['##.', '..#', '.#.', '#..', '###'], 3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '##.', '..#', '##.'],
  6: ['.##', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '##.'],
  ' ': ['...', '...', '...', '...', '...'], '!': ['.#.', '.#.', '.#.', '...', '.#.'], '?': ['##.', '..#', '.#.', '...', '.#.'], '.': ['...', '...', '...', '...', '.#.'],
  ',': ['...', '...', '...', '.#.', '#..'], '-': ['...', '...', '###', '...', '...'], '+': ['...', '.#.', '###', '.#.', '...'], ':': ['...', '.#.', '...', '.#.', '...'],
  "'": ['.#.', '.#.', '...', '...', '...'], '&': ['.#.', '#.#', '.#.', '#.#', '.##'], '<': ['..#', '.#.', '#..', '.#.', '..#'], '>': ['#..', '.#.', '..#', '.#.', '#..'],
  '=': ['...', '###', '...', '###', '...'], '/': ['..#', '..#', '.#.', '#..', '#..'], '*': ['#.#', '.#.', '#.#', '...', '...'], '#': ['#.#', '###', '#.#', '###', '#.#'],
  '♥': ['#.#', '###', '###', '.#.', '...'],
};
const glyph = (ch: string): string[] => FONT[ch] ?? FONT['?'];

/** The characters the pixel font can draw (anything else becomes '?'). */
export const TEXT_CHARS = Object.keys(FONT).join('');

/** The pixels of `text` written in the 3 × 5 font with its top-left corner at `p` (one blank column between letters). */
export function textPoints(p: Point, text: string): Point[] {
  const out: Point[] = [];
  let x0 = p.x;
  for (const raw of text.toUpperCase()) {
    const rows = glyph(raw);
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') out.push({ x: x0 + x, y: p.y + y }); }));
    x0 += 4;
  }
  return out.filter((q) => q.x >= 0 && q.x < 64 && q.y >= 0 && q.y < 64);
}
