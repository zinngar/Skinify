/**
 * Camouflage skins: army camo patterns, ghillie suits, a bush disguise, and "block disguises"
 * that paint the whole player as a block (grass, stone, sand, planks...) so they blend in
 * standing next to the real thing. Painted over a normal human skin like the other costumes
 * (see skinPop.ts for the dispatch).
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  colorDistance, hash, hex, mix, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BOOT, H, at, cloth, flat, isSide, leather, mx, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';
import { BLOCK_MAP, BLOCK_WEIGHTS, type BlockLook } from './blockList.ts';

export type CamoKind = 'armyCamo' | 'ghillie' | 'bushDisguise' | 'blockCamo';

export const CAMO_KINDS: CamoKind[] = ['armyCamo', 'ghillie', 'bushDisguise', 'blockCamo'];
export const isCamoKind = (k: string): k is CamoKind => (CAMO_KINDS as string[]).includes(k);

export const CAMO_LABELS: Record<CamoKind, string> = {
  armyCamo: 'Army camo', ghillie: 'Ghillie suit', bushDisguise: 'Bush disguise', blockCamo: 'Block disguise',
};

export const CAMO_VARIANTS: Record<CamoKind, Record<string, number>> = {
  armyCamo: { woodland: 25, desert: 18, snow: 14, urban: 14, digital: 15, jungle: 14 },
  ghillie: { forest: 40, desert: 20, snow: 20, swamp: 20 },
  bushDisguise: { leafy: 45, berries: 25, flowers: 30 },
  blockCamo: BLOCK_WEIGHTS,
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

type Four = [string, string, string, string];

/** Army camo: base, mid, dark, and a fourth blotch color. */
const ARMY: Record<string, Four[]> = {
  woodland: [['#6b7a45', '#4a5a32', '#2f3624', '#6a5034'], ['#7a8050', '#55603a', '#33301f', '#7a5a3a'], ['#5f6e3e', '#3f4e2c', '#262c1c', '#58442c']],
  desert: [['#c9b58a', '#a88f62', '#7f6646', '#ddd0ae'], ['#d2bf92', '#b39a6c', '#8a6a44', '#c8a070'], ['#bfa87a', '#9c8258', '#6e5a3e', '#d8c8a0']],
  snow: [['#eef0f2', '#c4cad2', '#8e98a4', '#ffffff'], ['#f4f4f0', '#ccd2c8', '#9ca898', '#e2e8e4'], ['#e8eef4', '#b8c8d8', '#7c90a8', '#fafcff']],
  urban: [['#8a8c90', '#5e6066', '#34363a', '#b8babe'], ['#7a7e86', '#4e525a', '#2a2c32', '#a8acb4'], ['#94908a', '#66625c', '#3a3834', '#bcb8b0']],
  digital: [['#7d8a5a', '#5a6644', '#3a4230', '#a49c72'], ['#8a9aa8', '#5e6e7c', '#3a4652', '#b4c0c8'], ['#b8a880', '#8c7a58', '#5e5038', '#d0c4a0']],
  jungle: [['#4f7a3a', '#2f5a2a', '#1c361a', '#7a6a3a'], ['#5a8a40', '#386a30', '#22401e', '#8a7640'], ['#467034', '#2a5226', '#183016', '#6a5a30']],
};
const WILD_ARMY: Four[] = [
  ['#f0a0c8', '#d0609a', '#8a2a60', '#f8d4e6'], ['#80b8f0', '#3a78c8', '#1c3c78', '#c8e0f8'],
  ['#b890e8', '#8050c0', '#48287a', '#dcc8f4'], ['#f8b860', '#e07a28', '#8a4214', '#fcdca8'], ['#90e0b0', '#40a870', '#1c5a38', '#d0f4dc'],
];

/** Ghillie suits: four shades of strands. */
const GHILLIE: Record<string, Four[]> = {
  forest: [['#4a5a2a', '#36441e', '#62703a', '#6a5a3a'], ['#556b2f', '#3c4e22', '#70803e', '#5a4a30'], ['#45552e', '#303e20', '#5c6c3c', '#5e5232']],
  desert: [['#a8956a', '#857250', '#c4b088', '#7a6a48'], ['#b4a274', '#8e7a54', '#ccbc94', '#a08458']],
  snow: [['#e8ece8', '#c4ccc8', '#f8f8f8', '#a8b4ae'], ['#f0f0ec', '#d0d4cc', '#ffffff', '#b8beb4']],
  swamp: [['#4a5030', '#363c22', '#5e5c36', '#2e3a20'], ['#525a34', '#3c4226', '#6a663c', '#36421e']],
};

/** Bush leaves: base, dark, light. */
const LEAVES: [string, string, string][] = [
  ['#3f7a26', '#2b5a1a', '#5a962f'], ['#4a8a30', '#2f6a20', '#6aa83a'], ['#356a2a', '#22501a', '#4e8a38'], ['#5a8a2a', '#3e6a1c', '#78a83a'],
];
const AUTUMN: [string, string, string][] = [['#b0702a', '#7a4a1e', '#d0962e'], ['#a0402a', '#6a2a1c', '#c8602e']];
const BERRIES = H('#c8202a', '#3a50c0', '#7a2a9a', '#e04040');
const FLOWERS = H('#f070b0', '#f0d030', '#f4f4f4', '#a060e0', '#f08040');
/** Trousers poking out under the bush (chosen by c.pattern, so they stay with the outfit). */
const BUSH_PANTS = H('#2b3a55', '#5a4a3a', '#3d3d44');

/** Four shades of one colour, for wool and "match my build" disguises. */
export const shadesOf = (c: RGB): RGB[] => [c, scale(c, 0.84), mix(c, WHITE, 0.14), scale(c, 0.72)];
/** Tints for the colors re-roll: as is, darker, warmer, cooler, lighter. */
const TINTS: ((c: RGB) => RGB)[] = [
  (c) => c, (c) => scale(c, 0.78), (c) => mix(c, hex('#c88a40'), 0.28), (c) => mix(c, hex('#6a8ac8'), 0.28), (c) => mix(c, WHITE, 0.25),
];

/** One of `sets`, avoiding the set whose first color is `current` (so a colors re-roll always shows). */
const pickSet = <T extends RGB[]>(rng: Rng, sets: T[], current: RGB): T => {
  const others = sets.filter((s) => colorDistance(s[0], current) > 12);
  return pick(rng, others.length ? others : sets);
};
const setColors = (c: CostumeSpec, s: RGB[]) => {
  [c.main, c.alt, c.accent, c.glow] = [s[0], s[1], s[2], s[3] ?? s[1]];
};

export function genCamoColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  switch (c.kind as CamoKind) {
    case 'armyCamo': {
      const sets = (wild && rng() < 0.6 ? WILD_ARMY : ARMY[c.variant] ?? ARMY.woodland).map((s) => s.map(hex));
      setColors(c, pickSet(rng, sets, c.main));
      break;
    }
    case 'ghillie':
      setColors(c, pickSet(rng, (GHILLIE[c.variant] ?? GHILLIE.forest).map((s) => s.map(hex)), c.main));
      break;
    case 'bushDisguise': {
      const leaves = pickSet(rng, [...LEAVES, ...(wild || rng() < 0.15 ? AUTUMN : [])].map((s) => s.map(hex)), c.main);
      [c.main, c.alt, c.accent] = leaves;
      c.glow = c.variant === 'berries' ? pick(rng, BERRIES) : c.variant === 'flowers' ? (wild ? randomHue(rng, 80, 65) : pick(rng, FLOWERS)) : scale(c.alt, 0.7);
      break;
    }
    case 'blockCamo': {
      if (c.variant === 'custom') {
        // "match my build": a different tint of the chosen colour
        setColors(c, shadesOf(pick(rng, TINTS.slice(1))(c.main)));
        break;
      }
      const base = (BLOCK_MAP[c.variant] ?? BLOCK_MAP.stone).colors.map(hex);
      const tints = TINTS.map((t) => base.map(t));
      // a new disguise has the true block colors, so it matches the real block; re-rolls tint it
      const set = colorDistance(c.main, base[0]) > 12 ? tints[0] : pickSet(rng, tints, c.main);
      setColors(c, set);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

export function adaptCamoHuman(rng: Rng, _wild: boolean, kind: CamoKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.face) h.face.accessory = 'none';
  if (kind === 'armyCamo') {
    if (parts.hair) h.hair.style = h.gender === 'female' ? pick(rng, ['bob', 'short', 'sidePart']) : pick(rng, ['short', 'buzz', 'sidePart', 'buzz']);
    return;
  }
  // everything else covers the head
  if (parts.hair) h.hair.style = 'bald';
  if (parts.face) h.face.facialHair = 'none';
}

/** Re-roll buttons that visibly change something for this costume. */
export function camoRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  switch (c.kind as CamoKind) {
    case 'armyCamo': return ['skin', 'hair', 'face', 'outfit', 'colors'];
    case 'ghillie': return ['skin', 'face', 'outfit', 'colors'];
    default: return ['outfit', 'colors'];
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

/** Smooth value noise in 0..1 with `cell`-pixel blobs. */
const vnoise = (x: number, y: number, cell: number, seed: number) => {
  const gx = x / cell, gy = y / cell;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const s = (t: number) => t * t * (3 - 2 * t);
  const fx = s(gx - x0), fy = s(gy - y0);
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed), c = hash(x0, y0 + 1, seed), d = hash(x0 + 1, y0 + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};

export function paintCamoCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const sd = seed & 0xffff;
  const { main, alt, accent, glow } = c;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const skin: Paint = { c: h.skin, m: 'skin' };
  /** Peeking eyes on a head front: white with a dark pupil looking inward, in a dark gap. */
  const peek = (p: Px, shadow: boolean): Paint => {
    const m = mx(p.x);
    if (p.y === 4 && (m === 1 || m === 2)) return flat(m === 2 ? NEAR_BLACK : WHITE);
    if (shadow && p.y >= 3 && p.y <= 5 && m >= 1 && m <= 2) return flat(scale(main, 0.28));
    return null;
  };

  switch (c.kind as CamoKind) {
    case 'armyCamo': {
      const digital = c.variant === 'digital';
      const cols = [main, alt, accent, glow];
      const camo = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        const n = digital
          ? 0.55 * vnoise(x >> 1, y >> 1, 3, sd) + 0.45 * hash(x >> 1, y >> 1, sd + 7)
          : 0.7 * vnoise(x, y, 4, sd) + 0.3 * vnoise(x, y, 2, sd + 3);
        const i = n < 0.4 ? 0 : n < 0.55 ? 1 : n < 0.68 ? 2 : 3;
        return cloth(cols[i]);
      };
      const boot = c.variant === 'desert' ? hex('#8a6a44') : c.variant === 'snow' ? hex('#d8dce0') : BOOT;
      const webbing = c.variant === 'snow' ? hex('#b0b8c0') : scale(accent, 0.75);

      // headgear: helmet, boonie hat or cap, all in the same camo
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return camo(O.hat, p);
        if (c.pattern === 0) return p.y <= 2 ? camo(O.hat, p) : p.y === 3 && isSide(p) && p.face !== 'front' && p.face !== 'back' && p.x === (p.face === 'right' ? 5 : 2) ? flat(webbing) : null; // helmet + chin strap
        if (c.pattern === 1) return p.y <= 1 ? camo(O.hat, p) : p.y === 2 ? cloth(scale(main, 0.85)) : null; // boonie brim
        return p.y <= 1 ? camo(O.hat, p) : p.y === 2 && p.face === 'front' ? cloth(scale(alt, 0.8)) : null; // cap with a peak
      }, false);
      if (c.flag2) {
        // face paint stripes across the cheeks
        paint(B.head, (p) => (p.face === 'front' && (p.y === 5 || (p.y === 6 && mx(p.x) === 0)) && mx(p.x) <= 1 ? { c: mix(h.skin, accent, 0.75), m: 'skin' } : null));
      }
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if (p.y === 0 && (p.x === 3 || p.x === 4)) return skin; // collar opening
          if ((p.y === 2 || p.y === 3) && (mx(p.x) === 1 || mx(p.x) === 2)) return cloth(scale(cols[1], p.y === 2 ? 0.8 : 0.92)); // chest pockets
        }
        if (p.y === 8 && p.face !== 'top') return p.face === 'front' && (p.x === 3 || p.x === 4) ? flat(hex('#8a8a80')) : cloth(webbing); // belt
        return camo(B.body, p);
      });
      // sleeves rolled up on some
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'bottom') return skin;
          if (c.flag) return p.face === 'top' || p.y <= 5 ? camo(a, p) : p.y === 6 ? cloth(scale(main, 1.08)) : skin;
          return p.face === 'top' || p.y <= 9 ? camo(a, p) : skin;
        });
      }
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(p.y === 9 ? scale(boot, 0.85) : boot) : camo(l, p)));
      break;
    }

    case 'ghillie': {
      const cols = [main, alt, accent, glow];
      // hanging strands: colors run in short vertical streaks
      const strand = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return cloth(cols[Math.floor(hash(x, y >> 1, sd) * 4)]);
      };
      const glove = scale(alt, 0.6);
      paint(B.head, (p) => {
        // the face shows through a gap, smeared with face paint
        if (p.face === 'front' && p.y >= 3 && p.y <= 6) return null;
        return strand(B.head, p);
      });
      paint(B.head, (p) => (p.face === 'front' && p.y >= 3 && p.y <= 6 && mx(p.x) === 0 ? { c: mix(h.skin, alt, 0.7), m: 'skin' } : null));
      paint(B.body, (p) => strand(B.body, p));
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(glove) : strand(a, p)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? leather(BOOT) : strand(l, p)));
      // shaggy strands on the outer layer, with gaps so the suit looks deep
      const shag = (b: Box, keep: number, face?: (p: Px) => boolean) => paint(b, (p) => {
        if (p.face === 'bottom') return null;
        if (face && !face(p)) return null;
        const [x, y] = at(b, p);
        return hash(x, y, sd + 11) < keep ? strand(b, p) : null;
      }, false);
      shag(O.hat, 0.7, (p) => !(p.face === 'front' && p.y >= 3 && p.y <= 6 && mx(p.x) >= 1));
      shag(O.jacket, 0.6);
      for (const o of [O.rightSleeve, O.leftSleeve]) shag(o, 0.55, (p) => p.y < 10);
      for (const o of [O.rightPants, O.leftPants]) shag(o, 0.5, (p) => p.y < 9);
      break;
    }

    case 'bushDisguise': {
      const dots = c.variant !== 'leafy';
      const leaf = (b: Box, p: Px, holes = true): Paint => {
        const [x, y] = at(b, p);
        if (dots && hash(x, y, sd + 5) < 0.07) return flat(glow); // berries or flowers
        const r = hash(x, y, sd);
        return cloth(r < 0.28 ? alt : r < 0.44 ? accent : holes && r < 0.5 ? scale(alt, 0.55) : main);
      };
      const pants = BUSH_PANTS[c.pattern % BUSH_PANTS.length];
      paint(B.head, (p) => peek(p, true) ?? leaf(B.head, p));
      paint(B.body, (p) => leaf(B.body, p));
      // the arms are leafy branches, with twigs for hands
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 11 ? cloth(hex('#5a3e24')) : leaf(a, p)));
      // legs sticking out underneath
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(p.y === 10 ? scale(BOOT, 1.6) : BOOT) : cloth(pants)));
      const bushy = (b: Box, keep: number, rows = 99) => paint(b, (p) => {
        if (p.face === 'bottom' || p.y > rows) return null;
        if (b === O.hat && p.face === 'front' && p.y >= 3 && p.y <= 5 && mx(p.x) >= 1 && mx(p.x) <= 2) return null; // eye holes
        const [x, y] = at(b, p);
        return hash(x, y, sd + 9) < keep ? leaf(b, p, false) : null;
      }, false);
      bushy(O.hat, 0.78);
      bushy(O.jacket, 0.72);
      for (const o of [O.rightSleeve, O.leftSleeve]) bushy(o, 0.6, 9);
      for (const o of [O.rightPants, O.leftPants]) bushy(o, 0.6, 1); // leaves hanging over the top of the legs
      break;
    }

    case 'blockCamo': {
      const look = c.variant === 'custom' ? 'custom' : (BLOCK_MAP[c.variant] ?? BLOCK_MAP.stone).look;
      const tex = (b: Box, p: Px): RGB => (look === 'custom' ? customTexel(c, b, p, sd) : blockTexel(look, [main, alt, accent, glow], b === B.head, b, p, sd));
      paint(B.head, (p) => (c.flag && p.face === 'front' ? peek(p, false) : null) ?? flat(tex(B.head, p)));
      for (const b of [B.body, ...arms, ...legs]) paint(b, (p) => flat(tex(b, p)));
      break;
    }
  }
}

/** "Match my build": speckled, block-like or planks, by the outfit's pattern. */
const customTexel = (c: CostumeSpec, b: Box, p: Px, sd: number): RGB => {
  const { main, alt, accent, glow } = c;
  const [x, y] = at(b, p);
  const r = hash(x, y, sd);
  if (c.pattern === 1) {
    const band = Math.floor(p.y / 3), off = band % 2 ? 2 : 0;
    if (p.y % 3 === 2 || (p.x + off) % 4 === 3) return glow;
    return hash(Math.floor((p.x + off) / 4), band, x - p.x, sd) < 0.5 ? main : r < 0.5 ? accent : alt;
  }
  if (c.pattern === 2) return p.y % 4 === 3 ? glow : r < 0.18 ? alt : r < 0.26 ? accent : main;
  return r < 0.25 ? alt : r < 0.38 ? accent : r < 0.44 ? glow : main;
};

const BOOK_COLORS = ['#8a2a2a', '#2a4a8a', '#2e6a32', '#6a4a2a', '#6a2a6a', '#a08a3a'].map(hex);

/**
 * One pixel of a block texture. Coordinates are face-local (`p.x`, `p.y` within a face of
 * `p.w` × `p.h`), so every box of the body looks like a little block of its own.
 * Colours: main, darker, lighter, extra.
 */
export function blockTexel(look: BlockLook, [main, alt, accent, glow]: RGB[], head: boolean, b: Box, p: Px, sd: number): RGB {
  const [x, y] = at(b, p);
  const r = hash(x, y, sd);
  const edge = p.x === 0 || p.y === 0 || p.x === p.w - 1 || p.y === p.h - 1;
  const side = p.face !== 'top' && p.face !== 'bottom';
  const speckle = () => (r < 0.25 ? alt : r < 0.38 ? accent : r < 0.44 ? glow : main);
  switch (look) {
    case 'speckle':
      return speckle();
    case 'smooth':
      return r < 0.06 ? alt : r < 0.1 ? accent : main;
    case 'polished':
      return edge ? alt : r < 0.08 ? accent : main;
    case 'grass': {
      if (p.face === 'top') return r < 0.3 ? alt : r < 0.4 ? scale(main, 1.12) : main;
      // the top colour hangs over the top of the head's side faces; the rest is the ground below
      const fringe = head && side ? (p.y === 0 ? 1 : p.y === 1 ? 0.8 : p.y === 2 ? 0.3 : 0) : 0;
      if (hash(x, sd) < fringe) return r < 0.3 ? alt : main;
      return r < 0.3 ? glow : r < 0.42 ? scale(accent, 1.15) : accent;
    }
    case 'cobble': {
      const band = Math.floor(p.y / 3);
      const off = band % 2 ? 2 : 0;
      if (p.y % 3 === 2 || (p.x + off) % 4 === 3) return alt; // mortar
      const stone = hash(Math.floor((p.x + off) / 4), band, x - p.x, sd);
      return stone < 0.35 ? glow : stone < 0.7 ? main : accent;
    }
    case 'bricks': {
      const band = Math.floor(p.y / 3);
      const off = band % 2 ? 2 : 0;
      if (p.y % 3 === 2 || (p.x + off) % 4 === 3) return alt; // mortar
      const brick = hash(Math.floor((p.x + off) / 4), band, x - p.x, sd) < 0.5 ? main : glow;
      return r < 0.15 ? accent : brick;
    }
    case 'bigBricks': {
      const band = Math.floor(p.y / 4);
      const off = band % 2 ? 4 : 0;
      if (p.y % 4 === 3 || (p.x + off) % 8 === 7) return alt;
      if (p.y % 4 === 0) return accent; // light top edge of each brick
      return r < 0.12 ? glow : main;
    }
    case 'tiles': {
      if (p.x % 4 === 3 || p.y % 4 === 3) return alt;
      if (p.x % 4 === 0 && p.y % 4 === 0) return accent;
      return r < 0.15 ? glow : main;
    }
    case 'planks': {
      const band = Math.floor(p.y / 4);
      if (p.y % 4 === 3) return alt; // gap between boards
      if (side && p.x === (band % 2 ? 1 : p.w - 3)) return scale(alt, 1.15); // board ends
      const board = hash(band, x - p.x, sd) < 0.5 ? main : glow;
      return r < 0.15 ? scale(board, 0.9) : r < 0.25 ? accent : board;
    }
    case 'log':
    case 'pillar': {
      if (side) {
        if (look === 'pillar') return p.x === 0 || p.x === p.w - 1 ? alt : r < 0.1 ? accent : main;
        // bark: darker grooves running up and down
        return hash(x, sd + 3) < 0.3 ? (r < 0.5 ? alt : main) : r < 0.12 ? alt : main;
      }
      // the end grain: rings
      const d = Math.max(Math.abs(p.x - (p.w - 1) / 2), Math.abs(p.y - (p.h - 1) / 2));
      const outer = Math.max((p.w - 1) / 2, (p.h - 1) / 2);
      if (d > outer - 0.6) return look === 'pillar' ? alt : main;
      return Math.floor(d) % 2 ? accent : glow;
    }
    case 'layers':
      return hash(y >> 1, sd + 4) < 0.4 ? (r < 0.2 ? accent : alt) : r < 0.1 ? accent : r < 0.15 ? glow : main;
    case 'stripes':
      return p.y % 3 === 1 ? (r < 0.6 ? alt : glow) : r < 0.2 ? accent : main;
    case 'ore': {
      // clumps of ore in the stone
      const cell = hash(x >> 1, y >> 1, sd + 21);
      if (cell < 0.2 && r < 0.75) return r < 0.25 ? scale(glow, 0.72) : glow;
      return r < 0.25 ? alt : r < 0.38 ? accent : main;
    }
    case 'wool':
      return (p.x + p.y) % 4 === 0 && r < 0.6 ? alt : r < 0.18 ? alt : r < 0.3 ? accent : main;
    case 'glass': {
      if (edge) return alt; // frame
      const d = p.x - p.y;
      if ((d === 1 || d === 2) && p.y <= 3) return accent; // glint
      return r < 0.06 ? glow : main;
    }
    case 'leaves':
      return r < 0.3 ? alt : r < 0.45 ? accent : r < 0.52 ? glow : main;
    case 'snow':
      return r < 0.18 ? alt : r < 0.24 ? glow : r < 0.5 ? accent : main;
    case 'cracks': {
      // glowing cracks between dark plates
      const cx = (p.x + Math.floor(hash(p.y >> 2, x - p.x, sd) * 4)) % 5 === 0;
      const cy = (p.y + Math.floor(hash(p.x >> 2, y - p.y, sd + 1) * 4)) % 5 === 0;
      if (cx || cy) return r < 0.35 ? glow : accent;
      return r < 0.3 ? alt : main;
    }
    case 'blobs': {
      const cell = hash(x >> 1, y >> 1, sd + 5);
      if (cell < 0.35) return r < 0.5 ? glow : accent;
      return r < 0.3 ? alt : main;
    }
    case 'metal': {
      if (edge) return p.x === p.w - 1 || p.y === p.h - 1 ? alt : accent;
      const d = p.x - p.y;
      if (d >= 1 && d <= 2 && p.y <= 3) return accent; // shine
      return r < 0.05 ? glow : r < 0.12 ? scale(main, 0.94) : main;
    }
    case 'chiseled': {
      if (edge) return alt;
      if (p.x === 1 || p.y === 1 || p.x === p.w - 2 || p.y === p.h - 2) return accent;
      if (p.x >= 2 && p.y >= 2 && p.x <= p.w - 3 && p.y <= p.h - 3) return (p.x + p.y) % 2 && r < 0.5 ? scale(glow, 0.9) : glow;
      return main;
    }
    case 'ribs':
      if (!side) return p.x === Math.floor(p.w / 2) && p.y === Math.floor(p.h / 2) ? glow : r < 0.15 ? alt : main;
      return p.x % 3 === 0 ? alt : r < 0.12 ? accent : main;
    case 'holes':
      return hash(x, y, sd + 3) < 0.18 ? glow : r < 0.3 ? alt : r < 0.4 ? accent : main;
    case 'souls':
    case 'faintSouls': {
      // little wailing faces in the sand: two eye holes and an open mouth, one per 4 × 4 cell
      const strong = look === 'souls';
      const cx = p.x >> 2, cy = p.y >> 2, u = p.x & 3, v = p.y & 3;
      const has = hash(cx, cy, x - p.x + (y - p.y) * 7, sd + 13) < (strong ? 0.6 : 0.3);
      const hole = has && ((v === 0 && (u === 0 || u === 2)) || (u === 1 && (v === 2 || v === 3)));
      if (hole) return scale(glow, strong ? 0.55 : 0.8);
      // each face is a paler patch, so the dark holes stand out
      if (has && u <= 2) return strong ? (r < 0.2 ? scale(accent, 0.92) : accent) : r < 0.3 ? main : mix(main, accent, 0.6);
      return r < 0.16 ? alt : r < 0.24 ? accent : main;
    }
    case 'books': {
      if (!side || p.y % 8 === 0 || p.y % 8 === 7) return r < 0.2 ? alt : main; // shelves
      if (p.x === 0 || p.x === p.w - 1) return alt;
      const book = BOOK_COLORS[Math.floor(hash(x, y >> 3, sd + 6) * BOOK_COLORS.length)];
      return p.y % 8 === 1 ? scale(book, 1.2) : hash(x, y >> 3, sd + 7) < 0.15 ? glow : book;
    }
    case 'band': {
      if (!side) return edge ? alt : r < 0.1 ? accent : main;
      const t = (p.y + 0.5) / p.h;
      if (t > 0.36 && t < 0.64) return accent;
      if (Math.abs(t - 0.36) < 0.5 / p.h + 0.04 || Math.abs(t - 0.64) < 0.5 / p.h + 0.04) return glow;
      return p.x % 3 === 2 ? alt : main;
    }
    case 'glazed': {
      // a pattern of quarter rings in each 8 × 8 tile, turned a different way per face
      const turn = ({ front: 0, back: 2, left: 1, right: 3, top: 0, bottom: 2 } as const)[p.face];
      let u = p.x % 8, v = p.y % 8;
      for (let k = 0; k < turn; k++) [u, v] = [7 - v, u];
      const d = Math.hypot(u, v);
      if (u === 7 || v === 7) return alt;
      if (Math.hypot(7 - u, 7 - v) < 2.5) return glow;
      return Math.floor(d / 2) % 2 ? accent : main;
    }
    case 'spots':
      return hash(x >> 1, y >> 1, sd + 9) < 0.22 ? (r < 0.15 ? scale(glow, 0.9) : glow) : r < 0.2 ? alt : main;
    case 'jelly':
      if (edge) return main;
      return p.x === 1 || p.y === 1 || p.x === p.w - 2 || p.y === p.h - 2 ? alt : r < 0.1 ? glow : accent;
    case 'gravel': {
      const cell = hash(x >> 1, y >> 1, sd + 2);
      if (r < 0.15) return alt;
      return cell < 0.33 ? alt : cell < 0.6 ? main : cell < 0.82 ? accent : glow;
    }
    case 'crystal': {
      const f = ((x + y) >> 1) % 3;
      if (r < 0.08) return glow;
      return f === 0 ? main : f === 1 ? accent : alt;
    }
  }
}
