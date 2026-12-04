/**
 * Add-ons: accessories painted on top of any skin (generated, drawn or uploaded). They go on the
 * outer layer where they can, so the skin underneath is kept, and they assume the usual layout
 * (eyes on the 4th/5th row of the face, mouth around the 7th).
 */
import {
  OVERLAY_BOXES as O, NEAR_BLACK, WHITE, createPainter, hash, hex, makeRng, mix, pick, scale,
  type Box, type Paint, type Px, type RGB,
} from './skinCore.ts';
import { BRIGHT, H, cloth, flat, isSide, metal, mx } from './skinPaintKit.ts';

export type AddonId =
  | 'crown' | 'cap' | 'topHat' | 'beanie' | 'witchHat' | 'santaHat' | 'headband' | 'headphones' | 'bandana' | 'flowers'
  | 'sunglasses' | 'glasses' | 'mask' | 'eyePatch' | 'mustache' | 'clownNose' | 'googly'
  | 'cape' | 'scarf' | 'bowTie' | 'tie' | 'medal' | 'backpack';

export const ADDON_GROUPS: { label: string; items: { id: AddonId; label: string }[] }[] = [
  { label: 'Hats', items: [
    { id: 'crown', label: 'Crown' }, { id: 'cap', label: 'Cap' }, { id: 'topHat', label: 'Top hat' }, { id: 'beanie', label: 'Beanie' },
    { id: 'witchHat', label: 'Witch hat' }, { id: 'santaHat', label: 'Santa hat' }, { id: 'headband', label: 'Headband' },
    { id: 'headphones', label: 'Headphones' }, { id: 'bandana', label: 'Bandana' }, { id: 'flowers', label: 'Flower crown' },
  ] },
  { label: 'Face', items: [
    { id: 'sunglasses', label: 'Sunglasses' }, { id: 'glasses', label: 'Glasses' }, { id: 'mask', label: 'Hero mask' },
    { id: 'eyePatch', label: 'Eye patch' }, { id: 'mustache', label: 'Moustache' }, { id: 'clownNose', label: 'Clown nose' },
    { id: 'googly', label: 'Googly eyes' },
  ] },
  { label: 'Body', items: [
    { id: 'cape', label: 'Cape' }, { id: 'scarf', label: 'Scarf' }, { id: 'bowTie', label: 'Bow tie' }, { id: 'tie', label: 'Tie' },
    { id: 'medal', label: 'Medal' }, { id: 'backpack', label: 'Backpack' },
  ] },
];

/** Colors each add-on picks from when no color is given. */
const PALETTES: Partial<Record<AddonId, RGB[]>> = {
  crown: H('#e0b830', '#d8a820', '#c9ccd1'),
  topHat: H('#c8202a', '#2050c0', '#e0b830', '#1f8a3a', '#6a2aa8'),
  witchHat: H('#2a1f3a', '#1d1d22', '#3a1a4a', '#1f2e22'),
  santaHat: H('#c41e24', '#b01820', '#1f6b3a'),
  headphones: H('#1d1d22', '#e04040', '#3070e0', '#f4f2ec', '#e070a0', '#40c070'),
  sunglasses: H('#1d1d22', '#c8202a', '#e0b830', '#f4f2ec', '#2050c0'),
  glasses: H('#1d1d22', '#5a3a22', '#2050c0', '#c8202a', '#9a9aa0'),
  eyePatch: H('#1d1d22', '#2a2a30'),
  mustache: H('#3a2416', '#5a3a22', '#1d1d22', '#8a5a2a', '#c8c8c0', '#d8b860'),
  clownNose: H('#e02020'),
  googly: [WHITE],
  medal: H('#c8202a', '#2050c0', '#1f8a3a', '#6a2aa8'),
  backpack: H('#c8202a', '#2050c0', '#1f8a3a', '#e07020', '#6a2aa8', '#3a3d44', '#d0b020', '#1aa0a0'),
};

export const addonColor = (id: AddonId, seed: number): RGB => {
  const rng = makeRng(seed);
  return pick(rng, PALETTES[id] ?? BRIGHT);
};

/** Paint add-on `id` in `color` onto a copy of `px` (64x64 RGBA). */
export function applyAddon(px: Uint8ClampedArray, id: AddonId, color: RGB, seed: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(px);
  const draw = createPainter(out, makeRng(seed));
  const paint = (b: Box, f: (p: Px) => Paint | null) => draw(b, f, false);
  const dark = scale(color, 0.7);
  const gold = hex('#e0b830');
  const side = (p: Px) => p.face === 'right' || p.face === 'left';

  switch (id) {
    // ----- Hats (the hat layer) -----
    case 'crown':
      paint(O.hat, (p) => {
        if (!isSide(p) || p.y > 1) return null;
        if (p.y === 1) return p.face === 'front' && (p.x === 3 || p.x === 4) ? flat(hex('#c8202a')) : metal(color);
        return p.x % 2 === 0 ? metal(color) : null; // points
      });
      break;
    case 'cap':
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(p.y >= 6 ? dark : color); // brim seen from above
        if (p.face === 'front' && p.y === 2) return cloth(dark); // brim
        if (p.face === 'back' && (p.x === 3 || p.x === 4) && p.y === 1) return null; // strap gap
        return p.y <= 1 ? cloth(p.face === 'front' && p.y === 0 && (p.x === 3 || p.x === 4) ? mix(color, WHITE, 0.5) : color) : null;
      });
      break;
    case 'topHat':
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(NEAR_BLACK);
        if (p.y <= 1) return cloth(NEAR_BLACK);
        if (p.y === 2) return cloth(color); // band
        if (p.y === 3) return cloth(scale(NEAR_BLACK, 1.4)); // brim
        return null;
      });
      break;
    case 'beanie':
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth((p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4) ? WHITE : color); // bobble
        if (p.y <= 1) return cloth(p.x % 2 ? color : scale(color, 0.9)); // knit ribs
        if (p.y === 2) return cloth(dark); // turned-up brim
        return null;
      });
      break;
    case 'witchHat':
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(mx(p.x) >= 2 && mx(p.y) >= 2 ? scale(color, 1.2) : color);
        if (p.y <= 1) return cloth(color);
        if (p.y === 2) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(gold) : cloth(hex('#7a2ab0')); // band and buckle
        if (p.y === 3) return cloth(scale(color, 1.25)); // brim
        return null;
      });
      break;
    case 'santaHat':
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        // pompom on the top of the hat, over the back edge so it shows from above and behind
        if ((p.x === 3 || p.x === 4) && ((p.face === 'top' && p.y <= 1) || (p.face === 'back' && p.y === 0))) return cloth(WHITE);
        if (p.face === 'top') return cloth(p.y <= 2 ? scale(color, 0.9) : color);
        if (p.y <= 1) return cloth(color);
        if (p.y === 2) return cloth(hex('#f4f2ec')); // fur trim
        return null;
      });
      break;
    case 'headband':
      paint(O.hat, (p) => (isSide(p) && p.y === 1 ? cloth(p.face === 'front' && p.x % 3 === 1 ? mix(color, WHITE, 0.4) : color) : null));
      break;
    case 'headphones':
      paint(O.hat, (p) => {
        if (p.face === 'top') return p.y === 3 || p.y === 4 ? cloth(dark) : null; // band over the top
        if (side(p)) {
          if (p.fd >= 3 && p.fd <= 4 && p.y <= 1) return cloth(dark); // band down the sides
          if (p.fd >= 2 && p.fd <= 5 && p.y >= 2 && p.y <= 5) {
            const rim = p.fd === 2 || p.fd === 5 || p.y === 2 || p.y === 5;
            return cloth(rim ? color : scale(color, 0.55)); // ear cups
          }
        }
        return null;
      });
      break;
    case 'bandana':
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        const dot = (p.x + p.y * 2) % 4 === 0 ? flat(WHITE) : cloth(color);
        if (p.face === 'top') return dot;
        if (p.face === 'back' && p.y >= 2 && p.y <= 4 && (p.x === 3 || p.x === 4)) return cloth(dark); // knot tails
        return p.y <= 1 ? dot : null;
      });
      break;
    case 'flowers': {
      const petals = H('#f070a0', '#f0d040', '#f4f2ec', '#c070f0', '#f08040');
      paint(O.hat, (p) => {
        if (!isSide(p) || p.y !== 1) return null;
        const k = p.face === 'front' ? p.x : p.x + 3;
        return k % 2 ? cloth(hex('#3a9a4a')) : flat(petals[(k + seed) % petals.length]); // flowers and leaves
      });
      break;
    }

    // ----- Face -----
    case 'sunglasses':
      paint(O.hat, (p) => {
        if (p.face === 'front' && p.y === 4 && p.x !== 3 && p.x !== 4) return flat(p.x === 1 || p.x === 5 ? hex('#4a4a58') : NEAR_BLACK); // lenses
        if (p.face === 'front' && p.y === 3) return flat(color); // frame
        if (side(p) && p.y === 3 && p.fd <= 4) return flat(color); // arms
        return null;
      });
      break;
    case 'glasses':
      paint(O.hat, (p) => {
        if (p.face === 'front') {
          // frames around the eyes, leaving them visible
          if (p.y === 3 && p.x !== 3 && p.x !== 4) return flat(color);
          if (p.y === 4 && (p.x === 0 || p.x === 3 || p.x === 4 || p.x === 7)) return flat(color);
          if (p.y === 5 && (mx(p.x) === 1 || mx(p.x) === 2)) return flat(color);
          return null;
        }
        return side(p) && p.y === 4 && p.fd <= 4 ? flat(color) : null;
      });
      break;
    case 'mask':
      paint(O.hat, (p) => {
        if (p.face === 'top' || p.face === 'bottom') return null;
        if (p.face === 'front') return p.y === 3 || (p.y === 4 && !(mx(p.x) === 1 || mx(p.x) === 2)) ? cloth(color) : null;
        if (p.face === 'back' && p.y === 5 && (p.x === 3 || p.x === 4)) return cloth(dark); // knot
        return p.y === 3 || p.y === 4 ? cloth(color) : null;
      });
      break;
    case 'eyePatch':
      paint(O.hat, (p) => {
        if (p.face === 'top' || p.face === 'bottom') return null;
        if (p.face === 'front' && p.y >= 3 && p.y <= 5 && p.x >= 5 && p.x <= 6) return cloth(color);
        if (p.face === 'front') return p.y === 2 && p.x < 5 ? cloth(color) : null; // strap
        return p.y === 2 ? cloth(color) : null;
      });
      break;
    case 'mustache':
      paint(O.hat, (p) => (p.face === 'front' && ((p.y === 6 && mx(p.x) >= 1) || (p.y === 7 && mx(p.x) === 1)) ? { c: color, m: 'hair' } : null));
      break;
    case 'clownNose':
      paint(O.hat, (p) => (p.face === 'front' && (p.y === 5 || p.y === 6) && (p.x === 3 || p.x === 4)
        ? flat(p.y === 5 && p.x === 3 ? mix(color, WHITE, 0.45) : color) : null));
      break;
    case 'googly':
      paint(O.hat, (p) => {
        if (p.face !== 'front' || p.y < 3 || p.y > 4 || p.x === 0 || p.x === 7 || p.x === 3 || p.x === 4) return null;
        const left = p.x <= 2;
        const pupil = Math.floor(hash(left ? 1 : 2, seed) * 4);
        const cell = (p.y - 3) * 2 + (left ? p.x - 1 : p.x - 5);
        return flat(cell === pupil ? NEAR_BLACK : WHITE);
      });
      break;

    // ----- Body (the jacket and trouser layers) -----
    case 'cape':
      paint(O.jacket, (p) => {
        if (p.face === 'back') return cloth(p.x === 0 || p.x === 7 ? dark : color);
        if (p.face === 'top') return p.y <= 1 ? cloth(color) : null;
        if (p.face === 'front' && p.y === 0 && (p.x === 1 || p.x === 6)) return metal(gold); // clasps
        return null;
      });
      for (const o of [O.rightPants, O.leftPants]) {
        paint(o, (p) => (p.face === 'back' && p.y <= 9 ? cloth(p.y === 9 ? dark : color) : null));
      }
      break;
    case 'scarf':
      paint(O.jacket, (p) => {
        const stripe = (y: number) => cloth(y % 2 ? dark : color);
        if (p.face === 'top') return stripe(p.y);
        if (p.face === 'bottom') return null;
        if (p.y <= 1) return stripe(p.y);
        if (p.face === 'front' && p.x >= 5 && p.x <= 6 && p.y <= 6) return p.y === 6 ? (p.x === 5 ? stripe(p.y) : null) : stripe(p.y); // hanging end with fringe
        return null;
      });
      break;
    case 'bowTie':
      paint(O.jacket, (p) => {
        if (p.face !== 'front') return null;
        if (p.y === 1 && p.x >= 2 && p.x <= 5) return cloth(p.x === 3 || p.x === 4 ? dark : color);
        if (p.y === 2 && (p.x === 2 || p.x === 5)) return cloth(color);
        if (p.y === 0 && (p.x === 2 || p.x === 5)) return cloth(color);
        return null;
      });
      break;
    case 'tie':
      paint(O.jacket, (p) => {
        if (p.face !== 'front') return null;
        if (p.y === 0 && (p.x === 3 || p.x === 4)) return cloth(dark); // knot
        if (p.y >= 1 && p.y <= 7 && (p.x === 3 || p.x === 4)) return cloth(p.y % 3 === 0 ? mix(color, WHITE, 0.3) : color);
        if (p.y === 8 && p.x === 3) return cloth(color); // point
        return null;
      });
      break;
    case 'medal':
      paint(O.jacket, (p) => {
        if (p.face !== 'front') return null;
        if (p.y <= 2 && (p.x === 3 || p.x === 4)) return cloth(p.x === 3 ? color : mix(color, WHITE, 0.4)); // ribbon
        if (p.y >= 3 && p.y <= 4 && (p.x === 3 || p.x === 4)) return metal(p.y === 3 && p.x === 3 ? mix(gold, WHITE, 0.4) : gold);
        return null;
      });
      break;
    case 'backpack':
      paint(O.jacket, (p) => {
        if (p.face === 'back') {
          if (p.x < 1 || p.x > 6 || p.y < 1 || p.y > 8) return null;
          if (p.y === 4 && p.x >= 2 && p.x <= 5) return flat(p.x === 5 ? gold : mix(color, WHITE, 0.35)); // zip and puller
          if (p.y >= 5 && p.y <= 7 && p.x >= 2 && p.x <= 5) return cloth(dark); // pocket
          return cloth(color);
        }
        if (p.face === 'front' && (p.x === 1 || p.x === 6) && p.y <= 5) return cloth(dark); // straps
        if (p.face === 'top' && (p.x === 1 || p.x === 6)) return cloth(dark);
        return null;
      });
      break;
  }
  return out;
}
