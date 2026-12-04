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
  blockCamo: { grass: 14, dirt: 7, stone: 12, cobblestone: 9, sand: 9, snow: 9, planks: 9, leaves: 9, deepslate: 5, netherrack: 5, ore: 10, bricks: 7, wool: 9, glass: 5 },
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

/** Block disguises: main, dark, light, extra (dirt for grass, mortar for cobblestone, ...). */
const BLOCKS: Record<string, Four> = {
  grass: ['#5d9b3a', '#477a2a', '#7a5a3e', '#5e4430'],
  dirt: ['#866043', '#6b4a30', '#9c7656', '#563c26'],
  stone: ['#7f7f7f', '#696969', '#939393', '#5c5c5c'],
  cobblestone: ['#7c7c7c', '#4a4a4a', '#929292', '#636363'],
  sand: ['#dbcf9e', '#c6b884', '#e8deb6', '#b8a774'],
  snow: ['#f0f4f6', '#d6e0e8', '#ffffff', '#c4d0dc'],
  planks: ['#a2824e', '#6a5030', '#b8955c', '#8c6c40'],
  leaves: ['#3f7a26', '#2b5a1a', '#58962f', '#1a3410'],
  deepslate: ['#4d4d55', '#38383e', '#606068', '#2a2a2f'],
  netherrack: ['#7a2e2e', '#5a1e1e', '#944242', '#481414'],
  // the fourth colour of ore is the ore itself (picked from ORES)
  ore: ['#7f7f7f', '#696969', '#939393', '#5decf5'],
  bricks: ['#966454', '#a0988c', '#7c4c3e', '#a8705c'],
  wool: ['#e9ecec', '#c8cccc', '#ffffff', '#b8bcbc'],
  glass: ['#c6e2ec', '#eef8fb', '#ffffff', '#a8c8d4'],
};
const ORES = H('#2a2a2a', '#d8af93', '#fcee4b', '#5decf5', '#d01010', '#17dd62', '#2a4fb8', '#c8784a');
const WOOL = H('#e9ecec', '#f07613', '#bd44b3', '#3aafd9', '#f8c627', '#70b919', '#ed8dac', '#3e4447', '#8e8e86', '#158991', '#792aac', '#35399d', '#724728', '#546d1b', '#a12722', '#141519');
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
      if (c.variant === 'ore') {
        // stone with a different ore each time
        [c.main, c.alt, c.accent] = BLOCKS.ore.slice(0, 3).map(hex);
        c.glow = pick(rng, ORES.filter((o) => colorDistance(o, c.glow) > 12));
        break;
      }
      if (c.variant === 'wool') {
        setColors(c, shadesOf(pick(rng, WOOL.filter((w) => colorDistance(w, c.main) > 12))));
        break;
      }
      if (c.variant === 'custom') {
        // "match my build": a different tint of the chosen colour
        setColors(c, shadesOf(pick(rng, TINTS.slice(1))(c.main)));
        break;
      }
      const base = (BLOCKS[c.variant] ?? BLOCKS.stone).map(hex);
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
      const v = c.variant;
      /** A block texture, in face-local coordinates so every box looks like a little block. */
      const tex = (b: Box, p: Px): RGB => {
        const [x, y] = at(b, p);
        const r = hash(x, y, sd);
        switch (v) {
          case 'grass': {
            if (p.face === 'top') return r < 0.3 ? alt : r < 0.4 ? scale(main, 1.12) : main;
            // grass hangs over the top of the side faces of the head; the rest is dirt
            const fringe = b === B.head ? (p.y === 0 ? 1 : p.y === 1 ? 0.8 : p.y === 2 ? 0.3 : 0) : 0;
            if (hash(x, sd) < fringe) return r < 0.3 ? alt : main;
            return r < 0.3 ? glow : r < 0.42 ? scale(accent, 1.15) : accent;
          }
          case 'cobblestone': {
            const band = Math.floor(p.y / 3);
            const off = band % 2 ? 2 : 0;
            if (p.y % 3 === 2 || (p.x + off) % 4 === 3) return alt; // mortar
            const stone = hash(Math.floor((p.x + off) / 4), band, x - p.x, sd);
            return stone < 0.35 ? glow : stone < 0.7 ? main : accent;
          }
          case 'planks': {
            const band = Math.floor(p.y / 4);
            if (p.y % 4 === 3) return alt; // gap between boards
            if (p.face !== 'top' && p.face !== 'bottom' && p.x === (band % 2 ? 1 : p.w - 3)) return scale(alt, 1.15); // board ends
            const board = hash(band, x - p.x, sd) < 0.5 ? main : glow;
            return r < 0.15 ? scale(board, 0.9) : r < 0.25 ? accent : board;
          }
          case 'ore': {
            // clumps of ore in stone
            const cell = hash(x >> 1, y >> 1, sd + 21);
            if (cell < 0.2 && r < 0.75) return r < 0.25 ? scale(glow, 0.72) : glow;
            return r < 0.25 ? alt : r < 0.38 ? accent : main;
          }
          case 'bricks': {
            const band = Math.floor(p.y / 3);
            const off = band % 2 ? 2 : 0;
            if (p.y % 3 === 2 || (p.x + off) % 4 === 3) return alt; // mortar
            const brick = hash(Math.floor((p.x + off) / 4), band, x - p.x, sd) < 0.5 ? main : glow;
            return r < 0.15 ? accent : brick;
          }
          case 'wool':
            return (p.x + p.y) % 4 === 0 && r < 0.6 ? alt : r < 0.18 ? alt : r < 0.3 ? accent : main;
          case 'glass': {
            if (p.x === 0 || p.y === 0 || p.x === p.w - 1 || p.y === p.h - 1) return alt; // frame
            const d = p.x - p.y;
            if ((d === 1 || d === 2) && p.y <= 3) return accent; // glint
            return r < 0.06 ? glow : main;
          }
          case 'custom':
            // "match my build": speckled, block-like or planks, by the outfit's pattern
            if (c.pattern === 1) {
              const band = Math.floor(p.y / 3), off = band % 2 ? 2 : 0;
              if (p.y % 3 === 2 || (p.x + off) % 4 === 3) return glow;
              return hash(Math.floor((p.x + off) / 4), band, x - p.x, sd) < 0.5 ? main : r < 0.5 ? accent : alt;
            }
            if (c.pattern === 2) return p.y % 4 === 3 ? glow : r < 0.18 ? alt : r < 0.26 ? accent : main;
            return r < 0.25 ? alt : r < 0.38 ? accent : r < 0.44 ? glow : main;
          case 'deepslate':
            return p.y % 3 === 1 ? (r < 0.6 ? alt : glow) : r < 0.2 ? accent : main;
          case 'snow':
            return r < 0.18 ? alt : r < 0.24 ? glow : r < 0.5 ? accent : main;
          case 'leaves':
            return r < 0.3 ? alt : r < 0.45 ? accent : r < 0.52 ? glow : main;
          default: // stone, dirt, sand, netherrack: speckled
            return r < 0.25 ? alt : r < 0.38 ? accent : r < 0.44 ? glow : main;
        }
      };
      paint(B.head, (p) => (c.flag && p.face === 'front' ? peek(p, false) : null) ?? flat(tex(B.head, p)));
      for (const b of [B.body, ...arms, ...legs]) paint(b, (p) => flat(tex(b, p)));
      break;
    }
  }
}
