/**
 * Space saga: original archetypes of a galaxy-spanning adventure (no specific characters):
 * robed laser knights, armored troopers, bounty hunters, starfighter pilots, desert scavengers
 * and smugglers. Painted over a normal human skin like the other costumes (see skinPop.ts).
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  colorDistance, hash, hex, mix, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BOOT, H, LEATHER, at, cloth, flat, isSide, metal, mx, paintKit, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';

export type GalaxyKind = 'spaceKnight' | 'trooper' | 'bountyHunter' | 'clanWarrior' | 'starPilot' | 'scavenger' | 'smuggler';

export const GALAXY_KINDS: GalaxyKind[] = ['spaceKnight', 'trooper', 'bountyHunter', 'clanWarrior', 'starPilot', 'scavenger', 'smuggler'];
export const isGalaxyKind = (k: string): k is GalaxyKind => (GALAXY_KINDS as string[]).includes(k);

export const GALAXY_LABELS: Record<GalaxyKind, string> = {
  spaceKnight: 'Laser knight', trooper: 'Armored trooper', bountyHunter: 'Bounty hunter', clanWarrior: 'Clan warrior',
  starPilot: 'Starfighter pilot', scavenger: 'Desert scavenger', smuggler: 'Space smuggler',
};

export const GALAXY_VARIANTS: Record<GalaxyKind, Record<string, number>> = {
  spaceKnight: { light: 60, dark: 40 },
  trooper: { white: 30, black: 20, red: 15, sand: 15, forest: 10, grey: 10 },
  bountyHunter: { hunter: 1 },
  clanWarrior: {}, // every helmet with every armour, filled in below
  starPilot: { pilot: 1 },
  scavenger: { scavenger: 1 },
  smuggler: { smuggler: 1 },
};

/** Clan warrior variants are "helmet.armour.finish", so the outfit re-roll mixes all three. */
const CLAN_HELMS: Record<string, number> = { tvisor: 22, slits: 10, lenses: 10, crest: 10, chevron: 10, horned: 8, skull: 8, respirator: 8, fins: 8, cyclops: 8, hooded: 8 };
const CLAN_ARMOURS: Record<string, number> = { plate: 25, heavy: 15, scout: 15, scale: 15, commander: 15, segmented: 15 };
/** clean paint, paint worn through to bare steel, or steel streaks running down from the top */
const CLAN_FINISHES: Record<string, number> = { clean: 45, worn: 30, streaks: 25 };
for (const [h, a] of Object.entries(CLAN_HELMS)) {
  for (const [r, b] of Object.entries(CLAN_ARMOURS)) {
    for (const [f, w] of Object.entries(CLAN_FINISHES)) GALAXY_VARIANTS.clanWarrior[`${h}.${r}.${f}`] = a * b * w;
  }
}
const STEEL = hex('#b4bcc8');

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

const LIGHT_ROBES = H('#c8b48a', '#b49a70', '#8a6a4a', '#a08868', '#d8c8a8');
const DARK_ROBES = H('#1d1d22', '#2a2228', '#16161c', '#2a1c1c');
const LIGHT_BLADES = H('#40a0ff', '#40e060', '#b060ff', '#f0d040', '#40e0e0');
const DARK_BLADES = H('#ff3030', '#ff5020', '#e02060');
const TROOPER: Record<string, string> = { white: '#e8eaec', black: '#26282c', red: '#a8282a', sand: '#c8b48a', forest: '#5a6a44', grey: '#8a8e94' };
const HUNTER_ARMOR = H('#5a6a4a', '#8a5a3a', '#4a5a6a', '#6a6a6a', '#7a6a3a', '#3a4a5a');
const FLIGHT_SUITS = H('#e07020', '#3060b0', '#4a7a3a', '#7a7a80', '#b03030', '#c0a040');
const STRIPES = H('#c8202a', '#2050c0', '#f0c020', '#1f8a3a', '#e07020', '#6a2aa8');
/** Clan warrior armor: [plates, trim]. */
const CLAN_ARMOR: [string, string][] = [
  ['#9aa0a8', '#5a6068'], ['#6a7078', '#c8a040'], ['#8a3a2e', '#d8d0c0'], ['#2e6a6a', '#c8c8c0'], ['#3a4a6a', '#c88a30'],
  ['#c8a040', '#3a3a3e'], ['#4a5a3a', '#a8a090'], ['#d8d4cc', '#8a2a2a'], ['#3a3a40', '#c83030'], ['#7a5a8a', '#d8c070'], ['#1e2a7a', '#b4bcc8'], ['#5a1e22', '#b4bcc8'],
];
const SAND_WRAPS = H('#c8b08a', '#b89c74', '#d8c8a8', '#a89070', '#c0a888');
const SCARVES = H('#8a3a2a', '#3a5a7a', '#6a6a3a', '#7a4a6a', '#c8a040');
const VESTS = H('#1d1d22', '#3a2a1e', '#1e2638', '#4a3a2a', '#2a3a2a');
const SHIRTS = H('#e8e4da', '#d8d0c0', '#c8c0b0', '#e0d8c8');
const TROUSERS = H('#2a3550', '#4a3a2a', '#2a2a30', '#3a4a5a');

/** A colour from `list` that differs from `current` (so a colors re-roll always shows). */
const other = (rng: Rng, list: RGB[], current: RGB) => {
  const rest = list.filter((c) => colorDistance(c, current) > 20);
  return pick(rng, rest.length ? rest : list);
};

const other2 = (rng: Rng, sets: [RGB, RGB][], current: RGB) => {
  const rest = sets.filter(([a]) => colorDistance(a, current) > 20);
  return pick(rng, rest.length ? rest : sets);
};

export function genGalaxyColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  switch (c.kind as GalaxyKind) {
    case 'spaceKnight': {
      const dark = c.variant === 'dark';
      c.main = other(rng, dark ? DARK_ROBES : LIGHT_ROBES, c.main);
      c.alt = dark ? scale(c.main, 1.5) : mix(c.main, WHITE, 0.45); // tunic
      c.accent = dark ? hex('#141418') : pick(rng, H('#5a3a22', '#4a3020', '#6a4a2a')); // belt
      c.glow = wild ? randomHue(rng, 100, 60) : other(rng, dark ? DARK_BLADES : LIGHT_BLADES, c.glow);
      break;
    }
    case 'trooper': {
      const base = hex(TROOPER[c.variant] ?? TROOPER.white);
      // colors re-roll: the armor gets a different shade, the lights another colour
      const shades = [base, scale(base, 0.88), mix(base, WHITE, 0.2), mix(base, hex('#c8a060'), 0.15)];
      c.main = other(rng, shades, c.main);
      c.alt = c.variant === 'black' ? hex('#121214') : hex('#1d1d22');
      c.accent = c.variant === 'black' || c.variant === 'red' ? hex('#0e0e10') : hex('#26282c');
      c.glow = other(rng, H('#40a0ff', '#ff4040', '#40e060', '#f0c020'), c.glow);
      break;
    }
    case 'bountyHunter':
      c.main = wild ? randomHue(rng, 35, 40) : other(rng, HUNTER_ARMOR, c.main);
      c.alt = pick(rng, H('#5a5048', '#4a4440', '#6a5a48', '#3a3a3e'));
      c.accent = pick(rng, H('#6a5a40', '#4a3a2a', '#7a6a50')); // poncho / straps
      c.glow = pick(rng, H('#e03030', '#40c0f0', '#f0b020'));
      break;
    case 'clanWarrior': {
      const sets = CLAN_ARMOR.map(([a, b]) => [hex(a), hex(b)] as [RGB, RGB]);
      const [plates, trim] = wild ? [randomHue(rng, 45, 45), randomHue(rng, 60, 60)] : other2(rng, sets, c.main);
      c.main = plates;
      c.accent = trim;
      c.alt = pick(rng, H('#26262a', '#2e2a26', '#1e2228', '#3a3530'));
      c.glow = pick(rng, H('#101014', '#0e1a22', '#1a1012'));
      break;
    }
    case 'starPilot':
      c.main = wild ? randomHue(rng, 70, 50) : other(rng, FLIGHT_SUITS, c.main);
      c.alt = pick(rng, H('#e8e8e4', '#d0d0cc', '#3a3a3e'));
      c.accent = pick(rng, H('#e8e8e4', '#a8acb0', '#d8d4c8'));
      c.glow = other(rng, STRIPES.filter((s) => colorDistance(s, c.main) > 90), c.glow);
      break;
    case 'scavenger':
      c.main = other(rng, SAND_WRAPS, c.main);
      c.alt = scale(c.main, 0.78);
      c.accent = pick(rng, H('#6a5a40', '#5a4a3a', '#4a4a48'));
      c.glow = wild ? randomHue(rng, 60, 45) : pick(rng, SCARVES);
      break;
    case 'smuggler':
      c.main = other(rng, VESTS, c.main);
      c.alt = pick(rng, SHIRTS);
      c.accent = pick(rng, TROUSERS);
      c.glow = pick(rng, H('#b02020', '#c8a040', '#2050c0'));
      break;
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

/** Kinds that cover the whole head (helmets), so hair and face don't show. */
const HELMETED: GalaxyKind[] = ['trooper', 'bountyHunter', 'clanWarrior'];

export function adaptGalaxyHuman(rng: Rng, _wild: boolean, kind: GalaxyKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.face) h.face.accessory = 'none';
  if (HELMETED.includes(kind) || kind === 'starPilot' || kind === 'scavenger') {
    if (parts.hair) h.hair.style = 'bald';
    if (parts.face) h.face.facialHair = 'none';
  }
  if (kind === 'spaceKnight' && parts.hair) {
    // knights favour practical hair: short, a braid-length bob, or long
    h.hair.style = pick(rng, ['short', 'sidePart', 'long', 'bob', 'buzz']);
  }
}

export function galaxyRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  switch (c.kind as GalaxyKind) {
    case 'trooper': case 'bountyHunter': case 'clanWarrior': return ['outfit', 'colors'];
    case 'starPilot': case 'scavenger': return ['skin', 'face', 'outfit', 'colors'];
    case 'spaceKnight': return c.flag2 ? ['skin', 'face', 'outfit', 'colors'] : ['skin', 'hair', 'face', 'outfit', 'colors'];
    default: return ['skin', 'hair', 'face', 'outfit', 'colors'];
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

export function paintGalaxyCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  /**
   * Armour shading: every metal plate gets a bevel from its outline — a bright top edge and a
   * glint in the top-left corner, a shadow along the bottom and right — so plates read as hard,
   * raised metal rather than cloth.
   */
  const bevel = (fn: (p: Px) => Paint) => (p: Px): Paint => {
    const base = fn(p);
    if (!base || base.m !== 'metal' || p.face === 'top' || p.face === 'bottom') return base;
    const plateAt = (dx: number, dy: number) => {
      const x = p.x + dx, y = p.y + dy;
      if (x < 0 || y < 0 || x >= p.w || y >= p.h) return true; // carries on round the corner
      const q = fn({ ...p, x, y, fd: p.face === 'right' ? p.w - 1 - x : p.face === 'left' ? x : 0 });
      return !!q && q.m === 'metal';
    };
    const up = plateAt(0, -1), down = plateAt(0, 1), left = plateAt(-1, 0), right = plateAt(1, 0);
    let f = 1;
    if (!up && !down) f = 1.12; // a thin strip
    else if (!up) f = left ? 1.22 : 1.36; // top edge, brightest at the corner
    else if (!down) f = 0.7;
    else if (!left) f = 1.1;
    if (!right && up) f *= 0.84;
    f *= 1.06 - 0.14 * (p.y / Math.max(1, p.h - 1)); // sheen: lighter at the top of each face, darker below
    if (up && down && left && right && p.x === 1 && p.w >= 4) f *= 1.12; // a highlight line down the plate
    return { ...base, c: scale(base.c, f) };
  };
  const paintA: BoxPainter = (b, fn, faceShading) => paint(b, bevel(fn), faceShading);
  const { mot } = paintKit(paint, sd);
  const core = mix(glow, WHITE, 0.6); // the bright middle of a glowing blade or light

  switch (c.kind as GalaxyKind) {
    case 'spaceKnight': {
      const dark = c.variant === 'dark';
      const hilt = hex('#b8bcc0');
      paint(B.body, (p) => {
        if (p.face === 'front') {
          // a crossed-over robe showing the tunic in a V
          if (p.y <= 5 && Math.abs(p.x - 3.5) <= (5 - p.y) * 0.5 + 0.5) return p.y === 0 && (p.x === 3 || p.x === 4) ? { c: h.skin, m: 'skin' } : cloth(alt);
          if (p.y === 8) return p.x === 3 || p.x === 4 ? metal(hex('#a8a090')) : cloth(accent); // belt
          // the laser sword's hilt hangs from the belt
          if (p.x === 1 && p.y >= 9 && p.y <= 11) return metal(p.y === 10 ? NEAR_BLACK : hilt);
        }
        if (p.y === 8 && isSide(p)) return cloth(accent);
        if (p.face === 'back' && p.y <= 2) return cloth(scale(main, 0.82)); // the hood, down
        return mot(B.body, p, main, 0.05);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? null : mot(a, p, main, 0.05)));
      // wide sleeves hanging past the wrists
      for (const o of [O.rightSleeve, O.leftSleeve]) paint(o, (p) => (isSide(p) && p.y >= 7 && p.y <= 10 ? cloth(scale(main, 0.92)) : null), false);
      // blade drawn: it glows along the right arm, held point down
      if (c.flag) paint(O.rightSleeve, (p) => (p.face === 'front' && p.x === 1 && p.y >= 2 ? flat(p.y === 11 ? hilt : core) : p.face === 'front' && (p.x === 0 || p.x === 2) && p.y >= 2 && p.y <= 10 ? flat(glow) : null), false);
      const trousers = dark ? hex('#141418') : scale(alt, 0.8);
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(dark ? hex('#0e0e10') : LEATHER) : cloth(trousers)));
      // the robe hangs over the top of the legs
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= 3 ? cloth(main) : null), false);
      if (c.flag2) {
        // hood up
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'front') return p.y <= 1 || p.x === 0 || p.x === 7 ? cloth(scale(main, 0.9)) : null;
          return cloth(p.face === 'top' ? main : scale(main, 0.9));
        }, false);
        if (dark) paint(B.head, (p) => (p.face === 'front' && p.y >= 2 && p.y <= 3 ? { c: scale(h.skin, 0.55), m: 'skin' } : null)); // shadow under the hood
      }
      break;
    }

    case 'trooper': {
      const plate = (b: Box, p: Px): Paint => metal(p.face === 'top' ? scale(main, 1.06) : main);
      // helmet on both layers: the shell on the hat layer is open at the visor, so it sits recessed
      let opening = false;
      const hole = (pt: Paint) => { opening = true; return pt; };
      const helmet = (b: Box, p: Px): Paint => {
        opening = false;
        if (p.face === 'front') {
          const m = mx(p.x);
          if (p.y === 3 && m >= 1) return hole(flat(alt)); // visor band
          if (p.y === 4 && m >= 1 && m <= 2) return hole(flat(alt));
          if (p.y === 6 && m >= 1 && m <= 3) return flat(p.x % 2 ? accent : scale(main, 0.7)); // breathing vents
          if (p.y === 7 && (p.x === 3 || p.x === 4)) return flat(accent);
          if (p.y === 1 && (p.x === 3 || p.x === 4)) return flat(glow); // a small light
        }
        if ((p.face === 'right' || p.face === 'left') && p.y >= 3 && p.y <= 5 && p.fd >= 3 && p.fd <= 5) return metal(scale(main, p.y === 4 ? 0.7 : 0.82)); // ear discs
        if (p.face === 'back' && p.y === 6) return metal(scale(main, 0.8));
        return plate(b, p);
      };
      paintA(B.head, (p) => helmet(B.head, p));
      paintA(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        const shell = helmet(O.hat, p);
        return opening ? null : shell;
      }, false);
      paintA(B.body, (p) => {
        if (p.face === 'front') {
          if (p.y <= 5) return p.x === 3 || p.x === 4 ? metal(scale(main, 0.88)) : plate(B.body, p); // chest plates
          if (p.y === 6 || p.y === 7) return flat(p.x % 2 ? alt : accent); // ribbed undersuit
          if (p.y === 8) return p.x === 2 || p.x === 5 ? flat(glow) : metal(scale(main, 0.92)); // belt with lights
          return plate(B.body, p);
        }
        if (p.face === 'back' && p.y >= 1 && p.y <= 6 && p.x >= 1 && p.x <= 6) return metal(scale(main, p.y === 1 ? 0.95 : 0.82)); // backpack
        if (isSide(p) && (p.y === 6 || p.y === 7)) return flat(alt);
        return plate(B.body, p);
      });
      for (const a of arms) paintA(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return flat(alt); // gloves
        if (p.face === 'top' || p.y <= 3) return plate(a, p); // shoulder plates
        if (p.y <= 5) return flat(alt);
        return plate(a, p); // forearm plates
      });
      for (const l of legs) paintA(l, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return metal(scale(main, 0.8)); // boots
        if (p.y === 5) return flat(alt); // knees
        return plate(l, p);
      });
      // raised armour plates on the outer layer, with the undersuit showing between them
      paintA(O.jacket, (p) => {
        if (p.face === 'front') return p.y <= 5 ? (p.x === 3 || p.x === 4 ? metal(scale(main, 0.88)) : plate(O.jacket, p)) : null; // chest plates
        if (p.face === 'back') return p.y >= 1 && p.y <= 6 && p.x >= 1 && p.x <= 6 ? metal(scale(main, p.y === 1 ? 0.95 : 0.82)) : null; // backpack
        if (p.face === 'top') return plate(O.jacket, p);
        return isSide(p) && p.y <= 5 ? plate(O.jacket, p) : null;
      }, false);
      for (const s of [O.rightSleeve, O.leftSleeve]) paintA(s, (p) => (p.face === 'bottom' ? null : p.face === 'top' || p.y <= 3 || (p.y >= 6 && p.y <= 9) ? plate(s, p) : null));
      for (const l of [O.rightPants, O.leftPants]) paintA(l, (p) => (p.face === 'bottom' || p.face === 'top' ? null : (p.y <= 3 || (p.y >= 6 && p.y <= 9)) && p.face !== 'back' ? plate(l, p) : null));
      break;
    }

    case 'bountyHunter': {
      // battered armor: scuffs and scratches on the plates
      const worn = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        const r = hash(x, y, sd);
        return metal(r < 0.05 ? scale(main, 0.72) : r < 0.1 ? mix(main, hex('#c8c0b0'), 0.35) : main);
      };
      const suit = (b: Box, p: Px) => mot(b, p, alt, 0.06);
      let opening = false;
      const helmet = (b: Box, p: Px): Paint => {
        opening = false;
        if (p.face === 'front') {
          if (p.y === 3 && p.x >= 1 && p.x <= 6) { opening = true; return flat(NEAR_BLACK); } // narrow visor slit
          if (p.y === 3 && (p.x === 0 || p.x === 7)) return flat(scale(main, 0.6));
          if (p.y >= 5 && p.y <= 6 && (p.x === 1 || p.x === 6)) return metal(scale(main, 0.75)); // cheek plates
        }
        if (p.face === 'right' && p.y >= 2 && p.y <= 4 && p.fd >= 3 && p.fd <= 4) return flat(glow); // sensor light
        return worn(b, p);
      };
      paintA(B.head, (p) => helmet(B.head, p));
      // the helmet shell on the hat layer (open at the visor slit), with a rangefinder sticking up on one side
      paintA(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'right' && p.fd === 4 && p.y <= 3) return metal(p.y === 3 ? glow : scale(main, 0.8));
        const shell = helmet(O.hat, p);
        return opening ? null : shell;
      }, false);
      paintA(B.body, (p) => {
        if (p.face === 'front') {
          if (p.y >= 1 && p.y <= 4 && p.x >= 1 && p.x <= 6) return worn(B.body, p); // chest plate
          if (Math.abs(p.x - (p.y * 0.6 - 0.5)) < 0.7 && p.y <= 9) return cloth(LEATHER); // bandolier
          if (p.y === 8) return cloth(LEATHER);
        }
        if (p.face === 'back' && p.y >= 1 && p.y <= 8) {
          // jetpack: two tanks with nozzles
          if (p.x === 0 || p.x === 7) return suit(B.body, p);
          if (p.x === 3 || p.x === 4) return metal(scale(main, 0.6));
          return p.y === 1 ? flat(glow) : worn(B.body, p);
        }
        if (isSide(p) && p.y === 8) return cloth(LEATHER);
        return suit(B.body, p);
      });
      for (const a of arms) paintA(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return cloth(scale(alt, 0.6));
        if (p.face === 'top' || p.y <= 2) return worn(a, p); // shoulder pads
        if (p.y >= 6) return worn(a, p); // gauntlets
        return suit(a, p);
      });
      for (const l of legs) paintA(l, (p) => {
        if (p.face === 'bottom' || p.y >= 9) return cloth(p.y === 9 ? scale(BOOT, 1.6) : BOOT);
        if (p.y >= 4 && p.y <= 5) return worn(l, p); // knee pads
        return suit(l, p);
      });
      // raised plates, bandolier and jetpack on the outer layer
      paintA(O.jacket, (p) => {
        if (p.face === 'front') {
          if (Math.abs(p.x - (p.y * 0.6 - 0.5)) < 0.7 && p.y <= 9) return cloth(LEATHER); // bandolier
          return p.y >= 1 && p.y <= 4 && p.x >= 1 && p.x <= 6 ? worn(O.jacket, p) : null; // chest plate
        }
        if (p.face === 'back' && p.y >= 1 && p.y <= 8 && p.x >= 1 && p.x <= 6) {
          if (p.x === 3 || p.x === 4) return metal(scale(main, 0.6));
          return p.y === 1 ? flat(glow) : worn(O.jacket, p); // jetpack tanks
        }
        return null;
      }, false);
      for (const s of [O.rightSleeve, O.leftSleeve]) paintA(s, (p) => (p.face === 'bottom' ? null : p.face === 'top' || p.y <= 2 || (p.y >= 6 && p.y <= 9) ? worn(s, p) : null));
      for (const l of [O.rightPants, O.leftPants]) paintA(l, (p) => (p.face !== 'bottom' && p.face !== 'top' && p.face !== 'back' && p.y >= 4 && p.y <= 5 ? worn(l, p) : null));
      if (c.flag) {
        // a weathered poncho over the shoulders
        paintA(O.jacket, (p) => (p.face === 'bottom' ? null : p.face === 'top' || p.y <= 5 ? mot(O.jacket, p, accent, 0.08) : null), false);
      }
      break;
    }

    case 'clanWarrior': {
      const [helm, armour = 'plate', finish = 'clean'] = c.variant.split('.');
      const trim = accent;
      const visor = glow;
      // polished plates with a highlight edge on the top rows
      const faceNo = (p: Px) => ['top', 'bottom', 'right', 'front', 'left', 'back'].indexOf(p.face);
      const plate = (b: Box, p: Px, col: RGB = main): Paint => {
        const [x, y] = at(b, p);
        if (col === main && finish !== 'clean') {
          // bare steel showing through the paint: chips (worn), or streaks running down from the top
          const head = b === B.head || b === O.hat;
          const r = hash(p.x, p.y, faceNo(p), sd);
          const drip = 1 + Math.floor(hash(p.x, faceNo(p), sd + 7) * (head ? 5 : 3));
          const steel = finish === 'worn' ? r < 0.11 || (p.face === 'top' && r < 0.4)
            : p.face === 'top' || p.y < drip || (p.y === drip && r < 0.3);
          if (steel) return metal(p.face === 'top' || r < 0.15 ? scale(STEEL, 1.1) : r > 0.85 ? scale(STEEL, 0.85) : STEEL);
        }
        return metal(p.face === 'top' ? scale(col, 1.08) : hash(x, y, sd) < 0.035 ? scale(col, 1.18) : col);
      };
      const suit = (b: Box, p: Px) => mot(b, p, alt, 0.05);
      // The helmet is built on both layers: the full design on the head, and a shell on the
      // hat layer with the visor and eye holes left open, so they sit recessed inside it.
      let opening = false;
      const hole = (pt: Paint) => { opening = true; return pt; };
      const helmet = (b: Box, p: Px): Paint => {
        opening = false;
        if (p.face === 'front') {
          const m = mx(p.x);
          switch (helm) {
            case 'tvisor':
              if (p.y === 3 && m >= 1) return hole(flat(visor)); // brow bar of the T
              if ((p.x === 3 || p.x === 4) && p.y >= 4 && p.y <= 6) return hole(flat(visor)); // the stem
              if (p.y === 7 && (p.x === 2 || p.x === 5)) return metal(scale(main, 0.75)); // jaw vents
              break;
            case 'slits':
              if (p.y === 3 && (m === 1 || m === 2)) return hole(flat(visor)); // eye slits
              if ((p.x === 3 || p.x === 4) && p.y >= 5) return hole(flat(visor)); // open mouth gap
              if ((p.x === 3 || p.x === 4) && p.y === 4) return metal(scale(main, 0.85)); // nose guard
              break;
            case 'lenses':
              if (p.y >= 3 && p.y <= 4 && (m === 1 || m === 2)) return hole(flat(p.y === 3 && m === 2 ? mix(visor, WHITE, 0.35) : visor)); // round lenses
              if (p.y === 6 && m >= 1 && m <= 3) return p.x % 2 ? metal(scale(main, 0.6)) : hole(flat(visor)); // grille
              break;
            case 'crest':
              if (p.y === 3 || (p.y === 4 && m >= 1)) return hole(flat(p.y === 3 && m === 3 ? mix(visor, WHITE, 0.25) : visor)); // wide visor
              if (p.y === 6 && (p.x === 3 || p.x === 4)) return metal(scale(main, 0.75));
              break;
            case 'hooded':
              if (p.y === 3 && m >= 1) return hole(flat(visor));
              if ((p.x === 3 || p.x === 4) && p.y >= 4 && p.y <= 6) return hole(flat(visor));
              break;
            case 'chevron':
              // a visor that sweeps down to a point
              if ((p.y === 3 && m >= 1) || (p.y === 4 && m >= 2) || (p.y === 5 && m === 3)) return hole(flat(visor));
              if (p.y === 7 && m >= 2) return metal(scale(main, 0.72)); // chin ridge
              break;
            case 'horned':
              if (p.y === 3 && m >= 1) return hole(flat(visor));
              if (p.y >= 5 && p.y <= 6 && m >= 2 && (p.x + p.y) % 2 === 0) return hole(flat(scale(main, 0.5))); // breathing holes
              break;
            case 'skull': {
              // a skull painted over the faceplate
              if (p.y >= 3 && p.y <= 4 && (m === 1 || m === 2)) return hole(flat(visor)); // eye sockets
              if (p.y === 5 && (p.x === 3 || p.x === 4)) return hole(flat(visor)); // nose
              if (p.y === 6 && m >= 1) return metal(p.x % 2 ? trim : scale(trim, 0.7)); // teeth
              if (p.y === 7 && m >= 2) return metal(p.x % 2 ? scale(trim, 0.7) : trim);
              if (p.y >= 1 && p.y <= 5) return metal(trim);
              break;
            }
            case 'respirator':
              if (p.y >= 2 && p.y <= 3 && m >= 1) return hole(flat(p.y === 2 && m === 3 ? mix(visor, WHITE, 0.3) : visor)); // tall goggles
              if (p.y >= 5 && m >= 2) return metal(p.y === 6 && (p.x === 3 || p.x === 4) ? NEAR_BLACK : scale(main, 0.62)); // snout
              if (p.y === 6 && m === 1) return metal(trim); // filter canisters
              break;
            case 'fins':
              if (p.y === 3 && m >= 1) return hole(flat(visor));
              if (p.y === 4 && m === 3) return hole(flat(visor));
              break;
            case 'cyclops':
              // one big round lens in a ring
              if (p.y >= 3 && p.y <= 4 && m >= 2) return hole(flat(p.y === 3 && p.x === 3 ? mix(visor, WHITE, 0.4) : visor));
              if (((p.y === 2 || p.y === 5) && m === 3) || ((p.y === 3 || p.y === 4) && m === 1)) return metal(trim);
              break;
          }
          if (c.pattern === 2 && (p.x === 3 || p.x === 4) && p.y <= 2) return metal(trim); // painted stripe
        }
        if (c.pattern === 2 && p.face === 'top' && (p.x === 3 || p.x === 4)) return metal(trim);
        if ((p.face === 'right' || p.face === 'left') && p.y >= 3 && p.y <= 5 && p.fd >= 3 && p.fd <= 5) return metal(scale(main, 0.8)); // ear caps
        return plate(b, p);
      };
      paintA(B.head, (p) => helmet(B.head, p));
      paintA(O.hat, (p) => {
        if (helm === 'crest' && p.face !== 'bottom' && (p.x === 3 || p.x === 4) && (p.face === 'top' || ((p.face === 'front' || p.face === 'back') && p.y === 0))) return metal(trim); // crest ridge
        if (c.pattern === 1 && p.face === 'left' && p.fd === 5 && p.y <= 3 && helm !== 'hooded') return metal(p.y === 3 ? scale(trim, 0.8) : scale(main, 0.7)); // rangefinder
        if (helm === 'horned' && (p.face === 'right' || p.face === 'left')) {
          // curved horns sweeping up and back
          const horn = (p.y === 0 && p.fd === 5) || (p.y === 1 && p.fd >= 4 && p.fd <= 5) || (p.y === 2 && p.fd >= 3 && p.fd <= 4) || (p.y === 3 && p.fd >= 2 && p.fd <= 4);
          if (horn) return metal(p.y <= 1 ? hex('#ece4d0') : p.y === 2 ? hex('#d4c8aa') : scale(main, 0.7));
        }
        if (helm === 'fins' && (p.face === 'right' || p.face === 'left') && p.y <= 2 && p.fd >= 4 - p.y && p.fd >= 3) return metal(trim); // swept-back fins
        if (helm === 'hooded' && p.face !== 'bottom') {
          // a cloth hood over the helmet
          if (p.face === 'front') return p.y <= 1 || p.x === 0 || p.x === 7 ? cloth(scale(alt, 1.5)) : null;
          return cloth(p.face === 'top' ? scale(alt, 1.6) : scale(alt, 1.45));
        }
        if (p.face === 'bottom') return null;
        const shell = helmet(O.hat, p);
        return opening ? null : shell; // the shell, open at the visor
      }, false);
      paintA(B.body, (p) => {
        if (p.face === 'front') {
          if (p.y >= 1 && p.y <= 4 && (p.x <= 2 || p.x >= 5) && p.x >= 1 && p.x <= 6) return plate(B.body, p); // chest plates
          if (p.y >= 5 && p.y <= 7 && p.x >= 2 && p.x <= 5 && armour !== 'scout') return plate(B.body, p, p.y === 5 ? trim : main); // stomach plate
          if (p.y === 8) return p.x === 3 || p.x === 4 ? metal(hex('#c88a30')) : p.x === 1 || p.x === 6 ? cloth(scale(LEATHER, 1.2)) : cloth(LEATHER); // belt, buckle and pouches
          if (p.y === 0 && p.x >= 2 && p.x <= 5) return metal(trim); // collar
        }
        if (p.face === 'back') {
          if (c.flag && p.y >= 1 && p.y <= 7 && p.x >= 1 && p.x <= 6) {
            // jetpack: two tanks and a middle section
            if (p.x === 3 || p.x === 4) return metal(p.y === 1 ? trim : scale(main, 0.7));
            return plate(B.body, p, p.y === 7 ? scale(main, 0.6) : main);
          }
          if (!c.flag && armour !== 'scout' && p.y >= 1 && p.y <= 5 && p.x >= 1 && p.x <= 6) return plate(B.body, p); // back plate
        }
        if (isSide(p) && p.y === 8) return cloth(LEATHER);
        return suit(B.body, p);
      });
      for (const a of arms) paintA(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return cloth(scale(alt, 0.75)); // gloves
        if (p.face === 'top' || p.y <= 2) return plate(a, p, p.y === 2 && isSide(p) ? trim : main); // pauldrons
        if (p.y >= 6 && (armour !== 'scout' || p.y >= 7)) return plate(a, p, p.y === 6 && isSide(p) ? trim : main); // vambraces
        return suit(a, p);
      });
      for (const l of legs) paintA(l, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 10 && isSide(p) ? scale(BOOT, 1.6) : BOOT);
        if (p.face === 'front' && p.y >= 1 && p.y <= 3 && armour !== 'scout') return plate(l, p); // thigh plates
        if (p.face === 'front' && p.y >= 6 && p.y <= 9) return plate(l, p, p.y === 6 ? trim : main); // shin guards
        return suit(l, p);
      });
      // The armour's raised plates on the outer layer, in one of several styles.
      const scales = (b: Box, p: Px): Paint => {
        // rows of two-pixel scales, each row offset by one: a light top edge and a shaded rim
        const [x, y] = at(b, p);
        const u = (x + (Math.floor(y / 2) % 2)) % 2;
        return metal(y % 2 ? scale(main, u ? 0.72 : 0.84) : scale(main, u ? 0.96 : 1.1));
      };
      const bands = (b: Box, p: Px): Paint => (p.y % 3 === 2 ? flat(scale(alt, 0.8)) : plate(b, p)); // two-row bands with dark gaps
      paintA(O.jacket, (p) => {
        if (p.face === 'bottom') return null;
        const { x, y } = p;
        if (p.face === 'back' && c.flag) return y >= 1 && y <= 7 && x >= 1 && x <= 6 ? (x === 3 || x === 4 ? metal(y === 1 ? trim : scale(main, 0.7)) : plate(O.jacket, p, y === 7 ? scale(main, 0.6) : main)) : null; // jetpack
        const front = p.face === 'front';
        switch (armour) {
          case 'plate':
            if (front && y >= 1 && y <= 4 && x >= 1 && x <= 6 && (x <= 2 || x >= 5)) return plate(O.jacket, p);
            if (front && y >= 5 && y <= 7 && x >= 2 && x <= 5) return plate(O.jacket, p, y === 5 ? trim : main);
            if (front && y === 0 && x >= 2 && x <= 5) return metal(trim);
            if (p.face === 'back' && y >= 1 && y <= 5 && x >= 1 && x <= 6) return plate(O.jacket, p);
            return null;
          case 'heavy':
            if (y > 7) return null;
            if (front && y === 0 && x >= 2 && x <= 5) return metal(trim); // raised collar
            if (front && (x === 3 || x === 4) && y >= 1 && y <= 3) return metal(scale(main, 0.82)); // centre ridge
            if (front && y === 4 && x >= 1 && x <= 6) return flat(scale(alt, 0.8)); // gap under the breastplate
            if (isSide(p) && y === 4) return flat(scale(alt, 0.8));
            return plate(O.jacket, p, y === 7 ? trim : main);
          case 'scout':
            if (front && x === y - 1 && y >= 1) return cloth(LEATHER); // bandolier
            if (p.face === 'back' && x === 8 - y && y >= 1) return cloth(LEATHER);
            if (front && y >= 1 && y <= 4 && x >= 2 && x <= 5) return plate(O.jacket, p);
            return null;
          case 'scale':
            if (front && y === 0 && x >= 2 && x <= 5) return metal(trim);
            return y <= 7 ? scales(O.jacket, p) : null;
          case 'commander':
            if (front && (x === 7 - y || x === 8 - y) && y <= 7) return cloth(scale(trim, 0.92)); // sash
            if (front && y <= 6 && x >= 1 && x <= 6) return plate(O.jacket, p, y === 0 ? trim : main);
            if (p.face === 'back' && y >= 1 && y <= 5 && x >= 1 && x <= 6) return plate(O.jacket, p);
            return null;
          case 'segmented':
            if (front && y === 0 && x >= 2 && x <= 5) return metal(trim);
            return y <= 7 ? bands(O.jacket, p) : null;
        }
        return null;
      }, false);
      for (const s of [O.rightSleeve, O.leftSleeve]) paintA(s, (p) => {
        if (p.face === 'bottom') return null;
        const { y } = p;
        const top = p.face === 'top';
        const rim = (row: number) => (y === row && isSide(p) ? trim : main);
        switch (armour) {
          case 'plate':
            if (top || y <= 2) return plate(s, p, rim(2)); // pauldron
            return y >= 6 && y <= 9 ? plate(s, p, rim(6)) : null; // vambrace
          case 'heavy':
            if (top || y <= 4) return plate(s, p, rim(4)); // big pauldron
            return y >= 7 ? plate(s, p, rim(7)) : null; // gauntlet
          case 'scout':
            if (s === O.leftSleeve && (top || y <= 2)) return plate(s, p, rim(2)); // one pauldron
            if (y >= 7 && y <= 9) return y === 8 ? metal(trim) : cloth(LEATHER); // bracer
            return null;
          case 'scale':
            return top ? plate(s, p) : y <= 5 ? scales(s, p) : null;
          case 'commander':
            if (top || y <= 3) return plate(s, p, rim(3));
            return y >= 6 && y <= 9 ? plate(s, p) : null;
          case 'segmented':
            return top ? plate(s, p) : y <= 7 ? bands(s, p) : null;
        }
        return null;
      }, false);
      for (const l of [O.rightPants, O.leftPants]) paintA(l, (p) => {
        if (p.face === 'bottom' || p.face === 'top') return null;
        const { y } = p;
        const front = p.face === 'front';
        switch (armour) {
          case 'plate':
            if (front && y >= 1 && y <= 3) return plate(l, p); // thigh plate
            return front && y >= 6 && y <= 9 ? plate(l, p, y === 6 ? trim : main) : null; // shin guard
          case 'heavy':
            if ((front || isSide(p)) && y <= 3) return plate(l, p, y === 3 ? trim : main); // tassets
            return (front || isSide(p)) && y >= 5 && y <= 9 ? plate(l, p, y === 5 ? trim : main) : null; // greaves
          case 'scout':
            return front && y >= 5 && y <= 6 ? plate(l, p) : null; // knee pads
          case 'scale':
            return y <= 3 ? scales(l, p) : null; // scale skirt
          case 'commander':
            return y <= 6 ? cloth(y === 6 ? trim : mix(alt, trim, 0.3)) : null; // cloth kama with a trimmed hem
          case 'segmented':
            return front && ((y >= 1 && y <= 4) || (y >= 6 && y <= 9)) ? bands(l, p) : null;
        }
        return null;
      }, false);
      if (c.flag2 && !c.flag && c.pattern === 0) {
        // a long dark cloak down the back, held by a strap across the chest
        const cloak = mix(alt, hex('#4a4652'), 0.35);
        paintA(O.jacket, (p) => {
          if (p.face === 'back') return cloth(p.x % 3 === 1 ? scale(cloak, 0.8) : cloak); // folds
          if (p.face === 'top') return p.y >= 2 ? cloth(cloak) : null;
          if (p.face === 'front' && Math.abs(p.x - (7 - p.y * 0.75)) < 0.6 && p.y <= 8) return cloth(LEATHER); // strap
          return null;
        }, false);
      } else if (c.flag2 && !c.flag) {
        // a short cape off one shoulder
        paintA(O.jacket, (p) => (p.face === 'back' && p.x <= 4 ? cloth(p.x === 4 ? scale(trim, 0.8) : scale(trim, 0.9)) : p.face === 'top' && p.x <= 4 && p.y >= 2 ? cloth(trim) : null), false);
      }
      break;
    }

    case 'starPilot': {
      const stripe = (p: Px) => (c.pattern === 0 ? p.x === 3 || p.x === 4 : c.pattern === 1 ? p.x === 1 || p.x === 6 : p.x === 2 || p.x === 5);
      // helmet with the visor pushed up
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return metal(stripe(p) ? glow : accent);
        if (p.face === 'front') return p.y <= 1 ? metal(p.y === 1 ? NEAR_BLACK : accent) : null;
        if (p.face === 'back') return p.y <= 6 ? metal(p.y <= 1 && stripe(p) ? glow : accent) : null;
        return p.y <= 6 && p.fd >= 2 ? metal(p.y === 4 && p.fd >= 4 && p.fd <= 5 ? glow : accent) : p.y <= 1 ? metal(accent) : null;
      }, false);
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if ((p.x === 1 || p.x === 6) && p.y <= 8) return cloth(alt); // harness straps
          if (p.y >= 3 && p.y <= 4 && p.x >= 3 && p.x <= 4) return flat(p.y === 3 ? glow : scale(alt, 0.7)); // chest box
          if (p.y === 0 && (p.x === 3 || p.x === 4)) return cloth(scale(main, 0.8)); // zip
        }
        if (p.y === 8 && isSide(p)) return cloth(alt);
        return mot(B.body, p, main, 0.05);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(NEAR_BLACK) : mot(a, p, main, 0.05)));
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return cloth(NEAR_BLACK);
        if (p.face === 'front' && p.y >= 2 && p.y <= 4 && p.x >= 1 && p.x <= 2) return cloth(scale(main, 0.82)); // leg pockets
        return mot(l, p, main, 0.05);
      });
      // flight harness, chest box, pockets and glove cuffs standing out on the outer layer
      paint(O.jacket, (p) => {
        if (p.face === 'front') {
          if ((p.x === 1 || p.x === 6) && p.y <= 8) return cloth(alt); // harness straps
          if (p.y >= 3 && p.y <= 4 && p.x >= 3 && p.x <= 4) return flat(p.y === 3 ? glow : scale(alt, 0.7)); // chest box
          if (p.y === 8) return cloth(alt); // harness belt
          return null;
        }
        if (p.face === 'back') return ((p.x === 1 || p.x === 6) && p.y <= 8) || p.y === 8 ? cloth(alt) : null;
        if (p.face === 'top') return p.x === 1 || p.x === 6 ? cloth(alt) : null;
        return isSide(p) && p.y === 8 ? cloth(alt) : null;
      }, false);
      for (const s of [O.rightSleeve, O.leftSleeve]) paint(s, (p) => (p.face !== 'bottom' && p.face !== 'top' && p.y === 9 ? cloth(NEAR_BLACK) : null));
      for (const l of [O.rightPants, O.leftPants]) paint(l, (p) => (p.face === 'front' && p.y >= 2 && p.y <= 4 && p.x >= 1 && p.x <= 2 ? cloth(scale(main, p.y === 2 ? 0.75 : 0.85)) : isSide(p) && p.y === 9 && p.face !== 'back' ? cloth(NEAR_BLACK) : null));
      break;
    }

    case 'scavenger': {
      const wrap = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return cloth((x + y) % 4 === 0 ? alt : hash(x, y, sd) < 0.15 ? scale(main, 0.92) : main);
      };
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top' || p.y <= 2) return wrap(O.hat, p); // head wrap
        if (p.face === 'front') {
          const m = mx(p.x);
          if (c.flag) {
            // goggles down over the eyes
            if (p.y === 4 && (m === 1 || m === 2)) return flat(mix(hex('#e0a040'), NEAR_BLACK, 0.3));
            if ((p.y === 3 || p.y === 5) && m >= 1 && m <= 2) return metal(accent);
            if (p.y === 4 && (m === 0 || m === 3)) return metal(accent);
          }
          if (p.y >= 5) return cloth(p.y === 5 ? scale(glow, 0.85) : glow); // scarf over the mouth
          return null;
        }
        if (p.face === 'back') return p.y <= 7 ? wrap(O.hat, p) : null;
        return p.y >= 5 ? cloth(glow) : p.fd >= 2 ? wrap(O.hat, p) : null;
      }, false);
      if (!c.flag) {
        // goggles pushed up on the forehead
        paint(O.hat, (p) => (p.face === 'front' && p.y === 2 && p.x >= 1 && p.x <= 6 ? (p.x === 3 || p.x === 4 ? metal(accent) : flat(mix(hex('#e0a040'), NEAR_BLACK, 0.3))) : null), false);
      }
      paint(B.body, (p) => {
        if (p.y === 8 && isSide(p)) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(accent) : cloth(LEATHER);
        if (p.face === 'front' && p.y >= 9 && p.y <= 10 && p.x >= 5 && p.x <= 6) return cloth(scale(LEATHER, 1.2)); // pouch
        return wrap(B.body, p);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(alt) : p.y % 3 === 0 ? cloth(alt) : wrap(a, p)));
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return cloth(scale(LEATHER, 0.8));
        if (p.y >= 6) return cloth((p.x + p.y) % 2 ? alt : scale(main, 0.95)); // shin wraps
        return cloth(scale(main, 0.88));
      });
      break;
    }

    case 'smuggler': {
      paint(B.body, (p) => {
        if (p.y >= 9) return null; // trousers below
        if (p.face === 'front') {
          if (p.x >= 2 && p.x <= 5) {
            if (p.y <= 1 && (p.x === 3 || p.x === 4)) return { c: h.skin, m: 'skin' }; // open collar
            return p.y === 8 ? (p.x === 3 || p.x === 4 ? metal(hex('#c8b070')) : cloth(LEATHER)) : cloth(alt);
          }
          return p.y === 8 ? cloth(LEATHER) : cloth(main); // open vest
        }
        if (p.y === 8 && isSide(p)) return cloth(LEATHER);
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? null : p.y === 9 && isSide(p) ? cloth(scale(alt, 0.88)) : cloth(alt)));
      legs.forEach((l, i) => paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 9) return cloth(p.y === 9 ? scale(BOOT, 1.6) : BOOT);
        const outer = i === 0 ? 'right' : 'left';
        if (p.face === outer && p.x === 1) return cloth(glow); // stripe down the outside
        if (i === 0 && p.face === outer && p.y >= 1 && p.y <= 5 && p.x >= 2) return p.y === 1 ? cloth(NEAR_BLACK) : cloth(LEATHER); // holster
        if (i === 0 && p.face === 'front' && p.x === 0 && p.y >= 1 && p.y <= 4) return cloth(LEATHER);
        return cloth(c.accent);
      }));
      break;
    }
  }
}
