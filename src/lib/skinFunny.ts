/**
 * Funny skins that use the skin layout in unexpected ways: a cardboard box for a head, a face drawn
 * on a belly, a person dressed backwards, kids stacked in a trench coat, googly eyes stuck on every
 * part, sock puppets, emoji heads and the purple-and-black "missing texture" look.
 * Painted over a normal human skin like the other costumes (see skinPop.ts for the dispatch).
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  hash, hex, mix, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BRIGHT, H, at, cloth, distinct, flat, isSide, metal, mx, paintKit, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';

export type FunnyKind = 'boxHead' | 'shirtHead' | 'backwards' | 'trenchcoat' | 'googly' | 'sockPuppet' | 'emoji' | 'missingTexture';

export const FUNNY_KINDS: FunnyKind[] = ['boxHead', 'shirtHead', 'backwards', 'trenchcoat', 'googly', 'sockPuppet', 'emoji', 'missingTexture'];
export const isFunnyKind = (k: string): k is FunnyKind => (FUNNY_KINDS as string[]).includes(k);

export const FUNNY_LABELS: Record<FunnyKind, string> = {
  boxHead: 'Box head', shirtHead: 'Head in shirt', backwards: 'Backwards day', trenchcoat: 'Kids in a trench coat',
  googly: 'Googly eyes', sockPuppet: 'Sock puppet', emoji: 'Emoji head', missingTexture: 'Missing texture',
};

export const FUNNY_VARIANTS: Record<FunnyKind, Record<string, number>> = {
  boxHead: { box: 60, robot: 40 }, shirtHead: { shirtHead: 1 }, backwards: { backwards: 1 }, trenchcoat: { trenchcoat: 1 },
  googly: { few: 50, lots: 50 }, sockPuppet: { one: 55, two: 45 },
  emoji: { laugh: 20, cool: 20, wow: 20, silly: 20, love: 20 }, missingTexture: { missing: 1 },
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

const MARKERS = H('#1d1d22', '#1d1d22', '#2050c0', '#c8202a', '#1f7a3a');
const CLOTHES = H('#c8202a', '#2050c0', '#1f8a3a', '#6a2aa8', '#e07020', '#1aa0a0', '#d0b020', '#3a3d44', '#e8e4dc', '#e070a0', '#5a8ad0');
const PANTS = H('#2b3a55', '#3d3d44', '#5a4a3a', '#2a2a30', '#6a7a8a', '#3a5a3a');

export function genFunnyColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  const bright = () => (wild ? randomHue(rng, 75, 50) : pick(rng, BRIGHT));
  switch (c.kind as FunnyKind) {
    case 'boxHead':
      c.main = pick(rng, H('#c8a06a', '#b8905a', '#d0aa74'));
      c.alt = pick(rng, H('#e0d4a8', '#d8c890', '#c8c8c0'));
      c.accent = wild ? randomHue(rng, 70, 40) : pick(rng, MARKERS);
      c.glow = wild ? randomHue(rng, 90, 60) : pick(rng, H('#40e0f0', '#f04040', '#40f080', '#f0d040'));
      break;
    case 'shirtHead':
      c.main = wild ? randomHue(rng, 70, 40) : pick(rng, MARKERS);
      c.alt = pick(rng, H('#c84050', '#d05a6a'));
      c.accent = WHITE;
      c.glow = NEAR_BLACK;
      break;
    case 'backwards':
      c.main = bright();
      c.alt = WHITE;
      c.accent = NEAR_BLACK;
      c.glow = NEAR_BLACK;
      break;
    case 'trenchcoat':
      c.main = wild ? randomHue(rng, 40, 45) : pick(rng, H('#b89a68', '#a08058', '#6a5a4a', '#3a3a40', '#8a6a4a'));
      c.alt = distinct(rng, H('#3a2a1e', '#2a2a30', '#5a4a3a', '#1d1d22', '#7a6a5a'), [c.main], 50);
      c.accent = pick(rng, H('#1d1d22', '#3a2416', '#5a3a22'));
      c.glow = bright();
      break;
    case 'googly':
      c.main = WHITE;
      c.alt = NEAR_BLACK;
      c.accent = WHITE;
      c.glow = NEAR_BLACK;
      break;
    case 'sockPuppet':
      c.main = wild ? randomHue(rng, 70, 55) : pick(rng, H('#e04040', '#3070e0', '#40b060', '#e0a020', '#a050d0', '#e8e4dc', '#e070a0'));
      c.alt = distinct(rng, [...BRIGHT, hex('#f4f2ec')], [c.main], 110);
      c.accent = hex('#c8202a');
      c.glow = distinct(rng, H('#f0d020', '#f07020', '#40c0e0', '#e04090', '#40c040'), [c.main, c.alt], 80);
      break;
    case 'emoji':
      c.main = wild ? randomHue(rng, 80, 60) : pick(rng, H('#f8c830', '#f4c020', '#fcd040'));
      c.alt = hex('#5a2a1a');
      c.accent = pick(rng, H('#40a0f0', '#e02040'));
      c.glow = hex('#e8506a');
      break;
    case 'missingTexture':
      [c.main, c.alt] = wild
        ? [randomHue(rng, 90, 55), NEAR_BLACK]
        : rng() < 0.5 ? [hex('#f800f8'), hex('#000000')]
          : pick(rng, [[hex('#00f8f8'), hex('#000000')], [hex('#f8f800'), hex('#000000')], [hex('#f8f8f8'), hex('#f800f8')], [hex('#40f040'), hex('#101010')], [hex('#f88000'), hex('#000000')]]);
      c.accent = c.main;
      c.glow = c.alt;
      break;
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

/** Kinds whose head is something else entirely (box, shirt, emoji...), so hair is never seen. */
const HEADLESS: FunnyKind[] = ['boxHead', 'shirtHead', 'emoji', 'missingTexture'];
/** Kinds where the person's own clothes show, so an outfit re-roll changes them. */
const OWN_CLOTHES: FunnyKind[] = ['boxHead', 'shirtHead', 'backwards', 'googly', 'sockPuppet', 'emoji'];

export function adaptFunnyHuman(rng: Rng, _wild: boolean, kind: FunnyKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.hair && HEADLESS.includes(kind)) h.hair.style = 'bald';
  if (parts.face) {
    h.face.accessory = 'none';
    if (kind !== 'googly' && kind !== 'sockPuppet') h.face.facialHair = 'none';
  }
  if (parts.outfit && OWN_CLOTHES.includes(kind)) {
    // fresh clothes, and never a hoodie or skirt (their extras are skipped under costumes)
    h.outfit.top = pick(rng, ['tshirt', 'longsleeve', 'stripes', 'jacket']);
    h.outfit.topColor = pick(rng, CLOTHES);
    h.outfit.accent = distinct(rng, CLOTHES, [h.outfit.topColor], 120);
    h.outfit.bottom = 'pants';
    h.outfit.bottomColor = pick(rng, PANTS);
  }
}

/** Re-roll buttons that visibly change something for this costume. */
export function funnyRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  switch (c.kind as FunnyKind) {
    case 'missingTexture': return ['outfit', 'colors'];
    case 'emoji': return ['skin', 'outfit', 'colors'];
    case 'boxHead': case 'shirtHead': return ['skin', 'outfit', 'colors'];
    case 'trenchcoat': return ['skin', 'face', 'outfit', 'colors'];
    default: return ['skin', 'hair', 'face', 'outfit', 'colors'];
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

/** 8x8 emoji faces: k dark, w white, b accent (tears/hearts), p tongue, s shades. */
const EMOJI: Record<string, string[]> = {
  laugh: ['........', '.k....k.', 'k.k..k.k', 'b......b', 'bkkkkkkb', '.kwwwwk.', '..kppk..', '........'],
  cool: ['........', '........', 'ssssssss', 'sws..sws', '.s....s.', '......k.', '..kkkk..', '........'],
  wow: ['........', '.kk..kk.', '........', '..k..k..', '..k..k..', '........', '...kk...', '...kk...'],
  silly: ['........', '........', '.....k..', '.kk..k..', '........', '.kkkkkk.', '....pp..', '....pp..'],
  love: ['........', '........', 'b.b..b.b', 'bbb..bbb', '.b....b.', '........', '.k....k.', '..kkkk..'],
};

/** Rows of hair seen from behind, by hair style (for the backwards head). */
const BACK_HAIR: Record<string, number> = { long: 8, bob: 6, ponytail: 8, braid: 8, pigtails: 8, bun: 6, curly: 7, dreads: 8, sideBraid: 8, short: 4, sidePart: 4, spiky: 4, buzz: 2, mohawk: 0, bald: 0 };

export function paintFunnyCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const skin: Paint = { c: h.skin, m: 'skin' };
  const hairP = (col: RGB = h.hair.color): Paint => ({ c: col, m: 'hair' });
  const { mot } = paintKit(paint, sd);
  const top = h.outfit.topColor;

  switch (c.kind as FunnyKind) {
    case 'boxHead': {
      const robot = c.variant === 'robot';
      const card = (b: Box, p: Px): Paint => {
        // darker creases along the box's edges
        const edge = (p.face === 'top' || p.face === 'bottom') ? p.x === 0 || p.x === 7 || p.y === 0 || p.y === 7 : p.x === 0 || p.x === p.w - 1;
        return edge ? cloth(scale(main, 0.84)) : mot(b, p, main, 0.07);
      };
      paint(B.head, (p) => {
        if (p.face === 'top') return p.x === 3 || p.x === 4 ? cloth(alt) : card(B.head, p); // tape
        if (p.face === 'bottom') return cloth(scale(main, 0.7));
        const m = mx(p.x);
        if (p.face === 'front') {
          if (robot) {
            if (p.y >= 2 && p.y <= 3 && (m === 1 || m === 2)) return flat(p.y === 2 && m === 2 ? mix(glow, WHITE, 0.5) : glow); // square eyes
            if (p.y >= 5 && p.y <= 6 && m >= 1) return flat((p.x + p.y) % 2 ? accent : scale(main, 0.6)); // grille
            if (p.y === 0 && (p.x === 3 || p.x === 4)) return flat(glow); // light
          } else {
            if (p.y === 3 && m === 2) return flat(accent); // dot eyes
            if (p.y === 2 && m === 2 && hash(sd, 7) < 0.5) return flat(accent); // tall eyes on some boxes
            if ((p.y === 5 && m === 1) || (p.y === 6 && m >= 2)) return flat(accent); // big doodled smile
          }
          return card(B.head, p);
        }
        if (p.face === 'back' && p.y >= 3 && p.y <= 4 && p.x >= 1 && p.x <= 6) {
          // a "FRAGILE" sticker: red label with white squiggles
          return flat(p.y === 3 && p.x % 2 ? hex('#f4f2ec') : hex('#c8202a'));
        }
        // a "this side up" arrow
        if (p.face === 'left' && (p.x === 3 || p.x === 4) && p.y >= 1 && p.y <= 6) return flat(accent);
        if (p.face === 'left' && p.y === 2 && (p.x === 2 || p.x === 5)) return flat(accent);
        if (p.face === 'left' && p.y === 3 && (p.x === 1 || p.x === 6)) return flat(accent);
        return card(B.head, p);
      });
      // flaps of the open box poking out around the top
      paint(O.hat, (p) => (isSide(p) && p.y === 0 && p.x % 7 !== 0 ? cloth(scale(main, 0.92)) : null), false);
      if (robot) {
        const box = (b: Box, p: Px): Paint => {
          if (p.face === 'front') {
            if (p.y >= 2 && p.y <= 3 && p.x >= 1 && p.x <= 2) return flat(p.y === 2 && p.x === 1 ? scale(accent, 0.8) : accent); // dial
            if (p.y === 2 && (p.x === 5 || p.x === 6)) return flat(p.x === 5 ? glow : hex('#f04040')); // lights
            if (p.y >= 6 && p.y <= 8 && p.x >= 2 && p.x <= 5) return flat((p.x + p.y) % 2 ? accent : main); // keypad
          }
          return card(b, p);
        };
        paint(B.body, (p) => box(B.body, p));
        // the box sticks out past the body (the overlay is a little bigger than the body)
        paint(O.jacket, (p) => (p.face === 'bottom' || p.y > 9 ? null : box(O.jacket, p)), false);
        const foil = (b: Box, p: Px): Paint => {
          const [x, y] = at(b, p);
          return metal(scale(hex('#c9ccd1'), y % 2 ? 0.86 : 1.0 + hash(x, y, sd) * 0.06)); // ribbed duct
        };
        for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? skin : foil(a, p)));
      }
      break;
    }

    case 'shirtHead': {
      // the shirt pulled up over the head, and a face drawn on the belly
      paint(B.head, (p) => {
        if (p.face === 'top') {
          const r = Math.max(Math.abs(p.x - 3.5), Math.abs(p.y - 3.5));
          return r < 2 ? hairP() : r < 3 ? cloth(scale(top, 0.7)) : cloth(scale(top, 0.9)); // collar stretched around the top of the head
        }
        if (p.face === 'front' && p.y === 4 && (p.x === 3 || p.x === 4)) return cloth(scale(top, 0.85)); // nose poking at the fabric
        if (isSide(p) && (p.y === 2 || p.y === 6) && (p.x + p.y) % 3 === 0) return cloth(scale(top, 0.86)); // wrinkles
        return mot(B.head, p, top, 0.05);
      });
      paint(B.body, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return null; // keep the pants
        if (p.face === 'front') {
          const m = mx(p.x);
          if (p.y === 1 && m >= 1 && m <= 2) return flat(main); // eyebrows
          if (p.y === 3 && m === 2) return flat(main); // pupils
          if (p.y === 3 && m === 1) return flat(accent); // eye whites
          if (p.y === 4 && (m === 1 || m === 2)) return flat(main); // eye rims
          if (p.y === 6 && p.x === 3) return { c: scale(h.skin, 0.72), m: 'skin' }; // belly button nose
          if ((p.y === 7 && m === 0) || (p.y === 8 && m >= 1)) return flat(main); // smile
          if (p.y === 9 && m >= 2) return flat(alt); // tongue
        }
        return skin;
      });
      for (const a of arms) paint(a, (p) => (p.face === 'top' || p.y <= 2 ? cloth(p.y === 2 ? scale(top, 0.85) : top) : null)); // sleeves bunched up
      break;
    }

    case 'backwards': {
      const hb = BACK_HAIR[h.hair.style] ?? 4;
      const mohawk = h.hair.style === 'mohawk';
      paint(B.head, (p) => {
        if (p.face === 'top' || p.face === 'bottom') return null;
        if (p.face === 'front') {
          // the back of the head
          const d = mohawk ? (p.x === 3 || p.x === 4 ? 6 : 0) : hb;
          return p.y < d ? hairP(p.y === d - 1 && d < 8 ? scale(h.hair.color, 0.8) : h.hair.color) : skin;
        }
        if (p.face === 'back') {
          // the face, on the back
          const m = mx(p.x);
          const fringe = h.hair.style === 'long' || h.hair.style === 'bob' ? 2 : hb > 0 && !mohawk ? 1 : 0;
          if (p.y < fringe) return hairP();
          if (p.y === 3 && h.face.brows && m >= 1 && m <= 2) return hairP(scale(h.hair.color, 0.75));
          if (p.y === 4 && (m === 1 || m === 2)) return flat(m === 1 ? WHITE : h.face.eyeColor);
          if (p.y === 5 && (p.x === 3 || p.x === 4)) return { c: scale(h.skin, 0.9), m: 'skin' };
          if (p.y === 5 && h.face.blush && m === 0) return { c: mix(h.skin, hex('#e06a7a'), 0.35), m: 'skin' };
          if (h.face.facialHair === 'mustache' && p.y === 5 && m >= 1 && m <= 2) return hairP();
          if (h.face.facialHair === 'beard' && p.y >= 6) return p.y === 6 && m === 3 ? flat(scale(h.skin, 0.4)) : hairP();
          const mouth = h.face.mouth;
          if (p.y === 6 && ((mouth === 'smile' && m >= 2) || (mouth === 'line' && m === 3))) return flat(scale(h.skin, 0.45));
          if (p.y === 5 && mouth === 'smile' && m === 1) return flat(scale(h.skin, 0.6));
          if (p.y === 6 && mouth === 'lips' && m >= 2) return flat(mix(h.skin, hex('#c04050'), 0.6));
          if (h.face.facialHair === 'stubble' && p.y >= 6 && m >= 1) return { c: mix(h.skin, h.hair.color, 0.3), m: 'skin' };
          return skin;
        }
        // sides: the hair is now longer towards the front
        const long = h.hair.style === 'long';
        const d = mohawk ? 0 : p.fd <= 4 ? hb : Math.min(hb, long ? 2 : 1);
        return p.y < d ? hairP() : skin;
      });
      // shirt on back to front: plain front with the tag sticking out, pocket and neckline on the back
      paint(B.body, (p) => {
        if (p.face === 'bottom' || p.y >= 9) return null;
        if (p.face === 'front') return p.y === 0 && p.x === 4 ? flat(WHITE) : p.y === 1 && p.x === 4 ? flat(main) : cloth(top);
        if (p.face === 'back') {
          if (p.y === 0 && (p.x === 3 || p.x === 4)) return skin;
          if (p.y >= 2 && p.y <= 3 && p.x >= 1 && p.x <= 2) return cloth(p.y === 2 ? scale(top, 0.75) : scale(top, 0.88)); // pocket
          if (h.outfit.top === 'stripes' && p.y % 3 === 2) return cloth(h.outfit.accent);
          return cloth(top);
        }
        return h.outfit.top === 'stripes' && p.y % 3 === 2 ? cloth(h.outfit.accent) : cloth(top);
      });
      // shoes on backwards: the toe caps are at the heel
      for (const l of legs) paint(l, (p) => (p.face === 'back' && p.y === 11 ? cloth(WHITE) : p.face === 'front' && p.y === 11 ? cloth(scale(h.outfit.bottomColor, 0.5)) : null));
      break;
    }

    case 'trenchcoat': {
      // a fake mustache on the top kid...
      paint(B.head, (p) => (p.face === 'front' && ((p.y === 6 && mx(p.x) >= 1) || (p.y === 7 && mx(p.x) === 1)) ? { c: accent, m: 'hair' } : null));
      // ...under a fedora
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(p.x >= 2 && p.x <= 5 && p.y >= 3 && p.y <= 4 ? scale(alt, 0.8) : alt); // pinched crown
        if (p.y === 0) return cloth(alt);
        if (p.y === 1) return cloth(scale(alt, 0.45)); // band
        if (p.y === 2) return cloth(scale(alt, 0.85)); // brim
        return null;
      }, false);
      const coat = (b: Box, p: Px): Paint => mot(b, p, main, 0.05);
      paint(B.body, (p) => {
        if (p.face === 'front') {
          // the middle kid peeking out between the buttons
          if (p.y >= 3 && p.y <= 6 && (p.x === 3 || p.x === 4)) return p.y === 4 ? flat(WHITE) : flat(scale(main, 0.25));
          if (p.y <= 2 && (p.x === 3 || p.x === 4)) return cloth(scale(main, 0.7)); // lapels
          if (p.y === 7) return p.x === 3 || p.x === 4 ? metal(hex('#c8a040')) : cloth(scale(main, 0.8)); // belt
          if ((p.x === 2 || p.x === 5) && (p.y === 2 || p.y === 5 || p.y === 9)) return flat(scale(main, 0.45)); // buttons
        }
        if (p.y === 7 && p.face !== 'top' && p.face !== 'bottom') return cloth(scale(main, 0.8));
        return coat(B.body, p);
      });
      paint(O.jacket, (p) => (p.face === 'bottom' ? null : p.face === 'top' ? (p.y <= 1 ? cloth(scale(main, 1.05)) : null)
        : p.y <= 1 && (p.face !== 'front' || p.x <= 1 || p.x >= 6) ? cloth(scale(main, 1.05)) : null), false); // popped collar
      // sleeves far too long for the kid inside
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' ? cloth(scale(main, 0.4)) : p.y >= 10 ? cloth(scale(main, 0.85)) : coat(a, p)));
      // the bottom kid: the coat ends at the knees, where a third face looks out
      legs.forEach((l, i) => paint(l, (p) => {
        if (p.face === 'top' || p.y <= 4) return coat(l, p);
        if (p.y === 5) return cloth(scale(main, 0.8)); // hem
        if (p.face === 'bottom' || p.y >= 10) return cloth(i ? WHITE : glow); // odd sneakers
        if (p.face === 'back') return p.y <= 8 ? hairP() : skin; // back of the bottom kid's head
        if (p.face === 'front') {
          const inner = i === 0 ? p.x >= 2 : p.x <= 1; // the face spans both legs
          if (p.y === 7 && (i === 0 ? p.x === 2 : p.x === 1)) return flat(NEAR_BLACK); // eyes
          if (p.y === 9 && inner) return flat(scale(h.skin, 0.5)); // grin
          if (p.y === 6) return hairP(); // fringe
        }
        return p.y === 6 ? hairP() : skin;
      }));
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 5 ? cloth(scale(main, 1.04)) : null), false);
      break;
    }

    case 'googly': {
      // 2x2 googly eyes on the outer layer; each pupil rolls to a random corner
      const spots: [Box, number, number][] = [[O.hat, 1, 3], [O.hat, 5, 3]];
      if (c.variant === 'lots') {
        spots.push([O.jacket, 1, 2], [O.jacket, 5, 3], [O.rightSleeve, 1, 5], [O.leftSleeve, 1, 6], [O.rightPants, 1, 3], [O.leftPants, 1, 4], [O.jacket, 2, 4, ]);
      } else {
        spots.push([O.jacket, 3, 4], [O.leftPants, 1, 5]);
      }
      spots.forEach(([b, x0, y0], i) => {
        const pupil = Math.floor(hash(i, c.pattern, +c.flag, +c.flag2) * 4);
        paint(b, (p) => {
          const back = b === O.jacket && i === spots.length - 1 && c.variant === 'lots';
          if (p.face !== (back ? 'back' : 'front')) return null;
          const dx = p.x - x0, dy = p.y - y0;
          if (dx < 0 || dx > 1 || dy < 0 || dy > 1) return null;
          return flat(dy * 2 + dx === pupil ? alt : main);
        }, false);
      });
      break;
    }

    case 'sockPuppet': {
      const puppets = c.variant === 'two' ? [[B.rightArm, O.rightSleeve], [B.leftArm, O.leftSleeve]] : [[B.rightArm, O.rightSleeve]];
      for (const [a, o] of puppets) {
        const right = a === B.rightArm;
        paint(a, (p) => {
          if (p.face === 'bottom') return cloth(accent); // the open mouth is the hand
          if (p.face === 'top' || p.y < 4) return null;
          if (p.y <= 5) return cloth(p.y === 4 ? alt : scale(alt, 0.85)); // cuff
          if (p.face === 'front' && p.y === 10) return cloth(scale(accent, 0.45)); // mouth
          if (p.face === 'front' && p.y === 11) return cloth(p.x === 1 || p.x === 2 ? glow : accent); // tongue
          if (isSide(p) && p.y === 11) return cloth(accent);
          return mot(a, p, main, 0.05);
        });
        paint(o, (p) => {
          // big googly eyes, looking two different ways
          if (p.face === 'front' && p.y >= 6 && p.y <= 7) {
            const pupil = p.x <= 1 ? (right ? 3 : 2) : (right ? 0 : 1);
            const cell = (p.y - 6) * 2 + (p.x % 2);
            return flat(cell === pupil ? NEAR_BLACK : WHITE);
          }
          if (isSide(p) && p.y === 5 && (p.x + p.fd) % 2 === 0) return cloth(glow); // yarn hair
          if (p.face === 'top') return (p.x + p.y) % 2 ? cloth(glow) : null;
          return null;
        }, false);
      }
      break;
    }

    case 'emoji': {
      const art = EMOJI[c.variant] ?? EMOJI.laugh;
      const col: Record<string, RGB> = { k: alt, w: WHITE, b: c.variant === 'love' ? hex('#e02040') : hex('#40a0f0'), p: glow, s: NEAR_BLACK };
      paint(B.head, (p) => {
        if (p.face === 'front') {
          const ch = art[p.y][p.x];
          if (ch !== '.') return flat(col[ch]);
        }
        // tears run round the sides, sunglasses have arms
        if ((p.face === 'right' || p.face === 'left') && c.variant === 'laugh' && p.fd === 0 && p.y >= 3 && p.y <= 6) return flat(col.b);
        if ((p.face === 'right' || p.face === 'left') && c.variant === 'cool' && p.y === 2 && p.fd <= 5) return flat(NEAR_BLACK);
        return mot(B.head, p, p.face === 'top' ? scale(main, 1.06) : p.face === 'bottom' ? scale(main, 0.85) : main, 0.04);
      });
      break;
    }

    case 'missingTexture': {
      // big or small checks, starting on either color
      const size = c.flag2 ? 1 : 2;
      const check = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return flat(((x >> size) + (y >> size) + c.pattern) % 2 ? alt : main);
      };
      for (const b of Object.values(B)) paint(b, (p) => check(b, p), false);
      break;
    }
  }
}
