/**
 * Holiday and sports themes: festive costumes (Santa suit, elf, knitted sweater, jack-o'-lantern,
 * witch, bunny suit, party outfit) and sports kits (football, baseball, hockey, boxing, tennis,
 * swimming, karate, racing). Painted over a normal human skin like the other costumes.
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  hash, hex, hsl, mix, mottle, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BOOT, BRIGHT, H, LEATHER, at, cloth, distinct, flat, isSide, leather, metal, mx, numberAt, paintKit, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';

export type EventKind =
  | 'santa' | 'elf' | 'sweater' | 'pumpkin' | 'halloweenWitch' | 'bunny' | 'party'
  | 'football' | 'baseball' | 'hockey' | 'boxer' | 'tennis' | 'swimmer' | 'karate' | 'racer';

export const HOLIDAY_KINDS: EventKind[] = ['santa', 'elf', 'sweater', 'pumpkin', 'halloweenWitch', 'bunny', 'party'];
export const SPORT_KINDS: EventKind[] = ['football', 'baseball', 'hockey', 'boxer', 'tennis', 'swimmer', 'karate', 'racer'];

export const EVENT_LABELS: Record<EventKind, string> = {
  santa: 'Santa suit', elf: 'Holiday elf', sweater: 'Festive sweater', pumpkin: "Jack-o'-lantern", halloweenWitch: 'Halloween witch',
  bunny: 'Bunny suit', party: 'Party outfit',
  football: 'Football player', baseball: 'Baseball player', hockey: 'Hockey player', boxer: 'Boxer',
  tennis: 'Tennis player', swimmer: 'Swimmer', karate: 'Karate', racer: 'Racing driver',
};

export const EVENT_VARIANTS: Record<EventKind, Record<string, number>> = {
  santa: { santa: 1 }, elf: { elf: 1 }, sweater: { sweater: 1 }, pumpkin: { pumpkin: 1 }, halloweenWitch: { witch: 1 },
  bunny: { bunny: 1 }, party: { suit: 50, sparkle: 50 },
  football: { football: 1 }, baseball: { home: 55, away: 45 }, hockey: { hockey: 1 }, boxer: { boxer: 1 },
  tennis: { tennis: 1 }, swimmer: { trunks: 50, suit: 50 }, karate: { karate: 1 }, racer: { racer: 1 },
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

const TEAM = [...BRIGHT, ...H('#14284a', '#7a1426', '#0f5a3a', '#e06a10')];
const PASTEL = H('#f2c4d8', '#c4dcf2', '#f2e6a8', '#d8c8f0', '#c8ecd4', '#e6e2dc');

export function genEventColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  const team = () => (wild ? randomHue(rng, 70, 42) : pick(rng, TEAM));
  switch (c.kind as EventKind) {
    case 'santa':
      c.main = wild ? randomHue(rng, 65, 40) : pick(rng, H('#c41e24', '#c41e24', '#b01820', '#1f6b3a', '#24408f'));
      c.alt = hex('#f4f2ec'); // fur
      c.accent = pick(rng, H('#e0b830', '#c9ccd1'));
      c.glow = hex('#1d1d22');
      break;
    case 'elf':
      c.main = wild ? randomHue(rng, 60, 38) : pick(rng, H('#2a8a3a', '#1f6b3a', '#3a9a4a'));
      c.alt = distinct(rng, H('#c41e24', '#d03a2a', '#f4f2ec', '#e0b830'), [c.main], 100);
      c.accent = hex('#e0b830');
      c.glow = hex('#f4f2ec');
      break;
    case 'sweater':
      c.main = wild ? randomHue(rng, 55, 38) : pick(rng, H('#b01c26', '#1f6b3a', '#1d2f5a', '#e8e0cc', '#2a6a6a'));
      c.alt = distinct(rng, H('#f4f2ec', '#c41e24', '#1f6b3a', '#e0b830'), [c.main], 110);
      c.accent = distinct(rng, H('#e0b830', '#f4f2ec', '#c41e24', '#3a9a4a', '#5aa0e0'), [c.main, c.alt], 90);
      c.glow = pick(rng, H('#2a3248', '#3d5a8a', '#3a3d44', '#5a4030'));
      break;
    case 'pumpkin':
      c.main = wild ? randomHue(rng, 70, 50) : pick(rng, H('#e07018', '#d86a10', '#e88a20', '#e07a28'));
      c.alt = pick(rng, H('#1d1d22', '#2a1f3a', '#3a2a1a', '#1f2e22'));
      c.accent = pick(rng, H('#3a7a2a', '#4a8a2a', '#2f6a3a'));
      c.glow = wild ? pick(rng, [hsl(120, 90, 55), hsl(280, 90, 65), hsl(190, 90, 60), hsl(48, 100, 60)]) : pick(rng, H('#ffd040', '#ffe070', '#ffb830'));
      break;
    case 'halloweenWitch':
      c.main = wild ? randomHue(rng, 45, 18) : pick(rng, H('#17171c', '#17171c', '#2a1a3a', '#1f2a22'));
      c.alt = wild ? randomHue(rng, 70, 45) : pick(rng, H('#7a2ab0', '#e07018', '#2f9a4a', '#b82a2a', '#1aa0a0'));
      c.accent = pick(rng, H('#e0b830', '#c9ccd1'));
      c.glow = distinct(rng, H('#e07018', '#7a2ab0', '#2f9a4a', '#f4f2ec'), [c.alt], 80);
      break;
    case 'bunny':
      c.main = wild ? randomHue(rng, 60, 80) : pick(rng, PASTEL);
      c.alt = hex('#fbf8f2');
      c.accent = distinct(rng, H('#f08aa8', '#e8607e', '#f0a080'), [c.main], 60);
      c.glow = hex('#3a2a2a');
      break;
    case 'party':
      if (c.variant === 'suit') c.main = wild ? randomHue(rng, 40, 20) : pick(rng, H('#17171c', '#17171c', '#1d2a4a', '#4a1426', '#e8e4da'));
      else c.main = wild ? randomHue(rng, 75, 55) : pick(rng, H('#d4b04a', '#c9ccd1', '#e040a0', '#8a40e0', '#30b0e0'));
      c.alt = wild ? randomHue(rng, 85, 55) : distinct(rng, H('#e040a0', '#30b0e0', '#e0b830', '#40c070', '#e04040'), [c.main], 80);
      c.accent = distinct(rng, H('#c41e24', '#e0b830', '#17171c', '#f4f2ec', '#30b0e0'), [c.main], 100);
      c.glow = distinct(rng, H('#f4f2ec', '#e0b830', '#40c070', '#8a40e0'), [c.alt], 90);
      break;
    case 'football':
      c.main = team();
      c.alt = distinct(rng, H('#f4f2ec', '#e0b830', '#17171c', '#c9ccd1'), [c.main], 110);
      c.accent = distinct(rng, H('#f4f2ec', '#d4b04a', '#c9ccd1', '#e8e0c8'), [c.main], 90);
      c.glow = pick(rng, H('#c9ccd1', '#f4f2ec', '#3a3d44'));
      break;
    case 'baseball':
      c.main = team();
      c.alt = c.variant === 'home' ? hex('#f2f0ea') : pick(rng, H('#b8bcc2', '#a8acb4'));
      c.accent = distinct(rng, H('#c41e24', '#14284a', '#e0b830', '#f4f2ec'), [c.main, c.alt], 70);
      c.glow = LEATHER;
      break;
    case 'hockey':
      c.main = team();
      c.alt = distinct(rng, [...BRIGHT, hex('#e0b830')], [c.main], 110);
      c.accent = distinct(rng, H('#17171c', '#f4f2ec', '#5a3a22'), [c.main], 70);
      c.glow = pick(rng, H('#1d1d22', '#2a3248', '#3a3d44'));
      break;
    case 'boxer':
      c.main = wild ? randomHue(rng, 75, 45) : pick(rng, H('#c41e24', '#1d3a9a', '#e0b830', '#17171c', '#f4f2ec', '#1f8a3a'));
      c.alt = distinct(rng, H('#f4f2ec', '#e0b830', '#17171c', '#c41e24'), [c.main], 100);
      c.accent = distinct(rng, H('#c41e24', '#1d3a9a', '#e0b830', '#f4f2ec'), [c.main], 60);
      c.glow = pick(rng, [hex('#f4f2ec'), hex('#17171c'), c.main]);
      break;
    case 'tennis':
      c.main = rng() < 0.6 ? hex('#f6f6f2') : wild ? randomHue(rng, 50, 70) : pick(rng, PASTEL);
      c.alt = wild ? randomHue(rng, 60, 35) : pick(rng, H('#14284a', '#1f6b3a', '#7a1426', '#3a7ac8'));
      c.accent = wild ? randomHue(rng, 85, 55) : distinct(rng, H('#e04040', '#40c070', '#30b0e0', '#e0b830', '#e040a0'), [c.main], 80);
      c.glow = pick(rng, [hex('#f6f6f2'), hex('#f6f6f2'), c.alt]);
      break;
    case 'swimmer':
      c.main = team();
      c.alt = distinct(rng, H('#f4f2ec', '#e0b830', '#17171c', '#30b0e0'), [c.main], 90);
      c.accent = pick(rng, [hex('#f4f2ec'), hex('#e0b830'), c.main, hex('#e040a0')]);
      c.glow = pick(rng, H('#3a8ad0', '#d0a030', '#40c0b0', '#8a5ad0', '#2a2a33'));
      break;
    case 'karate':
      c.main = pick(rng, H('#f2f0ea', '#f2f0ea', '#f2f0ea', '#1d1d22', '#1d3a8a'));
      c.glow = distinct(rng, H('#e0c030', '#e07018', '#2f9a4a', '#2050c0', '#6b4a2a', '#17171c', '#c41e24', '#7a2ab0'), [c.main], 90);
      c.alt = distinct(rng, H('#c41e24', '#f4f2ec', '#17171c'), [c.main], 90);
      c.accent = scale(c.main, 0.82);
      break;
    case 'racer':
      c.main = team();
      c.alt = distinct(rng, [...BRIGHT, hex('#f4f2ec')], [c.main], 110);
      c.accent = distinct(rng, H('#e0b830', '#f4f2ec', '#17171c', '#30b0e0'), [c.main, c.alt], 70);
      c.glow = pick(rng, H('#1d1d22', '#2a3a5a', '#4a3a1a', '#3a2a4a'));
      break;
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

/** Kinds whose hat, hood or helmet hides all hair. */
const HAIRLESS: EventKind[] = ['pumpkin', 'bunny', 'football', 'swimmer', 'racer'];
/** Kinds that hide the whole face. */
const FACELESS: EventKind[] = ['pumpkin'];

/** Hair colors a costume always uses, even after a colors re-roll. */
export const EVENT_HAIR: Partial<Record<string, RGB>> = { santa: hex('#ecebe6') };

export function adaptEventHuman(rng: Rng, wild: boolean, kind: EventKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.hair && HAIRLESS.includes(kind)) h.hair.style = 'bald';
  if (parts.face) {
    h.face.accessory = 'none';
    if (['santa', 'elf', 'halloweenWitch', 'bunny', 'swimmer', 'football', 'racer'].includes(kind)) h.face.facialHair = 'none';
  }
  switch (kind) {
    case 'santa':
      if (parts.hair) {
        h.hair.style = pick(rng, ['short', 'sidePart', 'long']);
        h.hair.color = EVENT_HAIR.santa!;
      }
      if (parts.face) h.face.blush = true;
      break;
    case 'halloweenWitch':
      if (parts.skin && rng() < 0.3) h.skin = wild ? randomHue(rng, 35, 55) : pick(rng, H('#8ab06a', '#7aa860', '#9ab878'));
      if (parts.hair) {
        h.hair.style = pick(rng, ['long', 'long', 'bob', 'sidePart']);
        if (rng() < 0.6) h.hair.color = wild ? randomHue(rng, 70, 45) : pick(rng, H('#141418', '#b8401a', '#5a2a8a', '#e8e8e8', '#2a6a3a'));
      }
      break;
    case 'elf':
      if (parts.face) h.face.blush = rng() < 0.6;
      break;
  }
}

/** Re-roll buttons that visibly change something for this costume. */
export function eventRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  const k = c.kind as EventKind;
  if (k === 'racer' && c.flag) return ['outfit', 'colors'];
  const out: ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] = ['skin'];
  if (!HAIRLESS.includes(k) && k !== 'santa') out.push('hair');
  if (!FACELESS.includes(k)) out.push('face');
  out.push('outfit', 'colors');
  return out;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

/** 8x5 knitted motifs for the festive sweater: tree, snowflake, heart. */
const KNITS = [
  ['...##...', '..####..', '.######.', '########', '...##...'],
  ['.#.##.#.', '..####..', '########', '..####..', '.#.##.#.'],
  ['.##..##.', '########', '.######.', '..####..', '...##...'],
];

export function paintEventCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const skin: Paint = { c: h.skin, m: 'skin' };
  const { mot } = paintKit(paint, sd);
  const front34 = (p: Px) => p.face === 'front' && (p.x === 3 || p.x === 4);
  /** Left/right faces of a 4-wide limb, middle two columns: a side stripe. */
  const sideStripe = (p: Px) => (p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2);
  const jersey = (num: number, col: RGB, top = 3) => (p: Px) =>
    (p.face === 'front' && numberAt(num, p.x, p.y, top)) || (p.face === 'back' && numberAt(num, p.x, p.y, 2)) ? flat(col) : null;
  const num = c.pattern * 4 + (c.flag ? 2 : 0) + (c.flag2 ? 1 : 0) + 1 + (sd % 3) * 12;

  switch (c.kind as EventKind) {
    // ----- Holidays -----
    case 'santa': {
      const fur = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return flat(scale(alt, 0.93 + hash(x, y, sd) * 0.08));
      };
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 8) return front34(p) || (p.face === 'front' && (p.x === 2 || p.x === 5)) ? metal(p.x === 2 || p.x === 5 ? accent : scale(accent, 0.75)) : cloth(glow); // belt
        if (p.y >= 10 || front34(p)) return fur(B.body, p); // fur hem and front trim
        return cloth(main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return c.flag ? cloth(glow) : null; // mittens
          if (p.y === 9 && isSide(p)) return fur(a, p);
          return cloth(main);
        });
      }
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 8 ? leather(BOOT) : p.y === 7 ? leather(scale(BOOT, 2)) : cloth(main)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        // pompom on the top of the hat, over the back edge so it shows from above and behind
        const pom = (p.x === 3 || p.x === 4) && ((p.face === 'top' && p.y <= 1) || (p.face === 'back' && p.y === 0));
        if (pom) return fur(O.hat, p);
        if (p.face === 'top') return cloth(p.y <= 2 ? scale(main, 0.9) : main);
        if (p.y <= 1) return cloth(main);
        if (p.y === 2) return fur(O.hat, p); // brim
        if (p.face === 'back') return null;
        // beard and moustache (not on a female look)
        if (h.gender === 'female') return null;
        if (p.face === 'front') {
          if (p.y === 5 && p.x >= 1 && p.x <= 6) return fur(O.hat, p);
          if (p.y === 6) return p.x >= 3 && p.x <= 4 ? null : fur(O.hat, p);
          if (p.y === 7) return fur(O.hat, p);
          return null;
        }
        if ((p.face === 'right' || p.face === 'left') && p.fd <= 2 && p.y >= 4 + (p.fd === 2 ? 1 : 0)) return fur(O.hat, p);
        return null;
      }, false);
      break;
    }

    case 'elf': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 0 || (p.y === 1 && p.x % 2 === 0)) return cloth(alt); // zigzag collar
        if (p.y === 8) return front34(p) ? metal(accent) : leather(LEATHER); // belt
        if (p.y === 11 && p.x % 2 === 1) return cloth(alt); // zigzag hem
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? cloth(alt) : cloth(main)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return p.face === 'front' && p.y === 10 && (p.x === 1 || p.x === 2) ? metal(accent) : cloth(scale(main, 0.7)); // shoes with bells
          return cloth((p.y >> 1) % 2 ? alt : glow); // striped stockings
        });
      }
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 1 ? cloth(p.y === 1 && p.x % 2 === 0 ? alt : main) : null), false); // tunic skirt
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top' || p.y <= 1) return cloth(main);
        if (p.y === 2) return cloth(alt); // band
        if (p.face === 'back') {
          if (p.y === 3 && p.x >= 2 && p.x <= 5) return cloth(main);
          if (p.y === 4 && p.x >= 3 && p.x <= 5) return cloth(scale(main, 0.9));
          if (p.y === 5 && (p.x === 4 || p.x === 5)) return cloth(scale(main, 0.85));
          if (p.y === 6 && (p.x === 4 || p.x === 5)) return metal(accent); // bell
          return null;
        }
        if (p.face === 'right' || p.face === 'left') {
          if (p.y === 3 && p.fd === 5) return skin; // pointed ear tips
          if (p.y === 4 && (p.fd === 3 || p.fd === 4)) return skin;
        }
        return null;
      }, false);
      break;
    }

    case 'sweater': {
      const knit = (b: Box, p: Px, col: RGB): Paint => {
        const [x, y] = at(b, p);
        return cloth(scale(col, (x + (y >> 1)) % 2 ? 0.94 : 1.02));
      };
      const zig = (p: Px) => (p.x + p.y) % 2 === 0;
      paint(B.body, (p) => {
        if (!isSide(p)) return knit(B.body, p, main);
        if (p.y === 0 || p.y >= 10) return knit(B.body, p, p.x % 2 ? scale(alt, 0.9) : alt); // ribbed collar and hem
        if (p.y === 1 || p.y === 9) return knit(B.body, p, zig(p) ? alt : main);
        if (p.face === 'front' && p.y >= 3 && p.y <= 7) return KNITS[c.pattern][p.y - 3][p.x] === '#' ? knit(B.body, p, accent) : knit(B.body, p, main);
        if (p.face !== 'front' && p.y === 5 && (p.x + (p.face === 'back' ? 0 : 1)) % 3 === 1) return knit(B.body, p, accent); // snow dots
        return knit(B.body, p, main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.y >= 10 && p.face !== 'top') return null;
          if (p.y === 9 && isSide(p)) return knit(a, p, alt); // cuffs
          if ((p.y === 2 || p.y === 6) && isSide(p)) return knit(a, p, zig(p) ? alt : main);
          return knit(a, p, main);
        });
      }
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? leather(scale(LEATHER, 0.8)) : mot(l, p, glow, 0.07)));
      if (c.flag) {
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return (p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4) ? flat(WHITE) : cloth(p.y % 2 ? alt : main); // beanie with pompom
          if (p.y === 1) return cloth(alt);
          if (p.y <= 2) return cloth(p.y === 2 && p.x % 2 ? scale(main, 0.85) : main);
          return null;
        }, false);
      }
      break;
    }

    case 'pumpkin': {
      const rind = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        const rib = p.face === 'top' || p.face === 'bottom' ? 1 : mx(p.x) === 0 || mx(p.x) === 3 ? 0.82 : 1;
        return flat(scale(mottle(main, x, y, sd, 0.05), rib));
      };
      const carved = (p: Px): boolean => {
        const { x, y } = p;
        const m = mx(x);
        const eye = c.pattern === 0 ? (y === 2 && m === 2) || (y === 3 && (m === 1 || m === 2)) // triangles
          : c.pattern === 1 ? (y === 2 || y === 3) && (m === 1 || m === 2) // round
          : (y === 2 && m === 1) || (y === 3 && (m === 1 || m === 2)); // angry
        if (eye) return true;
        if (y === 4 && (x === 3 || x === 4)) return c.pattern !== 1; // nose
        if (y === 5) return x >= 1 && x <= 6 && x !== 3; // mouth with teeth
        if (y === 6) return x >= 2 && x <= 5 && x !== 4;
        return false;
      };
      paint(B.head, (p) => {
        if (p.face === 'front' && carved(p)) return flat(p.y >= 5 ? scale(glow, 0.85) : glow);
        return rind(B.head, p);
      });
      paint(O.hat, (p) => {
        if (p.face !== 'top') return null;
        if ((p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4)) return flat(hex('#5a4a2a')); // stem
        if ((p.x === 5 && p.y === 3) || (p.x === 6 && p.y === 2)) return flat(accent); // curly vine
        return null;
      }, false);
      paint(B.body, (p) => {
        if (p.face === 'front' && p.y <= 1 && (p.x + p.y) % 2 === 0) return flat(accent); // leafy collar
        if (isSide(p) && p.y <= 0) return flat(accent);
        return mot(B.body, p, alt, 0.05);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? flat(accent) : mot(a, p, alt, 0.05)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y === 11) return leather(BOOT);
          if (p.y >= 6) return cloth(p.y % 2 ? NEAR_BLACK : main); // striped socks
          return mot(l, p, scale(alt, 0.8), 0.05);
        });
      }
      break;
    }

    case 'halloweenWitch': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y >= 1 && p.y <= 7) return cloth((p.x + p.y) % 2 ? glow : main); // lacing
        if (p.y === 8) return front34(p) ? metal(accent) : cloth(alt); // sash
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? cloth(scale(main, 1.5)) : cloth(main)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 10 && p.face === 'front' && (p.x === 1 || p.x === 2) ? accent : BOOT); // boots with buckles
          if (p.y <= 4) return cloth(p.y === 4 ? alt : main); // skirt
          return cloth(p.y % 2 ? glow : NEAR_BLACK); // striped stockings
        });
      }
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 3 ? cloth(scale(main, 1.15)) : null), false); // skirt flare
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') {
          const d = Math.max(Math.abs(p.x - 3.5), Math.abs(p.y - 3.5));
          return cloth(d < 1 ? scale(main, 1.5) : d < 2 ? scale(main, 1.25) : main); // pointed crown seen from above
        }
        if (p.y <= 1) return cloth(p.y === 0 && p.face === 'front' && p.x >= 2 && p.x <= 5 ? scale(main, 1.2) : main);
        if (p.y === 2) return front34(p) ? metal(accent) : cloth(alt); // band and buckle
        if (p.y === 3) return cloth(scale(main, 0.85)); // wide brim
        return null;
      }, false);
      break;
    }

    case 'bunny': {
      paint(B.body, (p) => {
        if (p.face === 'front' && p.x >= 2 && p.x <= 5 && p.y >= 2 && p.y <= 10) return cloth(alt); // belly
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(alt) : cloth(main))); // paws
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom') return cloth(alt);
          if (p.y >= 10) return p.face === 'front' && p.y === 11 && (p.x === 1 || p.x === 2) ? cloth(accent) : cloth(alt); // big feet
          return cloth(main);
        });
      }
      paint(O.jacket, (p) => (p.face === 'back' && (p.x === 3 || p.x === 4) && (p.y === 9 || p.y === 10) ? flat(WHITE) : null), false); // tail
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') {
          const ear = p.x === 1 || p.x === 2 || p.x === 5 || p.x === 6;
          if (ear && p.y >= 2) return p.x === 2 || p.x === 5 ? cloth(accent) : cloth(scale(main, 1.08)); // ears folded back
          return cloth(main);
        }
        if (p.face === 'front') {
          if (p.y === 5 && (p.x === 3 || p.x === 4)) return flat(accent); // nose
          return p.y <= 1 || p.x === 0 || p.x === 7 ? cloth(main) : null; // hood rim
        }
        return cloth(main);
      }, false);
      break;
    }

    case 'party': {
      const confetti = [alt, accent, glow, hex('#40c070'), hex('#e0b830')];
      if (c.variant === 'suit') {
        paint(B.body, (p) => {
          if (!isSide(p)) return cloth(main);
          if (p.face === 'front') {
            if (p.y === 0 && p.x >= 2 && p.x <= 5) return cloth(p.x === 2 || p.x === 5 ? accent : scale(accent, 0.8)); // bow tie
            if (front34(p) && p.y <= 8) return p.x === 3 && p.y % 2 === 0 && p.y >= 2 ? flat(BOOT) : cloth(WHITE); // shirt and studs
            if ((p.x === 2 || p.x === 5) && p.y <= 5) return cloth(scale(main, main[0] > 150 ? 0.85 : 1.6)); // satin lapels
          }
          return cloth(main);
        });
        for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? cloth(WHITE) : cloth(main)));
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? metal(NEAR_BLACK) : sideStripe(p) && p.x === 1 ? cloth(scale(main, 0.7)) : cloth(main)));
      } else {
        const sequin = (b: Box, p: Px): Paint => {
          const [x, y] = at(b, p);
          if (hash(x, y, sd + 5) < 0.14) return flat(mix(main, WHITE, 0.6));
          return metal(scale(main, (x + y) % 2 ? 0.9 : 1.05));
        };
        paint(B.body, (p) => (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5 ? skin : sequin(B.body, p)));
        for (const a of arms) paint(a, (p) => (p.y <= 1 || p.face === 'top' ? sequin(a, p) : p.y === 9 && isSide(p) ? metal(accent) : skin));
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? metal(accent) : p.y <= 3 || p.face === 'top' ? sequin(l, p) : skin));
      }
      paint(O.jacket, (p) => {
        const [x, y] = at(O.jacket, p);
        const r = hash(x, y, sd + 9);
        return isSide(p) && r < 0.07 ? flat(confetti[Math.floor(r * 70) % confetti.length]) : null;
      }, false);
      paint(O.hat, (p) => {
        // a striped party hat sitting on top, and a party horn
        if (p.face === 'top') return p.x >= 1 && p.x <= 6 && p.y >= 1 && p.y <= 6 ? cloth((p.x + p.y) % 3 === 0 ? glow : alt) : null;
        if (p.face === 'front') {
          if ((p.y === 0 && (p.x === 3 || p.x === 4)) || (p.y === 1 && p.x >= 2 && p.x <= 5)) return cloth((p.x + p.y) % 3 === 0 ? glow : alt);
          if (c.flag && p.y === 6 && (p.x === 3 || p.x === 4)) return flat(p.x === 3 ? accent : glow);
          return null;
        }
        if ((p.face === 'right' || p.face === 'left') && ((p.y === 0 && (p.fd === 3 || p.fd === 4)) || (p.y === 1 && p.fd >= 2 && p.fd <= 5))) return cloth((p.fd + p.y) % 3 === 0 ? glow : alt);
        return null;
      }, false);
      break;
    }

    // ----- Sports -----
    case 'football': {
      const number = jersey(num, alt);
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 11) return cloth(accent); // pants
        return number(p) ?? cloth(p.y === 10 ? scale(main, 0.85) : main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'top' || p.y <= 1) return cloth(main);
          if (p.y === 2 && isSide(p)) return cloth(alt);
          if (p.y >= 10 && c.flag) return cloth(alt); // gloves
          return skin;
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return leather(BOOT); // cleats
          if (p.y >= 7) return cloth(main); // socks
          return cloth(sideStripe(p) ? main : accent);
        });
      }
      // shoulder pads
      paint(O.jacket, (p) => (p.face === 'top' || (isSide(p) && p.y <= 1) ? cloth(scale(main, 1.08)) : null), false);
      for (const s of [O.rightSleeve, O.leftSleeve]) paint(s, (p) => (p.face === 'top' || (isSide(p) && p.y <= 1) ? cloth(scale(main, 1.08)) : null), false);
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return metal(p.x === 3 || p.x === 4 ? alt : main); // stripe
        if (p.face === 'front') {
          const cage = (p.y === 5 && p.x >= 1 && p.x <= 6) || (p.y === 7 && p.x >= 2 && p.x <= 5) || ((p.x === 2 || p.x === 5) && p.y >= 5 && p.y <= 7);
          if (cage) return metal(glow);
          return p.y <= 2 || ((p.x === 0 || p.x === 7) && p.y <= 6) ? metal(main) : null;
        }
        if (p.face === 'back') return p.y <= 6 ? metal(p.x === 3 || p.x === 4 ? alt : main) : null;
        if (p.y === 4 && p.fd === 3) return flat(scale(main, 0.45)); // ear hole
        if (p.y >= 2 && p.y <= 3 && p.fd >= 3 && p.fd <= 5) return metal(alt); // decal
        return p.y <= 6 ? metal(main) : null;
      }, false);
      break;
    }

    case 'baseball': {
      const shirt = alt;
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(shirt);
        if (p.y === 11) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(hex('#c9ccd1')) : cloth(NEAR_BLACK); // belt
        if (p.y === 0) return cloth(main); // collar piping
        if (p.face === 'back' && numberAt(num, p.x, p.y, 2)) return flat(main);
        if (p.face === 'front') {
          if (p.x === 4) return cloth(main); // placket piping
          if (p.y === 3 && p.x >= 1 && p.x <= 6 && p.x !== 4) return flat((p.x % 2 ? main : accent)); // team script
        }
        if (c.flag && p.x % 3 === 1) return cloth(mix(shirt, main, 0.35)); // pinstripes
        return cloth(shirt);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'top' || p.y <= 2) return cloth(p.y === 2 && isSide(p) ? main : shirt);
          if (p.y >= 10) return a === B.leftArm && c.flag2 ? cloth(p.y === 10 ? scale(glow, 1.2) : glow) : null; // glove
          if (a === B.leftArm && c.flag2 && p.y >= 8) return cloth(glow);
          return cloth(main); // undershirt
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y === 11) return leather(BOOT);
          if (p.y >= 7) return cloth(main); // socks
          return cloth(sideStripe(p) && p.x === 1 ? main : shirt);
        });
      }
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth((p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4) ? scale(main, 0.8) : main);
        if (p.y <= 1) return p.face === 'front' && p.y === 1 && (p.x === 3 || p.x === 4) ? flat(accent) : cloth(main);
        if (p.face === 'front' && p.y === 2) return cloth(scale(main, 0.75)); // bill
        return null;
      }, false);
      break;
    }

    case 'hockey': {
      const number = jersey(num, alt);
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 8 || p.y === 10) return cloth(alt);
        if (p.y === 9) return cloth(WHITE);
        if (p.y <= 1) return cloth(p.face === 'front' && p.y === 0 && p.x >= 3 && p.x <= 4 ? WHITE : scale(main, 0.85)); // yoke
        return number(p) ?? cloth(main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'bottom' || p.y >= 8) return cloth(p.y === 8 ? scale(accent, 1.3) : accent); // big gloves
          if (p.y === 5) return cloth(alt);
          if (p.y === 6) return cloth(WHITE);
          return cloth(main);
        });
      }
      for (const s of [O.rightSleeve, O.leftSleeve]) paint(s, (p) => (isSide(p) && p.y >= 9 ? cloth(accent) : null), false);
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y === 11) return metal(hex('#c9ccd1')); // blades
          if (p.y === 10) return leather(BOOT); // skates
          if (p.y <= 4) return cloth(glow); // padded shorts
          return cloth(p.y === 7 ? alt : main); // socks
        });
      }
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return metal(main);
        if (p.face === 'front') {
          if (c.flag && p.y === 3 && p.x >= 1 && p.x <= 6) return flat(mix(glow, WHITE, 0.55)); // visor
          return p.y <= 2 ? metal(main) : null;
        }
        if (p.y <= 3 || (p.face === 'back' && p.y <= 4)) return metal(main);
        if ((p.face === 'right' || p.face === 'left') && p.y >= 4 && p.y <= 6 && p.fd === 2) return flat(NEAR_BLACK); // chin strap
        return null;
      }, false);
      break;
    }

    case 'boxer': {
      paint(B.body, (p) => {
        if (p.y === 10 && isSide(p)) return cloth(alt); // waistband
        if (p.y === 11 || p.face === 'bottom') return cloth(main);
        if (h.gender === 'female' && isSide(p) && p.y >= 1 && p.y <= 5) return cloth(p.y === 5 ? alt : main); // sports top
        return skin;
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'bottom' || p.y >= 8) return cloth(accent); // gloves
          if (p.y === 7 && isSide(p)) return cloth(WHITE); // tape
          return skin;
        });
      }
      for (const s of [O.rightSleeve, O.leftSleeve]) paint(s, (p) => (p.face !== 'top' && p.y >= 8 ? cloth(scale(accent, 1.08)) : null), false);
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 7) {
            if (p.face === 'front' && p.y >= 8 && p.y <= 10 && (p.x === 1 || p.x === 2)) return cloth((p.x + p.y) % 2 ? WHITE : scale(glow, 0.8)); // laces
            return cloth(glow); // boots
          }
          if (p.y <= 4 || p.face === 'top') return cloth(sideStripe(p) ? alt : main); // trunks
          return skin;
        });
      }
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 3 ? cloth(p.y === 3 ? alt : main) : null), false);
      if (c.flag) {
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return cloth(main);
          if (p.face === 'front') return p.y <= 1 || ((p.x === 0 || p.x === 7) && p.y <= 6) || (p.y >= 5 && p.y <= 6 && (p.x === 1 || p.x === 6)) ? cloth(main) : null;
          if (p.face === 'back') return p.y <= 6 ? cloth(p.y === 3 && p.x >= 3 && p.x <= 4 ? alt : main) : null;
          return p.y <= 6 ? cloth(main) : null;
        }, false);
      }
      break;
    }

    case 'tennis': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 0) return cloth(alt); // collar
        if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y <= 2) return p.x === 3 && p.y === 2 ? flat(alt) : cloth(scale(main, 0.92)); // placket
        if (p.face === 'front' && p.x === 6 && p.y === 2) return flat(accent); // logo
        if (p.y >= 10) return cloth(glow); // shorts
        if ((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2)) return cloth(accent); // side panel
        return cloth(main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'top' || p.y <= 2) return cloth(p.y === 2 && isSide(p) ? alt : main);
          if (p.y === 8 && isSide(p)) return cloth(accent); // wristband
          return skin;
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom') return cloth(WHITE);
          if (p.y >= 10) return cloth(p.y === 10 && sideStripe(p) ? accent : WHITE); // sneakers
          if (p.y >= 8) return cloth(p.y === 8 ? accent : WHITE); // socks
          if (p.y <= 3 || p.face === 'top') return cloth(glow); // shorts
          return skin;
        });
      }
      if (c.flag) paint(O.hat, (p) => (isSide(p) && p.y === 2 ? cloth(accent) : null), false); // headband
      else {
        paint(O.hat, (p) => {
          if (p.face === 'front') return p.y === 1 ? cloth(alt) : p.y === 2 ? cloth(scale(alt, 0.75)) : null; // visor
          return isSide(p) && p.y === 1 ? cloth(alt) : null;
        }, false);
      }
      break;
    }

    case 'swimmer': {
      if (c.variant === 'trunks') {
        paint(B.body, (p) => (p.face === 'bottom' || p.y === 11 ? cloth(main) : p.y === 10 && isSide(p) ? cloth(alt) : skin));
        for (const l of legs) paint(l, (p) => (p.face === 'top' || p.y <= 3 ? cloth(sideStripe(p) && p.x === 1 ? alt : main) : skin));
      } else {
        paint(B.body, (p) => {
          if (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return skin;
          if (p.face === 'back' && p.y >= 1 && p.y <= 5 && p.x >= 2 && p.x <= 5) return skin; // racer back
          if ((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2)) return cloth(alt);
          if (p.face === 'front' && (p.x === 1 || p.x === 6) && p.y >= 2) return cloth(alt);
          return cloth(main);
        });
        for (const l of legs) paint(l, (p) => (p.face === 'top' || p.y <= 1 ? cloth(main) : skin));
      }
      for (const a of arms) paint(a, () => skin);
      const gy = c.flag ? 4 : 1; // goggles on the eyes or up on the cap
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'front') {
          const m = mx(p.x);
          if (p.y === gy) return m === 1 || m === 2 ? flat(m === 1 ? mix(glow, WHITE, 0.35) : glow) : flat(accent);
          return p.y <= 2 ? cloth(main) : null;
        }
        if (p.face === 'top') return cloth(main);
        if (p.y === gy) return flat(accent); // strap
        return p.y <= 3 || (p.face === 'back' && p.y <= 5) ? cloth(main) : null;
      }, false);
      break;
    }

    case 'karate': {
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if ((p.y === 0 && p.x >= 2 && p.x <= 5) || (p.y === 1 && p.x >= 3 && p.x <= 4)) return skin; // open collar
          if (p.y === 8) return cloth(p.x === 3 || p.x === 4 ? scale(glow, 0.8) : glow); // belt and knot
          if ((p.y === 9 && (p.x === 3 || p.x === 4)) || (p.y === 10 && (p.x === 2 || p.x === 5))) return cloth(glow); // belt ends
          if (p.y >= 1 && p.y <= 6 && p.x === p.y + 1) return cloth(accent); // crossed lapel
        }
        if (isSide(p) && p.y === 8) return cloth(glow);
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'top' || p.y <= 6 ? cloth(p.y === 6 && isSide(p) ? accent : main) : skin));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? skin : cloth(p.y === 8 && isSide(p) ? accent : main))); // bare feet
      if (c.flag) paint(O.hat, (p) => (isSide(p) && p.y === 2 ? cloth(alt) : p.face === 'back' && (p.y === 3 || p.y === 4) && (p.x === 3 || p.x === 4 + (p.y - 3)) ? cloth(alt) : null), false);
      break;
    }

    case 'racer': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 0) return leather(BOOT); // collar
        if (p.face === 'front' || p.face === 'back') {
          if (c.pattern === 0 ? p.x === 3 || p.x === 4 : c.pattern === 1 ? p.x === 2 || p.x === 5 : p.y === 5 || p.y === 6) return cloth(alt); // stripes
          if (p.face === 'front' && p.y >= 2 && p.y <= 3 && (p.x === 0 || p.x === 1)) return flat(accent); // sponsor patches
          if (p.face === 'front' && p.y === 9 && p.x >= 5 && p.x <= 6) return flat(WHITE);
        }
        if ((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2)) return cloth(alt);
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(p.y === 9 ? accent : NEAR_BLACK) : sideStripe(p) ? cloth(alt) : cloth(main)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? leather(BOOT) : sideStripe(p) ? cloth(alt) : cloth(main)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return metal(p.x === 3 || p.x === 4 ? alt : main);
        if (p.face === 'front') {
          const opening = p.y >= 3 && p.y <= 5 && p.x >= 1 && p.x <= 6;
          if (opening) return c.flag ? flat(p.y === 3 && p.x <= 2 ? mix(glow, WHITE, 0.4) : glow) : null; // visor down / face showing
          if (!c.flag && p.y === 2 && p.x >= 1 && p.x <= 6) return flat(glow); // visor up
          return metal(p.y >= 6 && (p.x === 3 || p.x === 4) ? alt : main);
        }
        if (p.face === 'back') return metal(p.x === 3 || p.x === 4 ? alt : main);
        return metal(p.y === 4 && p.fd >= 1 && p.fd <= 6 ? alt : main);
      }, false);
      break;
    }
  }
}
