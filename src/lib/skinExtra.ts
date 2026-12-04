/**
 * More costume themes: food costumes, animal onesies, historical outfits and extra jobs.
 * Painted over a normal human skin like the other costumes (see skinPop.ts for the dispatch).
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, WHITE,
  hash, hex, mix, mottle, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BOOT, H, LEATHER, at, cloth, distinct, flat, isSide, leather, metal, mx, paintKit, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';

export type ExtraKind =
  | 'hotDog' | 'pizza' | 'banana' | 'burger'
  | 'dinoOnesie' | 'sharkOnesie' | 'catOnesie' | 'pandaOnesie' | 'unicornOnesie'
  | 'roman' | 'pharaoh' | 'caveman' | 'aviator'
  | 'police' | 'farmer' | 'pilot' | 'mechanic';

export const FOOD_KINDS: ExtraKind[] = ['hotDog', 'pizza', 'banana', 'burger'];
export const ONESIE_KINDS: ExtraKind[] = ['dinoOnesie', 'sharkOnesie', 'catOnesie', 'pandaOnesie', 'unicornOnesie'];
export const HISTORY_KINDS: ExtraKind[] = ['roman', 'pharaoh', 'caveman', 'aviator'];
export const EXTRA_JOB_KINDS: ExtraKind[] = ['police', 'farmer', 'pilot', 'mechanic'];
export const EXTRA_KINDS: ExtraKind[] = [...FOOD_KINDS, ...ONESIE_KINDS, ...HISTORY_KINDS, ...EXTRA_JOB_KINDS];
export const isExtraKind = (k: string): k is ExtraKind => (EXTRA_KINDS as string[]).includes(k);

export const EXTRA_LABELS: Record<ExtraKind, string> = {
  hotDog: 'Hot dog', pizza: 'Pizza slice', banana: 'Banana', burger: 'Burger',
  dinoOnesie: 'Dino onesie', sharkOnesie: 'Shark onesie', catOnesie: 'Cat onesie', pandaOnesie: 'Panda onesie', unicornOnesie: 'Unicorn onesie',
  roman: 'Roman soldier', pharaoh: 'Pharaoh', caveman: 'Cave dweller', aviator: 'Old-time aviator',
  police: 'Police officer', farmer: 'Farmer', pilot: 'Airline pilot', mechanic: 'Mechanic',
};

export const EXTRA_VARIANTS: Record<ExtraKind, Record<string, number>> = {
  hotDog: { hotDog: 1 }, pizza: { pizza: 1 }, banana: { banana: 1 }, burger: { burger: 1 },
  dinoOnesie: { dino: 1 }, sharkOnesie: { shark: 1 }, catOnesie: { cat: 1 }, pandaOnesie: { panda: 1 }, unicornOnesie: { unicorn: 1 },
  roman: { roman: 1 }, pharaoh: { pharaoh: 1 }, caveman: { caveman: 1 }, aviator: { aviator: 1 },
  police: { police: 1 }, farmer: { farmer: 1 }, pilot: { shirt: 50, jacket: 50 }, mechanic: { mechanic: 1 },
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

/** Plain shirts worn under food costumes. */
const SHIRTS = H('#f2f0ea', '#2a2a30', '#3a5a8a', '#8a2a2a', '#3a6a3a', '#5a5f69');

export function genExtraColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  const shirt = () => (wild ? randomHue(rng, 45, 40) : pick(rng, SHIRTS));
  switch (c.kind as ExtraKind) {
    case 'hotDog':
      c.main = pick(rng, H('#d8a050', '#e0b060', '#c89040'));
      c.alt = pick(rng, H('#b0402a', '#a8382a', '#c0503a'));
      c.accent = pick(rng, H('#f0c820', '#f0c820', '#c41e24', '#3a8a2a'));
      c.glow = shirt();
      break;
    case 'pizza':
      c.main = pick(rng, H('#d89848', '#c88838', '#e0a858'));
      c.alt = pick(rng, H('#f0c040', '#f4d060', '#f0b830'));
      c.accent = pick(rng, H('#b02a20', '#a02020', '#c03a28'));
      c.glow = shirt();
      break;
    case 'banana':
      c.main = wild ? randomHue(rng, 80, 55) : pick(rng, H('#f0d040', '#f4d84a', '#e8c830'));
      c.alt = hex('#5a4a2a');
      c.accent = hex('#6a4a22');
      c.glow = shirt();
      break;
    case 'burger':
      c.main = pick(rng, H('#d08a3a', '#c87e30', '#d89848'));
      c.alt = pick(rng, H('#6a3a22', '#5a3020', '#7a4428'));
      c.accent = pick(rng, H('#f0c020', '#f0c020', '#e8e0c0'));
      c.glow = shirt();
      break;
    case 'dinoOnesie':
      c.main = wild ? randomHue(rng, 50, 45) : pick(rng, H('#4a9a3a', '#3a8a5a', '#6aa83a', '#3a7a8a', '#8a5ab0'));
      c.alt = mix(c.main, hex('#f0e8a0'), 0.55);
      c.accent = distinct(rng, H('#f0a020', '#e0d030', '#e05030', '#40c0d0'), [c.main], 90);
      c.glow = WHITE;
      break;
    case 'sharkOnesie':
      c.main = wild ? randomHue(rng, 35, 50) : pick(rng, H('#6a7e94', '#5a6a7a', '#7a8a9a', '#4a6a8a'));
      c.alt = hex('#eeeef0');
      c.accent = scale(c.main, 0.75);
      c.glow = hex('#c04050');
      break;
    case 'catOnesie':
      c.main = wild ? randomHue(rng, 45, 55) : pick(rng, H('#e08a3a', '#8a8a90', '#2a2a30', '#ecebe6', '#7a5a3a'));
      c.alt = hex('#f0a0b0');
      c.accent = mix(c.main, WHITE, 0.55);
      c.glow = scale(c.main, c.main[0] < 60 ? 1.8 : 0.72);
      break;
    case 'pandaOnesie':
      c.main = hex('#f2f0ea');
      c.alt = hex('#1d1d22');
      c.accent = hex('#f0a0b0');
      c.glow = hex('#2a2a30');
      break;
    case 'unicornOnesie':
      c.main = wild ? randomHue(rng, 55, 82) : pick(rng, H('#f4f0f6', '#f4d4e4', '#e0d4f4', '#d4ecf4'));
      c.alt = mix(c.main, WHITE, 0.5);
      c.accent = hex('#e8c040');
      c.glow = pick(rng, H('#e070b0', '#9070e0', '#50b0e0'));
      break;
    case 'roman':
      c.main = wild ? randomHue(rng, 60, 38) : pick(rng, H('#a8202a', '#a8202a', '#8a1a3a', '#c0402a'));
      c.alt = pick(rng, H('#b8bcc4', '#a8acb4', '#c8a050'));
      c.accent = hex('#d4b04a');
      c.glow = LEATHER;
      break;
    case 'pharaoh':
      c.main = pick(rng, H('#1d3a8a', '#1d3a8a', '#2a6a8a', '#8a2020'));
      c.alt = hex('#f2eedf');
      c.accent = pick(rng, H('#d4b04a', '#e0bc50'));
      c.glow = pick(rng, H('#b8402a', '#2a8a7a', '#c0402a'));
      break;
    case 'caveman':
      c.main = pick(rng, H('#c09050', '#b08048', '#a87a58', '#9a8a7a', '#d0a860'));
      c.alt = scale(c.main, 0.45);
      c.accent = hex('#ece4d2');
      c.glow = scale(c.main, 0.75);
      break;
    case 'aviator':
      c.main = pick(rng, H('#6a4428', '#5a3a22', '#7a5030', '#4a3424'));
      c.alt = hex('#ece4d0');
      c.accent = pick(rng, [WHITE, WHITE, hex('#c41e24'), hex('#e8d8a8')]);
      c.glow = pick(rng, H('#e0a030', '#80c0a0', '#c0d0e0'));
      break;
    case 'police':
      c.main = pick(rng, H('#1d2a4a', '#24304f', '#a8c0e0', '#c8d4e4'));
      c.alt = hex('#1d2440');
      c.accent = pick(rng, H('#d4b04a', '#c9ccd1'));
      c.glow = hex('#1d1d22');
      break;
    case 'farmer':
      c.main = pick(rng, H('#3d5a8a', '#3d5a8a', '#5a4a3a', '#4a5a3a'));
      c.alt = wild ? randomHue(rng, 60, 40) : pick(rng, H('#b82a2a', '#2a6a3a', '#2f5a9a', '#c08a2a'));
      c.accent = pick(rng, H('#d8c070', '#e0cc80', '#c8b060'));
      c.glow = pick(rng, [LEATHER, hex('#2a5a2a'), hex('#3a3a40')]);
      break;
    case 'pilot':
      c.main = pick(rng, H('#1d2440', '#1d1d22', '#2a2f3a'));
      c.alt = hex('#f6f6f2');
      c.accent = pick(rng, H('#d4b04a', '#c9ccd1'));
      c.glow = pick(rng, H('#1d1d22', '#1d2440', '#6a1a2a'));
      break;
    case 'mechanic':
      c.main = wild ? randomHue(rng, 45, 40) : pick(rng, H('#2f4f8a', '#4a5560', '#d06a20', '#3a5a3a', '#1d2440', '#8a2a2a'));
      c.alt = distinct(rng, H('#c41e24', '#e0b830', '#f0f0ea'), [c.main], 80);
      c.accent = hex('#f4f4f0');
      c.glow = distinct(rng, H('#d06a20', '#e0b830', '#c41e24', '#2f6db5', '#1d1d22'), [c.main], 80);
      break;
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

/** Kinds whose hood, headdress or cap hides all hair. */
const HAIRLESS: ExtraKind[] = ['hotDog', 'banana', 'burger', ...ONESIE_KINDS, 'pharaoh', 'aviator'];

export function adaptExtraHuman(rng: Rng, wild: boolean, kind: ExtraKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.hair && HAIRLESS.includes(kind)) h.hair.style = 'bald';
  if (parts.face) {
    h.face.accessory = kind === 'police' && rng() < 0.3 ? 'sunglasses' : 'none';
    if (['pharaoh', 'aviator', 'pilot', ...ONESIE_KINDS].includes(kind)) h.face.facialHair = 'none';
    if (kind === 'roman') h.face.facialHair = rng() < 0.5 ? 'stubble' : 'none';
    if (kind === 'caveman') h.face.facialHair = rng() < 0.75 ? 'beard' : 'stubble';
  }
  if (kind === 'caveman' && parts.hair) {
    h.hair.style = pick(rng, ['long', 'spiky', 'long', 'mohawk']);
    if (rng() < 0.6) h.hair.color = wild ? randomHue(rng, 50, 30) : pick(rng, H('#2a1a12', '#4a2a1a', '#7a3a1a', '#1d1a18'));
  }
}

/** Re-roll buttons that visibly change something for this costume. */
export function extraRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  const k = c.kind as ExtraKind;
  return HAIRLESS.includes(k) ? ['skin', 'face', 'outfit', 'colors'] : ['skin', 'hair', 'face', 'outfit', 'colors'];
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const JEANS = hex('#2f3f60');

export function paintExtraCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const skin: Paint = { c: h.skin, m: 'skin' };
  const { mot, plaid, hat } = paintKit(paint, sd);
  const front34 = (p: Px) => p.face === 'front' && (p.x === 3 || p.x === 4);
  const sideMid = (p: Px) => (p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2);

  /** A plain long-sleeved shirt, trousers and shoes (worn under food costumes). */
  const plainLimbs = (shirt: RGB, pants = JEANS, shoes: RGB = hex('#3a3a40')) => {
    for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : cloth(p.y === 9 && isSide(p) ? scale(shirt, 0.85) : shirt)));
    for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(shoes) : mot(l, p, pants, 0.06)));
  };
  /** A hood that frames the face: rim on the front, everything else covered. */
  const hood = (col: (p: Px) => Paint, front?: (p: Px) => Paint | null) =>
    paint(O.hat, (p) => {
      if (p.face === 'bottom') return null;
      if (p.face === 'front') {
        const f = front?.(p);
        if (f !== undefined && f !== null) return f;
        return p.y <= 1 || p.x === 0 || p.x === 7 ? col(p) : null;
      }
      return col(p);
    }, false);

  /** A full animal onesie: hood, suit, belly patch and tail. */
  const onesie = (o: {
    suit?: (b: Box, p: Px) => Paint | null;
    belly?: RGB | null;
    hoodTop?: (p: Px) => Paint | null;
    hoodFront?: (p: Px) => Paint | null;
    hoodSide?: (p: Px) => Paint | null;
    feet?: RGB;
    tail?: (p: Px) => Paint | null;
  }) => {
    const suit = (b: Box, p: Px): Paint => o.suit?.(b, p) ?? cloth(main);
    paint(B.body, (p) => {
      if (o.belly && p.face === 'front' && p.x >= 2 && p.x <= 5 && p.y >= 2 && p.y <= 10) return cloth(o.belly);
      return suit(B.body, p);
    });
    for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : suit(a, p)));
    for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(o.feet ?? scale(main, 0.85)) : suit(l, p)));
    hood((p) => (p.face === 'top' ? o.hoodTop?.(p) : isSide(p) && p.face !== 'front' ? o.hoodSide?.(p) : null) ?? cloth(main), o.hoodFront);
    if (o.tail) paint(O.jacket, (p) => (p.face === 'back' ? o.tail!(p) : null), false);
  };

  switch (c.kind as ExtraKind) {
    // ----- Food -----
    case 'hotDog': {
      const bun = (b: Box, p: Px) => mot(b, p, main, 0.05);
      const zig = [0, 1, 2, 3, 2, 1];
      paint(B.body, (p) => {
        if (p.face === 'front' && p.x >= 2 && p.x <= 5) return p.x - 2 === zig[p.y % 6] ? flat(accent) : mot(B.body, p, alt, 0.05); // sausage + squiggle
        return bun(B.body, p);
      });
      plainLimbs(glow);
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 2 ? bun(o, p) : null), false);
      hood((p) => (p.face === 'top' && p.x >= 2 && p.x <= 5 ? mot(O.hat, p, alt, 0.05) : bun(O.hat, p)),
        (p) => (p.y <= 1 && p.x >= 2 && p.x <= 5 ? mot(O.hat, p, alt, 0.05) : null));
      break;
    }

    case 'pizza': {
      const inSlice = (p: Px) => {
        const half = Math.max(1, 4 - Math.floor((p.y - 2) / 3));
        return p.y <= 1 || mx(p.x) >= 4 - half;
      };
      const pepperoni = (x: number, y: number) =>
        ((x === 1 || x === 2) && (y === 3 || y === 4)) || ((x === 4 || x === 5) && (y === 6 || y === 7)) || ((x === 3 || x === 4) && y === 9) || (x === 6 && y === 3);
      paint(B.body, (p) => {
        if (p.face === 'front' || p.face === 'back') {
          if (!inSlice(p)) return cloth(glow);
          if (p.y <= 1) return mot(B.body, p, p.y === 0 ? scale(main, 0.85) : main, 0.06); // crust
          if (p.face === 'back') return mot(B.body, p, scale(main, 1.12), 0.05); // underside
          if (pepperoni(p.x, p.y)) return flat(accent);
          if (c.flag && hash(p.x, p.y, sd) < 0.08) return flat(hex('#2a3a1a')); // olives
          return mot(B.body, p, alt, 0.08);
        }
        return cloth(glow);
      });
      plainLimbs(glow);
      break;
    }

    case 'banana': {
      const peel = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        if (c.flag && hash(x, y, sd + 2) < 0.06) return flat(accent); // ripe spots
        const edge = isSide(p) && p.face !== 'top' && (p.x === 0 || p.x === p.w - 1);
        return cloth(mottle(edge ? scale(main, 0.86) : main, x, y, sd, 0.04));
      };
      paint(B.body, (p) => peel(B.body, p));
      plainLimbs(glow, scale(glow, 0.7));
      for (const l of legs) paint(l, (p) => (p.face !== 'bottom' && p.y <= 3 ? peel(l, p) : null));
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 4 && p.x % 3 !== 2 ? cloth(mix(main, WHITE, p.face === 'front' ? 0.55 : 0.1)) : null), false); // peel flaps
      hood((p) => (p.face === 'top' && (p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4) ? flat(alt) : peel(O.hat, p)));
      break;
    }

    case 'burger': {
      const bun = (b: Box, p: Px, top: boolean): Paint => {
        const [x, y] = at(b, p);
        return top && hash(x, y, sd + 7) < 0.12 ? flat(hex('#f4ecd4')) : mot(b, p, main, 0.05); // sesame seeds
      };
      const lettuce = hex('#5aa83a');
      const tomato = hex('#c83a2a');
      paint(B.body, (p) => {
        if (p.face === 'top' || p.face === 'bottom') return p.face === 'top' ? cloth(lettuce) : bun(B.body, p, false);
        const y = p.y;
        if (y <= 1) return cloth(y === 1 && p.x % 2 ? alt : lettuce);
        if (y === 2) return flat(accent); // cheese
        if (y === 3) return p.x % 3 === 0 ? flat(accent) : mot(B.body, p, alt, 0.1);
        if (y <= 6) return mot(B.body, p, alt, 0.1); // patty
        if (y <= 8) return cloth(y === 8 && p.x % 2 ? scale(tomato, 0.85) : tomato);
        if (y === 9) return cloth(p.x % 2 ? lettuce : scale(lettuce, 0.8));
        return bun(B.body, p, false);
      });
      plainLimbs(glow);
      hood((p) => bun(O.hat, p, true));
      break;
    }

    // ----- Onesies -----
    case 'dinoOnesie': {
      onesie({
        belly: alt,
        hoodTop: (p) => (p.x === 3 || p.x === 4 ? cloth(p.y % 2 ? accent : scale(accent, 0.8)) : null), // spikes
        hoodFront: (p) => (p.y === 1 && p.x >= 1 && p.x <= 6 ? (p.x % 2 ? flat(WHITE) : cloth(main)) : null), // teeth
        hoodSide: (p) => (p.face === 'back' && (p.x === 3 || p.x === 4) && p.y % 2 === 0 ? cloth(accent) : null),
        suit: (b, p) => (b === B.body && p.face === 'back' && (p.x === 3 || p.x === 4) && p.y % 3 !== 2 ? cloth(accent) : null),
        tail: (p) => (p.y >= 9 && p.x >= 2 && p.x <= 5 ? cloth(scale(main, 0.88)) : null),
      });
      break;
    }

    case 'sharkOnesie': {
      onesie({
        belly: alt,
        hoodTop: (p) => (p.x >= 3 && p.x <= 4 && p.y >= 2 && p.y <= 5 ? cloth(accent) : null), // fin
        hoodFront: (p) => (p.y === 7 && p.x >= 1 && p.x <= 6 ? (p.x % 2 ? flat(WHITE) : cloth(glow)) : p.y === 1 && p.x >= 1 && p.x <= 6 ? (p.x % 2 ? cloth(glow) : flat(WHITE)) : null), // jaws
        hoodSide: (p) => ((p.face === 'right' || p.face === 'left') && p.fd >= 5 && p.fd <= 6 && p.y >= 3 && p.y <= 5 ? cloth(accent) : null), // gills
        suit: (b, p) => (b === B.body && p.face === 'back' && (p.x === 3 || p.x === 4) && p.y >= 1 && p.y <= 4 ? cloth(accent) : null),
        tail: (p) => ((p.y >= 9 && (p.x === 3 || p.x === 4)) || (p.y === 11 && p.x >= 2 && p.x <= 5) ? cloth(accent) : null),
      });
      break;
    }

    case 'catOnesie': {
      onesie({
        belly: accent,
        suit: (b, p) => (c.flag && p.face !== 'top' && p.face !== 'bottom' && p.y % 3 === 0 ? cloth(glow) : null), // tabby stripes
        hoodTop: (p) => {
          const m = mx(p.x);
          if (m <= 1 && p.y >= 5) return m === 1 && p.y >= 6 ? cloth(alt) : cloth(glow); // ears
          return c.flag && p.x % 3 === 0 ? cloth(glow) : null;
        },
        hoodFront: (p) => {
          if (p.y === 0 && mx(p.x) <= 1) return cloth(glow);
          if ((p.x === 0 || p.x === 7) && (p.y === 5 || p.y === 6)) return flat(mix(main, WHITE, 0.7)); // whiskers
          return null;
        },
        feet: accent,
        tail: (p) => (p.y >= 8 && (p.x === 4 || (p.x === 5 && p.y >= 10)) ? cloth(p.y === 11 ? glow : main) : null),
      });
      break;
    }

    case 'pandaOnesie': {
      onesie({
        suit: (b, p) => (b === B.body ? (p.y <= 2 || p.face === 'top' ? cloth(alt) : null) : cloth(alt)), // black shoulders, arms and legs
        hoodTop: (p) => (mx(p.x) <= 1 && p.y >= 5 ? cloth(alt) : null), // ears
        hoodFront: (p) => (p.y === 1 && (mx(p.x) === 1 || mx(p.x) === 2) ? cloth(alt) : null), // eye patches
        feet: glow,
        tail: (p) => ((p.x === 3 || p.x === 4) && (p.y === 9 || p.y === 10) ? cloth(main) : null),
      });
      break;
    }

    case 'unicornOnesie': {
      const rainbow = H('#e04050', '#f09030', '#f0d040', '#50c060', '#4080e0', '#9050d0');
      onesie({
        belly: alt,
        hoodTop: (p) => {
          if ((p.x === 3 || p.x === 4) && p.y >= 5) return metal(p.y === 6 ? scale(accent, 1.15) : accent); // horn
          if ((p.x === 3 || p.x === 4) && p.y <= 4) return cloth(rainbow[(p.y + sd) % 6]); // mane
          if (mx(p.x) === 1 && p.y >= 5) return cloth(glow); // ears
          return null;
        },
        hoodFront: (p) => (p.y === 0 && (p.x === 3 || p.x === 4) ? metal(accent) : null),
        hoodSide: (p) => (p.face === 'back' && (p.x === 3 || p.x === 4) ? cloth(rainbow[(p.y + sd) % 6]) : null),
        feet: glow,
        tail: (p) => (p.y >= 7 && (p.x === 3 || p.x === 4) ? cloth(rainbow[(p.y + sd) % 6]) : null),
      });
      break;
    }

    // ----- History -----
    case 'roman': {
      paint(B.body, (p) => {
        if (p.face === 'top') return metal(alt);
        if (p.face === 'bottom') return cloth(main);
        if (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return cloth(main);
        if (p.y <= 7) return metal(p.y % 2 ? scale(alt, 0.78) : alt); // banded armor
        if (p.y === 8) return p.x % 2 ? metal(accent) : cloth(glow); // studded belt
        return cloth(p.x % 2 ? glow : main); // leather strips over the tunic
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'top' || p.y <= 1) return metal(alt); // shoulder plates
          if (p.y <= 3) return cloth(main);
          if (p.y === 8 || p.y === 9) return isSide(p) ? cloth(glow) : skin; // bracers
          return skin;
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y === 11) return cloth(glow);
          if (p.y <= 2 || p.face === 'top') return cloth(p.x % 2 ? glow : main);
          if (p.y >= 7) return p.y % 2 === 0 ? cloth(glow) : skin; // sandal straps
          return skin;
        });
      }
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return p.x === 3 || p.x === 4 ? cloth(main) : metal(alt); // crest
        if (p.face === 'front') return p.y <= 1 ? (p.y === 0 && (p.x === 3 || p.x === 4) ? cloth(main) : metal(alt)) : p.y === 2 ? metal(scale(alt, 0.8)) : null;
        if (p.face === 'back') return p.y <= 4 ? metal(alt) : p.y === 5 ? metal(scale(alt, 0.75)) : null; // neck guard
        if (p.y <= 2) return metal(alt);
        return p.fd <= 2 && p.y <= 6 ? metal(scale(alt, 0.9)) : null; // cheek guards
      }, false);
      break;
    }

    case 'pharaoh': {
      const gold = (_p: Px, k = 1) => metal(scale(accent, k));
      const stripe = (p: Px) => (p.y % 2 ? cloth(main) : gold(p));
      paint(B.body, (p) => {
        if (p.face === 'top') return gold(p);
        if (p.face === 'bottom') return cloth(alt);
        if (p.y === 0 || p.y === 3) return gold(p); // broad collar
        if (p.y === 1) return cloth(main);
        if (p.y === 2) return cloth(glow);
        if (p.y === 9) return front34(p) ? gold(p, 1.15) : gold(p);
        if (p.y >= 10) return cloth(alt); // linen kilt
        if (h.gender === 'female') return cloth(p.y === 4 ? scale(alt, 0.9) : alt); // linen dress
        return skin;
      });
      for (const a of arms) paint(a, (p) => ((p.y === 2 || p.y === 9) && isSide(p) ? gold(p) : skin));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y === 11) return gold(p, 0.85); // sandals
          if (p.y <= 4 || p.face === 'top') return cloth(p.face === 'front' && p.x % 2 ? scale(alt, 0.92) : alt); // pleats
          return skin;
        });
      }
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return p.x % 2 ? cloth(main) : gold(p);
        if (p.face === 'front') {
          if (p.y === 0) return p.x === 3 || p.x === 4 ? flat(glow) : stripe(p); // cobra
          if (p.y === 1) return gold(p, 1.1); // headband
          if (p.x === 0 || p.x === 7) return stripe(p); // lappets
          if (c.flag && h.gender !== 'female' && (p.x === 3 || p.x === 4) && p.y >= 6) return p.y === 6 ? gold(p) : cloth(main); // ceremonial beard
          return null;
        }
        if (p.face === 'back' && p.y >= 6) return p.x === 3 || p.x === 4 ? gold(p) : null;
        return stripe(p);
      }, false);
      break;
    }

    case 'caveman': {
      const hide = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return hash(x >> 1, y >> 1, sd) < 0.22 && hash(x, y, sd + 1) < 0.7 ? flat(alt) : cloth(mottle(main, x, y, sd, 0.08)); // spotted hide
      };
      paint(B.body, (p) => {
        if (p.face === 'top') return p.x <= 3 ? skin : hide(B.body, p); // one bare shoulder
        if (p.face === 'front' && p.x + p.y < 3) return skin;
        if (p.face === 'back' && p.y < p.x - 4) return skin;
        if (p.face === 'right' && p.y <= 2) return skin;
        if (p.y === 11 && p.x % 2) return skin; // ragged hem
        return hide(B.body, p);
      });
      for (const a of arms) paint(a, (p) => (a === B.leftArm && p.y === 9 && isSide(p) ? cloth(glow) : skin));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 10 && isSide(p) ? scale(glow, 0.7) : glow); // wrapped feet
          if (p.y === 0 || p.face === 'top') return hide(l, p);
          return skin;
        });
      }
      if (c.flag) {
        paint(O.hat, (p) => {
          if (p.face !== 'top') return null;
          if (p.y === 4 && p.x >= 1 && p.x <= 6) return flat(accent); // bone in the hair
          if ((p.y === 3 || p.y === 5) && (p.x === 1 || p.x === 6)) return flat(accent);
          return null;
        }, false);
      }
      break;
    }

    case 'aviator': {
      const khaki = hex('#b8a070');
      paint(B.body, (p) => {
        if (p.face === 'top') return cloth(alt);
        if (p.face === 'bottom') return cloth(main);
        if (p.face === 'front') {
          if (p.y <= 1 && p.x >= 2 && p.x <= 5) return cloth(accent); // scarf
          if (p.x === 5 && p.y <= 6) return cloth(scale(accent, 0.92));
          if (p.y <= 1) return cloth(alt); // fleece collar
          if (p.x === 3) return cloth(scale(main, 0.7)); // zip
        } else if (p.y === 0) return cloth(alt);
        if (p.y === 9) return cloth(scale(main, 0.75));
        return mot(B.body, p, main, 0.07);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(scale(main, 0.6)) : p.y === 9 && isSide(p) ? cloth(alt) : mot(a, p, main, 0.07)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 6) return cloth(p.face === 'front' && p.y >= 7 && p.y <= 9 && p.x === 1 + (p.y % 2) ? scale(LEATHER, 1.4) : scale(LEATHER, 0.75)); // tall boots
          return cloth(khaki);
        });
      }
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => ((p.face === 'right' && o === O.rightPants) || (p.face === 'left' && o === O.leftPants)) && p.y >= 1 && p.y <= 3 ? cloth(scale(khaki, 0.95)) : null, false); // flared breeches
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'front') {
          const m = mx(p.x);
          if (p.y === 2) return m === 1 || m === 2 ? flat(m === 1 ? mix(glow, WHITE, 0.4) : glow) : flat(BOOT); // goggles on the cap
          return p.y <= 1 || ((p.x === 0 || p.x === 7) && p.y <= 6) ? cloth(main) : null;
        }
        if (p.face === 'top') return cloth(p.x === 3 || p.x === 4 ? scale(main, 0.85) : main);
        if (p.y === 2) return flat(BOOT); // goggle strap
        return p.y <= 6 || (p.face !== 'back' && p.fd <= 3) ? cloth(main) : null; // ear flaps
      }, false);
      break;
    }

    // ----- Jobs -----
    case 'police': {
      const light = main[0] > 140;
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 9) return front34(p) ? metal(hex('#c9ccd1')) : cloth(glow); // duty belt
        if (p.y >= 10) return cloth(alt);
        if (p.face === 'front') {
          if (front34(p) && p.y >= 1 && p.y <= 7 && light) return cloth(glow); // tie
          if ((p.x === 5 || p.x === 6) && (p.y === 2 || p.y === 3)) return metal(p.y === 2 ? accent : scale(accent, 0.85)); // badge
          if ((p.x === 1 || p.x === 2) && p.y === 3) return cloth(scale(main, 0.85)); // pocket
          if (p.x === 4 && !light) return cloth(scale(main, 0.8));
        }
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : sideMid(p) && p.y >= 1 && p.y <= 2 ? flat(accent) : cloth(main))); // shoulder patch
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? metal(glow) : cloth(alt)));
      hat(alt, 1, null, (p) => {
        if (p.y === 1 && (p.x === 3 || p.x === 4)) return metal(accent);
        if (p.y === 2) return metal(glow); // peak
        return null;
      });
      paint(O.hat, (p) => (isSide(p) && p.face !== 'front' && p.y === 1 ? cloth(glow) : null), false); // hat band
      break;
    }

    case 'farmer': {
      const denim = (b: Box, p: Px) => mot(b, p, main, 0.07);
      paint(B.body, (p) => {
        if (p.face === 'top') return plaid(B.body, p, alt);
        if (p.y >= 9 || p.face === 'bottom') return denim(B.body, p);
        if (p.face === 'front') {
          if ((p.x === 2 || p.x === 5) && p.y === 3) return metal(hex('#c9ccd1')); // buttons
          if ((p.x === 2 || p.x === 5) && p.y <= 2) return denim(B.body, p); // straps
          if (p.x >= 2 && p.x <= 5 && p.y >= 3) return p.y === 5 && (p.x === 3 || p.x === 4) ? cloth(scale(main, 0.8)) : denim(B.body, p); // bib
        }
        if (p.face === 'back' && ((p.x - 1 === p.y || 6 - p.x === p.y) || p.y >= 6)) return denim(B.body, p); // crossed straps
        if ((p.face === 'right' || p.face === 'left') && p.y >= 7) return denim(B.body, p);
        return plaid(B.body, p, alt);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'top' || p.y <= 4 ? plaid(a, p, alt) : p.y === 5 && isSide(p) ? cloth(mix(alt, WHITE, 0.3)) : skin)); // rolled sleeves
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(glow) : denim(l, p)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth((p.x + p.y) % 2 ? scale(accent, 0.92) : accent); // woven straw
        if (p.y === 0) return cloth(accent);
        if (p.y === 1) return cloth(c.flag ? hex('#b82a2a') : scale(accent, 0.75)); // band
        if (p.y === 2) return cloth(scale(accent, 0.88)); // brim
        return null;
      }, false);
      break;
    }

    case 'pilot': {
      const jacket = c.variant === 'jacket';
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(jacket ? main : alt);
        if (p.face === 'front') {
          if (front34(p) && p.y <= 7) return cloth(p.y === 0 ? scale(glow, 1.3) : glow); // tie
          if (jacket && p.y <= 3 && (p.x === 2 || p.x === 5)) return cloth(alt); // shirt collar
          if (jacket && (p.x === 2 || p.x === 5) && p.y >= 5 && p.y % 2 === 1) return metal(accent); // buttons
          if (!jacket && p.y === 2 && (p.x === 6 || p.x === 7)) return metal(accent); // wings badge
          if (!jacket && p.x === 1 && p.y === 3) return cloth(scale(alt, 0.9));
        }
        if (!jacket && p.y >= 10) return cloth(main);
        return cloth(jacket ? main : alt);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'top') return jacket ? cloth(main) : cloth(p.y % 2 ? accent : main); // epaulettes
          if (!jacket) return p.y <= 3 ? cloth(alt) : skin; // short sleeves
          if (p.y >= 10) return null;
          return isSide(p) && (p.y === 7 || p.y === 8) ? metal(accent) : cloth(main); // sleeve rings
        });
      }
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? metal(hex('#1d1d22')) : cloth(main)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(c.flag ? alt : main);
        if (p.face === 'front') {
          if (p.y === 1 && p.x >= 2 && p.x <= 5) return metal(p.x === 3 || p.x === 4 ? scale(accent, 1.1) : accent); // wings
          if (p.y === 2) return metal(hex('#1d1d22')); // peak
        }
        if (p.y === 0) return cloth(c.flag ? alt : main);
        if (p.y === 1) return cloth(main);
        return null;
      }, false);
      break;
    }

    case 'mechanic': {
      const suit = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return hash(x, y, sd + 4) < 0.06 ? cloth(mix(main, hex('#1d1a18'), 0.55)) : cloth(mottle(main, x, y, sd, 0.05)); // grease stains
      };
      paint(B.body, (p) => {
        if (!isSide(p)) return suit(B.body, p);
        if (p.y === 0) return cloth(scale(main, 0.8)); // collar
        if (p.face === 'front') {
          if (p.x === 3) return cloth(scale(main, 0.75)); // zip
          if (p.y === 2 && (p.x === 5 || p.x === 6)) return flat(accent); // name patch
          if ((p.x === 1 || p.x === 2) && (p.y === 2 || p.y === 3)) return cloth(scale(main, 0.88)); // pocket
        }
        return suit(B.body, p);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 9 && p.face !== 'top' ? null : p.y === 8 && isSide(p) ? cloth(scale(main, 0.85)) : suit(a, p)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? leather(BOOT) : suit(l, p)));
      paint(O.rightPants, (p) => (p.face === 'back' && p.y >= 1 && p.y <= 3 + (p.x % 2) && (p.x === 1 || p.x === 2) ? cloth(alt) : null), false); // rag in the back pocket
      if (c.flag) {
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return cloth(glow);
          if (p.y <= 1) return cloth(glow);
          if (p.face === 'back' && p.y === 2) return cloth(scale(glow, 0.75)); // cap worn backwards
          return null;
        }, false);
      }
      break;
    }
  }
}
