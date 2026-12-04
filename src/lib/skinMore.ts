/**
 * Storybook, circus and outdoors themes. Painted over a normal human skin like the other
 * costumes (see skinPop.ts for the dispatch).
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  hash, hex, hsl, mix, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BOOT, BRIGHT, H, LEATHER, at, cloth, distinct, flat, isSide, leather, metal, mx, paintKit, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';

export type MoreKind =
  | 'royal' | 'jester' | 'fairy' | 'gnome' | 'mermaid'
  | 'clown' | 'ringmaster' | 'strongman' | 'mime' | 'acrobat'
  | 'lifeguard' | 'surfer' | 'scubaDiver' | 'skier' | 'hiker';

export const STORYBOOK_KINDS: MoreKind[] = ['royal', 'jester', 'fairy', 'gnome', 'mermaid'];
export const CIRCUS_KINDS: MoreKind[] = ['clown', 'ringmaster', 'strongman', 'mime', 'acrobat'];
export const OUTDOOR_KINDS: MoreKind[] = ['lifeguard', 'surfer', 'scubaDiver', 'skier', 'hiker'];
const MORE_KINDS: string[] = [...STORYBOOK_KINDS, ...CIRCUS_KINDS, ...OUTDOOR_KINDS];
export const isMoreKind = (k: string): k is MoreKind => MORE_KINDS.includes(k);

export const MORE_LABELS: Record<MoreKind, string> = {
  royal: 'King / queen', jester: 'Jester', fairy: 'Fairy', gnome: 'Gnome', mermaid: 'Mermaid',
  clown: 'Clown', ringmaster: 'Ringmaster', strongman: 'Strongman', mime: 'Mime', acrobat: 'Acrobat',
  lifeguard: 'Lifeguard', surfer: 'Surfer', scubaDiver: 'Scuba diver', skier: 'Skier', hiker: 'Hiker',
};

export const MORE_VARIANTS: Record<MoreKind, Record<string, number>> = {
  royal: { king: 50, queen: 50 }, jester: { jester: 1 }, fairy: { fairy: 1 }, gnome: { gnome: 1 }, mermaid: { mermaid: 1 },
  clown: { clown: 1 }, ringmaster: { ringmaster: 1 }, strongman: { strongman: 1 }, mime: { mime: 1 }, acrobat: { acrobat: 1 },
  lifeguard: { lifeguard: 1 }, surfer: { shorts: 55, wetsuit: 45 }, scubaDiver: { scubaDiver: 1 }, skier: { skier: 1 }, hiker: { hiker: 1 },
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

const PASTELS = H('#f4b8d8', '#b8d8f4', '#c8f0c0', '#e0c8f4', '#f4e0a0');

export function genMoreColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  const bright = () => (wild ? randomHue(rng, 75, 45) : pick(rng, BRIGHT));
  switch (c.kind as MoreKind) {
    case 'royal':
      c.main = wild ? randomHue(rng, 60, 32) : pick(rng, H('#8a1426', '#5a2080', '#1d3a8a', '#1f5a3a'));
      c.alt = hex('#f4f2ec'); // ermine
      c.accent = hex('#e0b830');
      c.glow = pick(rng, H('#c41e3a', '#2050c0', '#20a060', '#9030c0'));
      break;
    case 'jester':
      c.main = bright();
      c.alt = distinct(rng, [...BRIGHT, hex('#f0e8d0')], [c.main], 120);
      c.accent = hex('#e0b830');
      c.glow = distinct(rng, H('#f0e8d0', '#1d1d22'), [c.main, c.alt], 60);
      break;
    case 'fairy':
      c.main = wild ? randomHue(rng, 60, 70) : pick(rng, PASTELS);
      c.alt = scale(c.main, 0.82);
      c.accent = pick(rng, H('#f05080', '#f0c030', '#8050e0', '#f08030'));
      c.glow = pick(rng, H('#c8ecf8', '#f4d8f0', '#d8f4d0', '#f8f0c8'));
      break;
    case 'gnome':
      c.main = wild ? randomHue(rng, 65, 42) : pick(rng, H('#c41e24', '#c41e24', '#2050a0', '#2a7a3a'));
      c.alt = pick(rng, H('#2a5a9a', '#3a7a3a', '#7a4a8a', '#3a6a7a'));
      c.accent = hex('#f2f0ea');
      c.glow = pick(rng, H('#6a4a2a', '#4a3a2a', '#5a4030'));
      break;
    case 'mermaid':
      c.main = wild ? randomHue(rng, 60, 45) : pick(rng, H('#20a0a0', '#2a8ac0', '#8040c0', '#30b080', '#d04a90'));
      c.alt = mix(c.main, WHITE, 0.45);
      c.accent = pick(rng, H('#f0a0c0', '#e0c0f0', '#f0c080', '#a0e0e0'));
      c.glow = pick(rng, H('#f0a0c0', '#ffffff', '#f0d040'));
      break;
    case 'clown':
      c.main = bright();
      c.alt = distinct(rng, [...BRIGHT, hex('#f4f2ec')], [c.main], 120);
      c.accent = distinct(rng, H('#e0b830', '#f4f2ec', '#40c070', '#30b0e0'), [c.main, c.alt], 70);
      c.glow = wild ? randomHue(rng, 90, 55) : pick(rng, H('#e04040', '#30b0e0', '#40c040', '#f08020', '#c040c0', '#f0d020'));
      break;
    case 'ringmaster':
      c.main = pick(rng, H('#b01c26', '#b01c26', '#1d3a8a', '#2a6a3a', '#6a1a6a'));
      c.alt = hex('#1d1d22');
      c.accent = hex('#e0b830');
      c.glow = hex('#f2f0ea');
      break;
    case 'strongman':
      c.main = pick(rng, H('#c41e24', '#1d3a8a', '#1d1d22', '#2a7a3a'));
      c.alt = distinct(rng, H('#f4f2ec', '#e0b830', '#c41e24'), [c.main], 100);
      c.accent = LEATHER;
      c.glow = hex('#1d1d22');
      break;
    case 'mime':
      c.main = hex('#1d1d22');
      c.alt = hex('#f4f4f0');
      c.accent = pick(rng, H('#c41e24', '#c41e24', '#1d1d22'));
      c.glow = hex('#f8f8f6');
      break;
    case 'acrobat':
      c.main = wild ? randomHue(rng, 80, 50) : pick(rng, H('#e04090', '#3070e0', '#e0b030', '#30b0a0', '#8040d0', '#e04040'));
      c.alt = distinct(rng, H('#f4f2ec', '#e0b830', '#c9ccd1', '#1d1d22'), [c.main], 100);
      c.accent = hex('#f8f4e8');
      c.glow = pick(rng, [mix(c.main, WHITE, 0.6), hex('#f0d8c8'), hex('#1d1d22')]);
      break;
    case 'lifeguard':
      c.main = pick(rng, H('#d01e24', '#d01e24', '#e04a20'));
      c.alt = hex('#f4f4f0');
      c.accent = pick(rng, H('#e0b830', '#30b0e0', '#40c070'));
      c.glow = pick(rng, H('#1d1d22', '#e0b830', '#f4f4f0'));
      break;
    case 'surfer':
      c.main = wild ? randomHue(rng, 75, 50) : pick(rng, H('#30a0e0', '#e06030', '#40c080', '#f0c030', '#e04080', '#1d1d22'));
      c.alt = distinct(rng, H('#f4f2ec', '#f0d040', '#e04080', '#30b0e0', '#40c070'), [c.main], 90);
      c.accent = pick(rng, H('#f4ecd8', '#e8d8c0'));
      c.glow = distinct(rng, H('#f0d040', '#e04040', '#40c0e0', '#f4f2ec'), [c.main], 80);
      break;
    case 'scubaDiver':
      c.main = hex('#1d1d24');
      c.alt = wild ? randomHue(rng, 80, 50) : pick(rng, H('#f0c020', '#30a0e0', '#e04040', '#40c070', '#f07020'));
      c.accent = pick(rng, H('#f0c020', '#c9ccd1', '#e05020'));
      c.glow = pick(rng, H('#80c8e0', '#a0d8f0', '#70b0d0'));
      break;
    case 'skier':
      c.main = bright();
      c.alt = distinct(rng, [...BRIGHT, hex('#f4f2ec')], [c.main], 110);
      c.accent = pick(rng, H('#1d1d22', '#3a3d44', '#2a3248'));
      c.glow = pick(rng, [hsl(30, 95, 55), hsl(190, 85, 55), hsl(300, 70, 60), hsl(45, 95, 55)]);
      break;
    case 'hiker':
      c.main = wild ? randomHue(rng, 45, 40) : pick(rng, H('#2a6a5a', '#c05a20', '#3a5a8a', '#7a2a2a', '#5a6a2a'));
      c.alt = pick(rng, H('#b8a070', '#8a7a5a', '#5a5a52'));
      c.accent = distinct(rng, H('#e05020', '#f0c020', '#3060c0', '#2a7a3a', '#8a2a8a'), [c.main], 90);
      c.glow = pick(rng, H('#8a7050', '#5a6a3a', '#c8b890'));
      break;
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

const HAIRLESS: MoreKind[] = ['gnome', 'clown', 'scubaDiver'];

export function adaptMoreHuman(rng: Rng, wild: boolean, kind: MoreKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.hair && HAIRLESS.includes(kind)) h.hair.style = 'bald';
  if (parts.face) {
    h.face.accessory = (kind === 'lifeguard' || kind === 'surfer') && rng() < 0.35 ? 'sunglasses' : 'none';
    if (['fairy', 'gnome', 'mermaid', 'clown', 'mime', 'acrobat', 'scubaDiver'].includes(kind)) h.face.facialHair = 'none';
    if (kind === 'strongman' || kind === 'ringmaster') h.face.facialHair = rng() < 0.7 ? 'mustache' : 'none';
    if (kind === 'clown') Object.assign(h.face, { mouth: 'smile', blush: true });
  }
  if (parts.hair) {
    if (kind === 'mermaid' || kind === 'fairy') {
      h.hair.style = pick(rng, ['long', 'long', 'bob']);
      if (rng() < 0.6) h.hair.color = wild ? randomHue(rng, 70, 55) : pick(rng, kind === 'mermaid' ? H('#c8401a', '#30b0b0', '#8040c0', '#e8c860', '#e06090') : H('#f0d8e8', '#e8c860', '#c090e0', '#90d0f0', '#f0a0c0'));
    }
    if (kind === 'strongman' && rng() < 0.5) h.hair.style = 'bald';
  }
}

/** Re-roll buttons that visibly change something for this costume. */
export function moreRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  const k = c.kind as MoreKind;
  if (k === 'scubaDiver') return ['skin', 'outfit', 'colors'];
  if (k === 'mime') return ['skin', 'hair', 'outfit', 'colors'];
  return HAIRLESS.includes(k) ? ['skin', 'face', 'outfit', 'colors'] : ['skin', 'hair', 'face', 'outfit', 'colors'];
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

export function paintMoreCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const skin: Paint = { c: h.skin, m: 'skin' };
  const { mot, coatTails } = paintKit(paint, sd);
  const front34 = (p: Px) => p.face === 'front' && (p.x === 3 || p.x === 4);
  const sideMid = (p: Px) => (p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2);
  const fem = h.gender === 'female';

  switch (c.kind as MoreKind) {
    // ----- Storybook -----
    case 'royal': {
      const ermine = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return (x + y * 3) % 5 === 0 && hash(x, y, sd) < 0.6 ? flat(NEAR_BLACK) : flat(scale(alt, 0.95 + hash(x, y, sd + 1) * 0.06));
      };
      const king = c.variant === 'king';
      paint(B.body, (p) => {
        if (p.face === 'top') return ermine(B.body, p); // ermine shoulders
        if (p.face === 'bottom') return cloth(main);
        if (!king && p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return skin; // neckline
        if (p.face === 'front') {
          if (king && (p.x <= 1 || p.x >= 6)) return ermine(B.body, p); // open robe
          if (p.y === 8) return metal(front34(p) ? glow : accent); // jewelled belt
          if (king && p.y === 2 && (p.x === 3 || p.x === 4)) return metal(accent); // chain of office
          if (king && p.y === 1 && (p.x === 2 || p.x === 5)) return metal(accent);
          if (!king && front34(p) && p.y >= 2 && p.y <= 7) return cloth(p.y % 2 ? accent : main); // laced bodice
          return cloth(king ? scale(main, 0.8) : main);
        }
        if (p.y === 0) return ermine(B.body, p);
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? ermine(a, p) : p.y <= 2 && !king ? cloth(scale(main, 1.2)) : cloth(main)));
      if (king) {
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? leather(BOOT) : cloth(scale(main, 0.55))));
        paint(O.jacket, (p) => (p.face === 'back' ? cloth(main) : null), false); // cape
        for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (p.face === 'back' ? (p.y >= 10 ? ermine(o, p) : cloth(main)) : null), false);
      } else {
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y === 11 ? metal(accent) : p.y === 10 ? ermine(l, p) : cloth(main))); // gown
        for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y >= 3 && p.y <= 10 ? cloth(scale(main, 1.12)) : null), false); // full skirt
      }
      // crown
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return p.x === 0 || p.x === 7 || p.y === 0 || p.y === 7 ? metal(accent) : king ? cloth(main) : null;
        if (p.y === 0) return p.x % 2 === (p.face === 'front' ? 1 : 0) ? metal(accent) : null; // points
        if (p.y === 1) return (p.face === 'front' && (p.x === 3 || p.x === 4)) || ((p.face === 'right' || p.face === 'left') && p.fd === 4) ? flat(glow) : metal(accent);
        return null;
      }, false);
      break;
    }

    case 'jester': {
      const motley = (p: Px, flip: boolean) => ((p.x < p.w / 2) !== flip ? main : alt);
      paint(B.body, (p) => {
        if (isSide(p) && p.y <= 1) {
          if (p.y === 1 && p.x % 2 === 0) return metal(accent); // bells on the collar
          return cloth(p.x % 2 ? glow : scale(glow, 0.85));
        }
        if (p.face === 'right') return cloth(main);
        if (p.face === 'left') return cloth(alt);
        return cloth(motley(p, p.y >= 6 !== (p.face === 'back')));
      });
      paint(B.rightArm, (p) => (p.y >= 10 && p.face !== 'top' ? null : cloth(p.y === 9 ? glow : alt)));
      paint(B.leftArm, (p) => (p.y >= 10 && p.face !== 'top' ? null : cloth(p.y === 9 ? glow : main)));
      paint(B.rightLeg, (p) => (p.face === 'bottom' || p.y >= 10 ? (p.face === 'front' && p.y === 10 ? metal(accent) : cloth(alt)) : cloth(main)));
      paint(B.leftLeg, (p) => (p.face === 'bottom' || p.y >= 10 ? (p.face === 'front' && p.y === 10 ? metal(accent) : cloth(main)) : cloth(alt)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(p.x < 4 ? main : alt);
        if (p.face === 'front') return p.y <= 1 ? cloth(p.x < 4 ? main : alt) : p.y === 2 ? cloth(glow) : null;
        const col = p.face === 'right' ? main : p.face === 'left' ? alt : (p.x < 4 ? alt : main);
        if (p.y <= 2) return cloth(p.y === 2 ? glow : col);
        // floppy points hanging down the sides, with bells
        if (p.face !== 'back' && p.fd >= 4 && p.fd <= 6 && p.y <= 5) return cloth(scale(col, 0.9));
        if (p.face !== 'back' && p.fd === 5 && p.y === 6) return metal(accent);
        return null;
      }, false);
      break;
    }

    case 'fairy': {
      paint(B.body, (p) => {
        if (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return skin;
        if (p.face === 'top') return p.x === 1 || p.x === 6 ? cloth(main) : skin; // thin straps
        if (isSide(p) && p.y === 8) return cloth(accent);
        const [x, y] = at(B.body, p);
        return hash(x, y, sd + 3) < 0.08 ? flat(mix(main, WHITE, 0.7)) : cloth(main); // sparkles
      });
      for (const a of arms) paint(a, (p) => (p.y === 9 && isSide(p) ? metal(accent) : skin));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(alt); // slippers
          if (p.y <= 3 || p.face === 'top') return cloth(main);
          if (p.y === 4 && isSide(p)) return p.x % 2 ? cloth(alt) : skin; // petal hem
          return skin;
        });
      }
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 3 ? cloth(scale(main, 1.08)) : p.y === 4 && isSide(p) && p.x % 2 === 0 ? cloth(alt) : null), false);
      // wings on the back
      paint(O.jacket, (p) => {
        if (p.face !== 'back') return null;
        const m = mx(p.x);
        const upper = p.y >= 1 && p.y <= 5 && m <= 2;
        const lower = p.y >= 6 && p.y <= 9 && m >= 1 && m <= 2;
        if (!upper && !lower) return null;
        const edge = m === 0 || p.y === 1 || p.y === 9 || (p.y === 5 && m === 0) || (p.y === 6 && m === 1);
        return flat(edge ? scale(mix(glow, accent, 0.5), 0.75) : mix(glow, WHITE, (p.x + p.y) % 3 === 0 ? 0.5 : 0.1)); // outlined so they show on pale dresses
      }, false);
      // flower crown
      paint(O.hat, (p) => (isSide(p) && p.y === 1 ? (p.x % 2 === 0 ? flat(accent) : cloth(hex('#4a9a3a'))) : null), false);
      break;
    }

    case 'gnome': {
      const beard = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return flat(scale(accent, 0.92 + hash(x, y, sd) * 0.1));
      };
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(alt);
        if (p.y === 8) return front34(p) ? metal(hex('#e0b830')) : leather(LEATHER); // belt
        return mot(B.body, p, alt, 0.05);
      });
      if (!fem) paint(O.jacket, (p) => (p.face === 'front' && p.x >= 2 && p.x <= 5 && p.y <= 3 - (p.x === 2 || p.x === 5 ? 1 : 0) ? beard(O.jacket, p) : null), false); // long beard
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : mot(a, p, alt, 0.05)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? leather(LEATHER) : cloth(glow)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(scale(main, p.x >= 2 && p.x <= 5 && p.y >= 2 && p.y <= 5 ? 1.15 : 1)); // pointed hat
        if (p.face === 'front') {
          if (p.y <= 2) return cloth(main);
          if (p.y === 4 && (p.x === 3 || p.x === 4)) return flat(mix(h.skin, hex('#e06060'), 0.45)); // rosy nose
          if (p.y >= 5) return fem ? null : beard(O.hat, p);
          return null;
        }
        if (p.y <= 3) return cloth(main);
        if (fem) return (p.face === 'right' || p.face === 'left') && p.fd >= 3 && p.fd <= 4 && p.y >= 4 ? { c: p.y % 2 ? scale(h.hair.color, 0.82) : h.hair.color, m: 'hair' } : null; // braids
        if (p.face !== 'back' && p.fd <= 2) return beard(O.hat, p);
        return p.face === 'back' && p.y <= 5 ? cloth(scale(main, 0.88)) : null;
      }, false);
      break;
    }

    case 'mermaid': {
      const scales = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return cloth(scale(main, (x + (y % 2)) % 2 ? 0.86 : 1.06));
      };
      paint(B.body, (p) => {
        if (p.y >= 10 || p.face === 'bottom') return scales(B.body, p);
        if (h.gender !== 'male') {
          if (p.face === 'front' && (p.y === 3 || p.y === 4) && (mx(p.x) === 1 || mx(p.x) === 2)) return cloth(p.y === 3 ? accent : scale(accent, 0.85)); // shell top
          if (isSide(p) && p.y === 3 && p.face !== 'front') return cloth(accent);
        } else if (p.face === 'front' && p.y === 1 && p.x >= 2 && p.x <= 5) return flat(p.x % 2 ? accent : glow); // shell necklace
        return skin;
      });
      for (const a of arms) paint(a, (p) => (p.y === 8 && isSide(p) ? flat(glow) : skin));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(p.x % 2 ? alt : scale(alt, 0.9)) : scales(l, p)));
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y >= 9 && (p.y >= 10 || p.x % 2 === 0) ? cloth(mix(alt, WHITE, 0.15)) : null), false); // tail fins
      paint(O.hat, (p) => ((p.face === 'right' && p.y >= 1 && p.y <= 2 && p.fd >= 3 && p.fd <= 4) ? flat(p.y === 1 ? glow : accent) : null), false); // flower
      break;
    }

    // ----- Circus -----
    case 'clown': {
      const dots = (b: Box, p: Px, col: RGB, dot: RGB): Paint => {
        const [x, y] = at(b, p);
        return cloth(x % 3 === 1 && y % 3 === 1 ? dot : col);
      };
      paint(B.body, (p) => {
        if (isSide(p) && p.y === 0) return flat(p.x % 2 ? WHITE : scale(WHITE, 0.85)); // ruff
        if (front34(p) && (p.y === 2 || p.y === 5 || p.y === 8)) return flat(accent); // pompom buttons
        return dots(B.body, p, main, alt);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(WHITE) : dots(a, p, alt, main))); // white gloves
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(glow) : dots(l, p, main, alt)));
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (p.face === 'front' && p.y >= 10 ? cloth(scale(glow, 1.1)) : null), false); // big shoes
      // curly wig and red nose
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        const [x, y] = at(O.hat, p);
        const curl = flat(scale(glow, hash(x, y, sd) < 0.35 ? 0.82 : 1));
        if (p.face === 'front') {
          if (p.y === 5 && (p.x === 3 || p.x === 4)) return flat(p.x === 3 ? hex('#f04040') : hex('#d02020'));
          return p.y <= 1 || ((p.x === 0 || p.x === 7) && p.y <= 4) ? curl : null;
        }
        if (p.face === 'top') return mx(p.x) <= 1 || p.y >= 6 ? curl : null; // bald on top
        return p.y <= 5 ? curl : null;
      }, false);
      break;
    }

    case 'ringmaster': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.face === 'front') {
          if (p.y === 0 && p.x >= 2 && p.x <= 5) return cloth(p.x === 2 || p.x === 5 ? alt : scale(alt, 1.4)); // bow tie
          if (front34(p) && p.y <= 8) return cloth(glow); // shirt
          if ((p.x === 2 || p.x === 5) && p.y <= 4) return cloth(alt); // lapels
          if ((p.x === 1 || p.x === 2 || p.x === 5 || p.x === 6) && (p.y === 5 || p.y === 7 || p.y === 9)) return metal(accent); // gold frogging
        }
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : (p.y === 8 || p.y === 9) && isSide(p) ? metal(p.y === 8 ? accent : scale(accent, 0.85)) : cloth(main)));
      coatTails(main, 7);
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 5 ? metal(alt) : cloth(glow))); // white breeches, tall boots
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(alt);
        if (p.y === 0) return cloth(alt);
        if (p.y === 1) return cloth(main); // band
        if (p.y === 2) return cloth(scale(alt, 1.3)); // brim
        return null;
      }, false);
      break;
    }

    case 'strongman': {
      const stripes = (p: Px) => cloth(p.y % 2 ? alt : main);
      paint(B.body, (p) => {
        if (p.face === 'top') return p.x === 1 || p.x === 6 ? cloth(main) : skin;
        if (isSide(p) && p.y <= 1) return (p.face === 'front' || p.face === 'back') && (p.x === 1 || p.x === 6) ? cloth(main) : skin; // straps
        if (isSide(p) && p.y === 9) return front34(p) ? metal(hex('#e0b830')) : cloth(accent); // belt
        return stripes(p);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 8 && p.y <= 9 && isSide(p) ? cloth(accent) : skin)); // wrist cuffs
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 8) return p.face === 'front' && p.y >= 8 && p.y <= 10 && p.x === 1 + (p.y % 2) ? cloth(WHITE) : cloth(glow); // laced boots
          if (p.y <= 3 || p.face === 'top') return stripes(p);
          return skin;
        });
      }
      break;
    }

    case 'mime': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(alt);
        if (p.face === 'front' && (p.x === 1 || p.x === 6) && p.y >= 2) return cloth(main); // braces
        if (p.face === 'back' && (p.x === 2 + Math.floor(p.y / 4) || p.x === 5 - Math.floor(p.y / 4)) && p.y >= 1) return cloth(main);
        if (p.y >= 10) return cloth(main);
        return cloth(p.y % 2 ? main : alt); // stripes
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(glow) : cloth(p.y % 2 || p.face === 'top' ? alt : main))); // white gloves
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? metal(main) : cloth(main)));
      paint(O.hat, (p) => {
        if (p.face === 'top') return p.y <= 6 && p.x >= 1 ? cloth(main) : null; // beret
        if (p.face === 'right' && p.y === 0 && p.fd >= 2) return cloth(main);
        if (p.face === 'front') {
          if (p.y <= 1) return null;
          const m = mx(p.x);
          if (p.y === 4 && (m === 1 || m === 2)) return null; // eyes show through the face paint
          if (p.y === 3 && (m === 1 || m === 2)) return flat(NEAR_BLACK); // painted brows
          if (p.y === 5 && m === 2) return flat(NEAR_BLACK); // painted tears
          if (p.y === 6 && (p.x === 3 || p.x === 4)) return flat(accent); // lips
          return flat(glow); // white face paint
        }
        return null;
      }, false);
      break;
    }

    case 'acrobat': {
      paint(B.body, (p) => {
        if (p.face === 'top') return p.x <= 1 || p.x >= 6 ? skin : cloth(main);
        if (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return skin;
        if ((p.face === 'front' || p.face === 'back') && Math.abs(p.x - (7 - Math.floor(p.y * 0.6))) <= 0) return metal(alt); // diagonal sash
        const [x, y] = at(B.body, p);
        return hash(x, y, sd + 6) < 0.1 ? flat(mix(main, WHITE, 0.65)) : cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y === 9 && isSide(p) ? metal(alt) : skin));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 11 ? cloth(accent) : p.y <= 1 ? cloth(main) : cloth(glow))); // tights and slippers
      paint(O.hat, (p) => (p.face === 'top' && (p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4) ? { c: h.hair.color, m: 'hair' } : isSide(p) && p.y === 1 && p.face !== 'back' ? metal(alt) : null), false); // bun and tiara band
      break;
    }

    // ----- Outdoors -----
    case 'lifeguard': {
      paint(B.body, (p) => {
        if (p.face === 'bottom' || p.y === 11) return cloth(main);
        if (isSide(p) && p.y === 10) return cloth(alt);
        if (p.face === 'front') {
          if ((p.x === 2 && p.y <= 2) || (p.x === 5 && p.y <= 2) || (p.y === 3 && (p.x === 3 || p.x === 4))) return flat(alt); // whistle cord
          if (p.y === 4 && p.x === 4) return metal(accent); // whistle
        }
        if ((c.flag || fem) && p.y <= 9) return p.face === 'top' && (p.x <= 1 || p.x >= 6) ? skin : cloth(p.y === 5 && isSide(p) ? alt : main); // tank top
        return skin;
      });
      for (const a of arms) paint(a, () => skin);
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom') return cloth(glow);
          if (p.y === 11) return p.face === 'front' && (p.x === 1 || p.x === 2) ? skin : cloth(glow); // flip-flops
          if (p.y <= 4 || p.face === 'top') return cloth(sideMid(p) && p.x === 1 ? alt : main); // trunks
          return skin;
        });
      }
      paint(O.hat, (p) => (p.face === 'front' && p.y === 5 && (p.x === 3 || p.x === 4) ? flat(WHITE) : null), false); // sunscreen on the nose
      break;
    }

    case 'surfer': {
      if (c.variant === 'shorts') {
        const floral = (b: Box, p: Px): Paint => {
          const [x, y] = at(b, p);
          const f = hash(x >> 1, y >> 1, sd + 2);
          return cloth(f < 0.18 ? glow : f < 0.3 ? alt : main);
        };
        paint(B.body, (p) => {
          if (p.face === 'bottom' || p.y >= 11) return floral(B.body, p);
          if (p.face === 'front' && p.y === 1 && p.x >= 2 && p.x <= 5) return flat(p.x % 2 ? accent : scale(accent, 0.85)); // shell necklace
          if (p.face === 'front' && p.y === 0 && (p.x === 1 || p.x === 6)) return flat(accent);
          if (fem && isSide(p) && (p.y === 3 || p.y === 4)) return p.face === 'front' && p.y === 4 && (p.x === 3 || p.x === 4) ? skin : cloth(glow); // bikini top
          return skin;
        });
        for (const a of arms) paint(a, (p) => (p.y === 9 && isSide(p) && a === B.rightArm ? flat(glow) : skin));
        for (const l of legs) paint(l, (p) => (p.face === 'top' || p.y <= 5 ? floral(l, p) : skin)); // barefoot
      } else {
        paint(B.body, (p) => (sideMid(p) || (p.face === 'front' && p.y <= 1) ? cloth(alt) : (p.face === 'back' && p.x === 4 && p.y <= 8 ? cloth(scale(main, 1.5)) : cloth(main))));
        for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? skin : sideMid(p) ? cloth(alt) : cloth(main)));
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 11 ? skin : sideMid(p) ? cloth(alt) : cloth(main)));
      }
      break;
    }

    case 'scubaDiver': {
      paint(B.body, (p) => (sideMid(p) || (p.face === 'front' && (p.x === 0 || p.x === 7)) ? cloth(alt) : cloth(main)));
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(main) : sideMid(p) ? cloth(alt) : cloth(main)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(alt) : sideMid(p) ? cloth(alt) : cloth(main)));
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (p.y >= 9 && (p.face === 'front' || p.face === 'bottom' || (isSide(p) && p.y >= 10)) ? cloth(scale(alt, 1.1)) : null), false); // fins
      // air tank and straps
      paint(O.jacket, (p) => {
        if (p.face === 'back' && p.x >= 2 && p.x <= 5 && p.y >= 1 && p.y <= 9) return metal(p.y === 1 ? scale(accent, 0.7) : p.x === 2 ? scale(accent, 1.15) : accent);
        if (p.face === 'front' && (p.x === 1 || p.x === 6) && p.y <= 6) return cloth(hex('#3a3d44'));
        return null;
      }, false);
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'front') {
          if (p.y >= 2 && p.y <= 4 && p.x >= 1 && p.x <= 6) return p.y === 2 || p.x === 1 || p.x === 6 ? flat(scale(alt, 0.8)) : flat(p.y === 3 && p.x <= 3 ? mix(glow, WHITE, 0.5) : glow); // mask
          if (p.y === 6 && (p.x === 3 || p.x === 4)) return flat(hex('#3a3d44')); // regulator
          return p.y <= 1 || p.x === 0 || p.x === 7 ? cloth(main) : null;
        }
        if (p.face === 'right' && p.fd >= 5 && p.fd <= 6 && p.y <= 3) return flat(p.y === 0 ? hex('#f07020') : alt); // snorkel
        return cloth(main);
      }, false);
      break;
    }

    case 'skier': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 0) return cloth(scale(main, 0.8)); // collar
        if (p.face === 'front' && p.x === 3) return cloth(scale(main, 0.75)); // zip
        if (p.face === 'front' && p.x === 5 && p.y === 6) return flat(WHITE); // lift pass
        if ((p.y === 4 || p.y === 5) && p.face !== 'back') return cloth(alt); // chest band
        if (p.y >= 10) return cloth(scale(main, 0.85));
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(accent) : (p.y === 4 || p.y === 5) && isSide(p) ? cloth(alt) : cloth(main))); // gloves
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? metal(p.y === 9 ? alt : scale(alt, 0.8)) : cloth(accent))); // ski boots
      const lens = (p: Px) => flat(mix(glow, WHITE, p.x <= 2 ? 0.35 : 0));
      if (c.flag) {
        // helmet with goggles over the eyes
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'front') {
            if (p.y === 4 && p.x >= 1 && p.x <= 6) return lens(p);
            if (p.y === 4 || p.y === 3) return p.y === 4 ? flat(NEAR_BLACK) : p.x >= 1 && p.x <= 6 ? flat(NEAR_BLACK) : metal(alt);
            return p.y <= 2 ? metal(alt) : null;
          }
          if (p.y === 4) return flat(NEAR_BLACK);
          return p.y <= 5 ? metal(alt) : null;
        }, false);
      } else {
        // beanie with a pompom, goggles pushed up
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return (p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4) ? flat(WHITE) : cloth(p.x % 2 ? alt : scale(alt, 0.9));
          if (p.y === 1) return p.face === 'front' && p.x >= 1 && p.x <= 6 ? lens(p) : flat(NEAR_BLACK);
          if (p.y <= 2) return cloth(p.y === 2 ? scale(alt, 0.85) : alt);
          return null;
        }, false);
      }
      break;
    }

    case 'hiker': {
      paint(B.body, (p) => {
        if (p.face === 'front' && (p.x === 1 || p.x === 6) && p.y <= 7) return cloth(scale(accent, 0.7)); // backpack straps
        if (p.face === 'front' && p.y === 6 && p.x >= 1 && p.x <= 6) return cloth(scale(accent, 0.7)); // chest strap
        return mot(B.body, p, main, 0.05);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 4 && p.face !== 'top' ? skin : cloth(p.y === 3 ? scale(main, 0.85) : main)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 10 && isSide(p) ? scale(LEATHER, 1.3) : LEATHER); // boots
          if (p.y >= 8) return cloth(hex('#d8d4cc')); // socks
          if (p.y <= 4 || p.face === 'top') return p.face === 'right' && p.y >= 2 && p.y <= 3 ? cloth(scale(alt, 0.85)) : cloth(alt); // cargo shorts
          return skin;
        });
      }
      // backpack
      paint(O.jacket, (p) => {
        if (p.face === 'back' && p.x >= 1 && p.x <= 6 && p.y >= 1 && p.y <= 10) {
          if (p.y === 1 || p.y === 10) return cloth(scale(accent, 0.75));
          if (p.y === 5 && p.x >= 2 && p.x <= 5) return cloth(scale(accent, 0.75)); // pocket flap
          return cloth(accent);
        }
        if (p.face === 'top' && (p.x === 1 || p.x === 6)) return cloth(scale(accent, 0.7));
        return null;
      }, false);
      if (c.flag) hatBucket();
      break;
    }
  }

  function hatBucket() {
    paint(O.hat, (p) => {
      if (p.face === 'bottom') return null;
      if (p.face === 'top') return cloth(glow);
      if (p.y <= 1) return cloth(p.y === 1 ? scale(glow, 0.85) : glow);
      if (p.y === 2) return cloth(scale(glow, 0.92)); // brim all round
      return null;
    }, false);
  }
}
