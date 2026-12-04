/**
 * Two more costume families, painted over a normal human like the others (see skinPop.ts):
 *  - Cyberpunk: original neon-city archetypes (a netrunner, a street ronin, a courier, a synth DJ).
 *  - Mythic folk: dragon-kin, a faun, a phoenix and a gorgon.
 * Both layers are used: visors, helmets, horns, crests, wings and hair of snakes sit on the outer layer.
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  colorDistance, hash, hex, mix, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BOOT, H, at, cloth, flat, isSide, leather, metal, mx, paintKit, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';

export type NeonKind = 'netrunner' | 'streetRonin' | 'courier' | 'synthDJ';
export type MythicKind = 'dragonkin' | 'faun' | 'phoenix' | 'gorgon';
export type LegendKind = NeonKind | MythicKind;

export const NEON_KINDS: NeonKind[] = ['netrunner', 'streetRonin', 'courier', 'synthDJ'];
export const MYTHIC_KINDS: MythicKind[] = ['dragonkin', 'faun', 'phoenix', 'gorgon'];
const LEGEND_KINDS: string[] = [...NEON_KINDS, ...MYTHIC_KINDS];
export const isLegendKind = (k: string): k is LegendKind => LEGEND_KINDS.includes(k);

export const LEGEND_LABELS: Record<LegendKind, string> = {
  netrunner: 'Netrunner', streetRonin: 'Street ronin', courier: 'Neon courier', synthDJ: 'Synth DJ',
  dragonkin: 'Dragon-kin', faun: 'Faun', phoenix: 'Phoenix', gorgon: 'Gorgon',
};

export const LEGEND_VARIANTS: Record<LegendKind, Record<string, number>> = {
  netrunner: { visor: 55, goggles: 45 },
  streetRonin: { chromeArm: 55, masked: 45 },
  courier: { helmet: 50, cap: 50 },
  synthDJ: { headphones: 1 },
  dragonkin: { wings: 55, armoured: 45 },
  faun: { leaf: 50, vest: 50 },
  phoenix: { robe: 1 },
  gorgon: { chiton: 55, armour: 45 },
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

const NEON = H('#ff2a9a', '#22e0ff', '#a040ff', '#40ff80', '#ffd020', '#ff5a2a');
const NIGHT = H('#16161e', '#1e1a2a', '#141c24', '#22202a', '#2a1a24', '#1a2420');
const STREET = H('#2a2a34', '#3a3440', '#2a3440', '#40302a', '#e8e6ee', '#5a1a2a');
const BRIGHT_JACKETS = H('#ffd020', '#ff5a2a', '#22c0ff', '#ff2a9a', '#e8e6ee', '#40e080');
const SCALES = H('#2a8a4a', '#b82a24', '#2a5ab8', '#2a2a30', '#c89a2a', '#6a3aa0', '#2a8a8a');
const GOAT = H('#6a4a30', '#8a6a48', '#4a3424', '#a08060', '#3a2e26');
const FAUN_TOPS = H('#3a6a2a', '#5a7a3a', '#7a5a2a', '#2a5a4a', '#8a3a2a');
const GORGON_SKIN = H('#7a9a6a', '#8aa07a', '#6a8a7a', '#9aa880');
const DRAPES = H('#e8e2d0', '#d8ccb0', '#5a2a4a', '#2a4a5a', '#3a3a2a', '#7a2a2a');
const GOLD = hex('#d4a838');

const other = (rng: Rng, list: RGB[], current: RGB) => {
  const rest = list.filter((c) => colorDistance(c, current) > 20);
  return pick(rng, rest.length ? rest : list);
};

export function genLegendColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  switch (c.kind as LegendKind) {
    case 'netrunner':
      c.main = other(rng, NIGHT, c.main);
      c.alt = pick(rng, H('#2a2a30', '#3a3a44', '#1d1d22'));
      c.glow = wild ? randomHue(rng, 100, 60) : other(rng, NEON, c.glow);
      c.accent = pick(rng, NEON.filter((n) => colorDistance(n, c.glow) > 120));
      break;
    case 'streetRonin':
      c.main = other(rng, STREET, c.main);
      c.alt = pick(rng, H('#1d1d22', '#2a2a30', '#c8ccd4'));
      c.glow = wild ? randomHue(rng, 100, 60) : other(rng, NEON, c.glow);
      c.accent = hex('#b8c0cc'); // chrome
      break;
    case 'courier':
      c.main = wild ? randomHue(rng, 90, 55) : other(rng, BRIGHT_JACKETS, c.main);
      c.alt = pick(rng, H('#1d1d22', '#2a2a34', '#3a3a44'));
      c.glow = pick(rng, NEON.filter((n) => colorDistance(n, c.main) > 120));
      c.accent = hex('#e8e6ee');
      break;
    case 'synthDJ':
      c.main = other(rng, NIGHT, c.main);
      c.alt = pick(rng, NEON);
      c.glow = pick(rng, NEON.filter((n) => colorDistance(n, c.alt) > 120));
      c.accent = hex('#c8ccd4');
      break;
    case 'dragonkin':
      c.main = wild ? randomHue(rng, 60, 40) : other(rng, SCALES, c.main);
      c.alt = mix(c.main, hex('#e8d8a0'), 0.55); // belly plates
      c.accent = pick(rng, H('#e8e0c8', '#2a2a2e', '#d4a838')); // horns and claws
      c.glow = pick(rng, H('#f0c020', '#ff6a20', '#60e0ff', '#a0ff40'));
      break;
    case 'faun':
      c.main = other(rng, GOAT, c.main);
      c.alt = pick(rng, FAUN_TOPS);
      c.accent = pick(rng, H('#d8ceb4', '#8a7a60', '#4a3a2a'));
      c.glow = pick(rng, H('#e04a6a', '#f0d040', '#a070e0', '#f0f0e0'));
      break;
    case 'phoenix':
      c.main = wild ? randomHue(rng, 90, 50) : pick(rng, H('#d02a1a', '#e04a10', '#c81a3a'));
      c.alt = mix(c.main, hex('#ffb020'), 0.6);
      c.accent = hex('#ffe060');
      c.glow = pick(rng, H('#ffe060', '#fff0a0', '#60e0ff'));
      break;
    case 'gorgon':
      c.main = other(rng, DRAPES, c.main);
      c.alt = pick(rng, H('#3a7a3a', '#4a8a2a', '#2a6a4a', '#5a7a2a'));
      c.accent = GOLD;
      c.glow = pick(rng, H('#f0d020', '#a0ff40', '#ff4a2a'));
      break;
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

export function adaptLegendHuman(rng: Rng, wild: boolean, kind: LegendKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.face) h.face.accessory = 'none';
  switch (kind) {
    case 'netrunner':
    case 'synthDJ':
      if (parts.hair) {
        h.hair.style = pick(rng, ['short', 'bob', 'mohawk', 'spiky', 'long', 'sidePart']);
        if (rng() < 0.6) h.hair.color = wild ? randomHue(rng, 90, 55) : pick(rng, H('#ff2a9a', '#22e0ff', '#a040ff', '#e8e8f0', '#40ff80', '#141418'));
      }
      break;
    case 'streetRonin':
      if (parts.hair) h.hair.style = pick(rng, ['bun', 'ponytail', 'short', 'buzz', 'sidePart']);
      break;
    case 'courier':
      if (parts.hair) h.hair.style = pick(rng, ['short', 'buzz', 'bob', 'ponytail', 'sidePart']);
      break;
    case 'dragonkin':
      if (parts.skin) h.skin = wild ? randomHue(rng, 55, 45) : pick(rng, SCALES);
      if (parts.hair) {
        h.hair.style = pick(rng, ['bald', 'mohawk', 'long', 'short']);
        h.hair.color = pick(rng, H('#1d1d22', '#e8e0c8', '#8a1a1a', '#2a2a40'));
      }
      if (parts.face) {
        h.face.eyeColor = pick(rng, H('#f0c020', '#ff6a20', '#60e0ff', '#a0ff40'));
        h.face.facialHair = 'none';
        h.face.blush = false;
      }
      break;
    case 'faun':
      if (parts.hair) h.hair.style = pick(rng, ['curly', 'curly', 'short', 'long']);
      if (parts.face && h.gender !== 'female') h.face.facialHair = pick(rng, ['none', 'beard', 'stubble', 'none']);
      break;
    case 'phoenix':
      if (parts.hair) {
        h.hair.style = pick(rng, ['long', 'spiky', 'mohawk', 'long']);
        h.hair.color = pick(rng, H('#e04a10', '#ff8a20', '#d02a1a', '#ffc040'));
      }
      break;
    case 'gorgon':
      if (parts.skin) h.skin = wild ? randomHue(rng, 30, 55) : pick(rng, GORGON_SKIN);
      if (parts.hair) h.hair.style = 'bald'; // the snakes are the hair
      if (parts.face) {
        h.face.eyeColor = pick(rng, H('#f0d020', '#a0ff40', '#ff4a2a'));
        h.face.facialHair = 'none';
      }
      break;
  }
}

export function legendRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  if (c.kind === 'gorgon') return ['skin', 'face', 'outfit', 'colors'];
  if (c.kind === 'courier' && c.variant === 'helmet' && c.flag) return ['skin', 'outfit', 'colors'];
  return ['skin', 'hair', 'face', 'outfit', 'colors'];
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

export function paintLegendCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const sleeves = [O.rightSleeve, O.leftSleeve];
  const pants = [O.rightPants, O.leftPants];
  const { mot } = paintKit(paint, sd);
  const skin: Paint = { c: h.skin, m: 'skin' };
  const neon = (col: RGB = glow): Paint => flat(col);
  /** Scales: offset rows of rounded plates, darker at each plate's lower edge. */
  const scales = (b: Box, p: Px, col: RGB): Paint => {
    const [x, y] = at(b, p);
    const off = (y >> 1) % 2;
    const edge = y % 2 === 1;
    const v = ((x + off) % 2 === 0 ? 1.06 : 0.94) * (edge ? 0.86 : 1);
    return { c: scale(col, v), m: 'skin' };
  };
  /** Feathers: overlapping rows, each feather lighter at its tip. */
  const feathers = (b: Box, p: Px, col: RGB, tip: RGB): Paint => {
    const [x, y] = at(b, p);
    const row = (y + (x % 2)) % 3;
    return cloth(row === 2 ? mix(col, tip, 0.55) : row === 1 ? col : scale(col, 0.88));
  };

  switch (c.kind as LegendKind) {
    // ---------------------------------------------------------------- cyberpunk
    case 'netrunner': {
      // a dark hoodie with neon piping and a glowing data cable down one sleeve
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if (p.y === 0 && p.x >= 2 && p.x <= 5) return cloth(scale(main, 0.7));
          if ((p.x === 2 || p.x === 5) && p.y >= 1 && p.y <= 4) return neon(); // drawstrings
          if (p.y >= 7 && p.y <= 9 && p.x >= 1 && p.x <= 6) return cloth(p.y === 7 ? scale(main, 1.25) : scale(main, 1.1)); // pocket
        }
        if (isSide(p) && p.y === 11) return neon(accent); // glowing hem
        return mot(B.body, p, main, 0.04);
      });
      for (const a of arms) paint(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return leather(alt); // gloves
        if (p.y === 9 && isSide(p)) return neon(accent);
        return mot(a, p, main, 0.04);
      });
      paint(O.rightSleeve, (p) => (p.face === 'front' && p.x === 1 && p.y >= 2 && p.y <= 9 ? neon() : null), false); // data cable
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom') return neon(); // light-up soles
        if (p.y >= 10) return p.y === 11 && isSide(p) ? neon() : cloth(WHITE); // sneakers
        if ((p.face === 'right' || p.face === 'left') && p.x === 1) return neon(accent); // side stripe
        return cloth(alt);
      });
      for (const o of pants) paint(o, (p) => (isSide(p) && p.y >= 3 && p.y <= 5 && (p.face === 'right' || p.face === 'left') ? cloth(scale(alt, 1.25)) : null), false); // cargo pockets
      if (c.variant === 'visor') {
        // a wraparound visor: a glowing band across the eyes and round the sides
        paint(O.hat, (p) => {
          if (!isSide(p) || p.face === 'back') return null;
          if (p.y === 4) return neon(p.face === 'front' && (p.x === 0 || p.x === 7) ? scale(glow, 0.7) : glow);
          if (p.y === 3 && (p.face === 'right' || p.face === 'left') && p.fd <= 2) return metal(alt);
          return null;
        }, false);
      } else {
        // goggles pushed up on the forehead, a strap round the head
        paint(O.hat, (p) => {
          if (!isSide(p)) return null;
          if (p.y !== 1 && p.y !== 2) return null;
          if (p.face === 'front') {
            const m = mx(p.x);
            if (m >= 1 && m <= 2) return p.y === 1 ? neon(mix(glow, WHITE, 0.3)) : neon();
            return metal(scale(alt, 1.3));
          }
          return p.y === 2 ? leather(scale(alt, 1.3)) : null;
        }, false);
      }
      if (c.flag) {
        // the hood up, with a glowing rim
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'front') return p.y === 0 || p.x === 0 || p.x === 7 ? (p.y === 0 ? neon() : cloth(main)) : null;
          return cloth(p.face === 'top' ? scale(main, 1.1) : main);
        }, false);
      }
      if (c.flag2) paint(B.head, (p) => (p.face === 'right' && p.y === 5 && p.fd === 3 ? neon(accent) : null)); // a jack port by the ear
      break;
    }

    case 'streetRonin': {
      const chrome = c.variant === 'chromeArm';
      // an armoured jacket with a high collar and a neon seam down the front
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if (p.x === 3) return neon(); // seam
          if (p.y === 8) return p.x === 4 ? metal(accent) : leather(alt);
          if (p.y <= 6 && (p.x === 1 || p.x === 6) && p.y % 2 === 0) return metal(scale(main, 1.3)); // plates
        }
        if (isSide(p) && p.y === 8) return leather(alt);
        return leather(main);
      });
      paint(O.jacket, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'front') return p.y <= 1 && (p.x <= 2 || p.x >= 5) ? leather(p.y === 0 ? scale(main, 1.2) : main) : null; // collar
        if (p.face === 'back') {
          // a sword slung across the back: a neon blade, a wrapped grip over the shoulder
          const d = Math.abs(p.x - (1 + p.y * 0.55));
          if (d < 0.6 && p.y <= 11) return p.y <= 2 ? leather(p.y % 2 ? alt : accent) : p.y === 3 ? metal(GOLD) : neon();
          return p.y <= 1 ? leather(main) : null;
        }
        if (p.face === 'top') return p.x <= 1 || p.x >= 6 ? leather(main) : null;
        return p.y <= 1 ? leather(main) : null;
      }, false);
      paint(B.rightArm, (p) => {
        if (chrome) {
          const [x, y] = at(B.rightArm, p);
          if (isSide(p) && (y === 4 || y === 8)) return neon(); // glowing joints
          return metal(hash(x, y, sd) < 0.1 ? scale(accent, 0.8) : accent);
        }
        return p.face === 'bottom' || p.y >= 10 ? leather(alt) : leather(main);
      });
      paint(B.leftArm, (p) => (p.face === 'bottom' || p.y >= 10 ? leather(alt) : leather(main)));
      if (chrome) paint(O.rightSleeve, () => null, false);
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 9) return leather(p.y === 9 && isSide(p) ? scale(BOOT, 1.6) : BOOT);
        return cloth(scale(alt, 0.9));
      });
      for (const o of pants) paint(o, (p) => (p.face === 'front' && p.y >= 4 && p.y <= 6 ? metal(p.y === 4 ? glow : scale(main, 1.2)) : null), false); // knee guards
      if (c.variant === 'masked' || c.flag) {
        // a lower-face mask with glowing vents
        const mask = (p: Px): Paint => {
          if (!isSide(p) || p.face === 'back' || p.y < 5) return null;
          if (p.face === 'front' && p.y === 6 && (mx(p.x) === 2 || mx(p.x) === 3)) return neon();
          return metal(p.y === 5 ? scale(alt, 1.4) : alt);
        };
        paint(B.head, (p) => (p.face === 'front' ? mask(p) : null));
        paint(O.hat, mask, false);
      }
      break;
    }

    case 'courier': {
      // a bright racing jacket with a diagonal stripe, gloves, shorts over leggings, knee pads
      const stripe = (x: number, y: number) => Math.abs(x - (8 - y * 0.8)) < 1;
      paint(B.body, (p) => {
        if (p.face === 'front' || p.face === 'back') {
          if (stripe(p.face === 'front' ? p.x : 7 - p.x, p.y) && p.y <= 9) return cloth(alt);
          if (Math.abs(p.x - (8 - p.y * 0.8)) < 1.6 && p.y <= 9) return neon();
        }
        if (p.y >= 10) return cloth(alt);
        return cloth(main);
      });
      if (c.pattern !== 0) paint(O.jacket, (p) => (p.face === 'back' && p.y >= 2 && p.y <= 9 && p.x >= 1 && p.x <= 6 ? cloth(p.y === 2 || p.y === 9 ? alt : scale(alt, 1.2)) : null), false); // delivery pack
      for (const a of arms) paint(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return leather(alt);
        if (isSide(p) && p.y === 3) return neon();
        return cloth(p.y <= 6 ? main : alt);
      });
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom') return neon();
        if (p.y >= 10) return cloth(p.y === 10 ? glow : accent); // trainers
        if (p.y <= 3) return cloth(scale(alt, 1.2)); // shorts
        return cloth(alt); // leggings
      });
      for (const o of pants) paint(o, (p) => (isSide(p) && p.y >= 5 && p.y <= 6 && p.face !== 'back' ? metal(p.y === 5 ? main : scale(main, 0.8)) : null), false); // knee pads
      if (c.variant === 'helmet') {
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'front') {
            if (p.y >= 2 && p.y <= 4 && p.x >= 1 && p.x <= 6) return c.flag ? flat(mix(glow, NEAR_BLACK, 0.55)) : null; // visor down / up
            return p.y <= 1 ? metal(main) : p.y === 5 ? null : null;
          }
          if (p.face === 'top') return metal(p.x === 3 || p.x === 4 ? glow : main);
          return p.y <= 4 ? metal(p.y === 2 ? glow : main) : null;
        }, false);
        if (c.flag) paint(B.head, (p) => (p.face === 'front' && p.y >= 2 && p.y <= 4 && p.x >= 1 && p.x <= 6 ? flat(mix(glow, NEAR_BLACK, 0.6)) : null));
      } else {
        // a backwards cap and a headset mic
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return cloth(p.y >= 6 ? scale(main, 0.8) : main);
          if (p.y <= 1) return cloth(p.face === 'back' && p.y === 1 && p.x >= 2 && p.x <= 5 ? alt : main);
          if (p.face === 'right' && p.y >= 3 && p.y <= 5 && p.fd === 4) return metal(alt);
          if (p.face === 'right' && p.y === 5 && p.fd < 4 && p.fd >= 2) return neon();
          return null;
        }, false);
      }
      break;
    }

    case 'synthDJ': {
      // an LED jacket: a grid of lights in two colours that changes along the body
      const led = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        if (x % 2 || y % 2) return cloth(main);
        const v = hash(x >> 1, y >> 1, sd);
        return v < 0.4 ? neon(alt) : v < 0.7 ? neon(glow) : cloth(scale(main, 1.5));
      };
      paint(B.body, (p) => {
        if (p.face === 'front' && (p.x === 3 || p.x === 4)) return cloth(p.y === 0 ? WHITE : scale(main, 0.6)); // open zip, shirt
        if (p.y >= 10) return cloth(scale(main, 0.8));
        return led(B.body, p);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? skin : led(a, p)));
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 10 ? alt : NEAR_BLACK);
        return cloth((p.face === 'right' || p.face === 'left') && p.x === 1 ? glow : scale(main, 0.9));
      });
      // big headphones: cups on both sides, a band over the top
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return p.y >= 3 && p.y <= 4 ? metal(accent) : null;
        if (p.face === 'right' || p.face === 'left') {
          if (p.y >= 3 && p.y <= 6 && p.fd >= 3 && p.fd <= 5) return p.y === 3 || p.y === 6 || p.fd === 3 || p.fd === 5 ? metal(NEAR_BLACK) : neon(alt);
          if (p.y <= 2 && (p.fd === 3 || p.fd === 4)) return metal(accent);
        }
        return null;
      }, false);
      if (c.flag) {
        // shutter shades
        paint(O.hat, (p) => (p.face === 'front' && (p.y === 3 || p.y === 4) && p.x >= 1 && p.x <= 6 ? (p.y === 3 ? neon(glow) : flat(NEAR_BLACK)) : null), false);
      }
      break;
    }

    // ---------------------------------------------------------------- mythic folk
    case 'dragonkin': {
      const armoured = c.variant === 'armoured';
      const belly = (p: Px) => p.face === 'front' && p.x >= 2 && p.x <= 5;
      paint(B.body, (p) => {
        if (armoured && p.face !== 'top' && p.face !== 'bottom' && p.y <= 7) {
          // a leather harness with a gold buckle over the scales
          const strap = Math.abs(p.x - p.y) < 0.7 || Math.abs(7 - p.x - p.y) < 0.7;
          if (strap && (p.face === 'front' || p.face === 'back')) return leather(scale(GOLD, 0.45));
        }
        if (p.y === 8) return leather(p.face === 'front' && (p.x === 3 || p.x === 4) ? GOLD : scale(GOLD, 0.45));
        if (belly(p) && p.y <= 7) return { c: p.y % 2 ? scale(alt, 0.9) : alt, m: 'skin' }; // belly plates
        if (p.y >= 9) return cloth(p.face === 'front' ? scale(main, 0.55) : scale(main, 0.5)); // loincloth
        return scales(B.body, p, h.skin);
      });
      for (const a of arms) paint(a, (p) => {
        if (p.face === 'bottom') return { c: accent, m: 'flat' }; // claws
        if (p.y === 11 && p.face === 'front' && p.x % 2 === 0) return flat(accent);
        if (armoured && p.y >= 6 && p.y <= 8) return metal(p.y === 6 ? GOLD : scale(GOLD, 0.7));
        return scales(a, p, h.skin);
      });
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom') return flat(accent);
        if (p.y === 11 && p.face === 'front' && p.x !== 1 && p.x !== 2) return flat(accent);
        if (p.y <= 2) return cloth(scale(main, 0.55));
        return scales(l, p, h.skin);
      });
      // horns curving back from the temples, and a ridge of spines down the back of the head
      paint(O.hat, (p) => {
        if (p.face === 'right' || p.face === 'left') {
          if ((p.y === 1 && p.fd >= 3 && p.fd <= 5) || (p.y === 0 && p.fd >= 5 && p.fd <= 7)) return { c: p.y === 0 ? scale(accent, 1.08) : accent, m: 'flat' };
          return null;
        }
        if (p.face === 'top') return (p.x === 3 || p.x === 4) && p.y <= 4 && p.y % 2 === 0 ? flat(scale(h.skin, 0.7)) : null;
        if (p.face === 'back') return (p.x === 3 || p.x === 4) && p.y % 2 === 0 ? flat(scale(h.skin, 0.7)) : null;
        return null;
      }, false);
      // slit pupils
      paint(B.head, (p) => (p.face === 'front' && p.y === 4 && (p.x === 2 || p.x === 5) ? flat(NEAR_BLACK) : null));
      paint(O.jacket, (p) => {
        if (p.face === 'back') {
          if ((p.x === 3 || p.x === 4) && p.y % 2 === 0 && p.y <= 8) return flat(scale(h.skin, 0.7)); // spines
          if (!armoured && (p.x <= 1 || p.x >= 6) && p.y >= 1 && p.y <= 9) {
            // folded wings: a dark membrane between lighter bones
            return { c: p.x === 0 || p.x === 7 ? scale(h.skin, 1.1) : p.y === 1 ? scale(h.skin, 1.2) : mix(h.skin, NEAR_BLACK, 0.35), m: 'flat' };
          }
        }
        if (!armoured && p.face === 'top' && (p.x <= 1 || p.x >= 6) && p.y <= 1) return flat(scale(h.skin, 1.1)); // wing tops
        if (armoured && p.face !== 'bottom' && (p.face === 'top' || p.y <= 1) && (p.x <= 1 || p.x >= 6 || p.face === 'right' || p.face === 'left')) return metal(GOLD); // shoulder guard
        return null;
      }, false);
      // a tail tip behind
      paint(O.rightPants, (p) => (p.face === 'back' && p.x >= 2 && p.y <= 3 ? { c: scale(h.skin, p.y === 3 ? 0.75 : 0.9), m: 'skin' } : null), false);
      paint(O.leftPants, (p) => (p.face === 'back' && p.x <= 1 && p.y <= 3 ? { c: scale(h.skin, p.y === 3 ? 0.75 : 0.9), m: 'skin' } : null), false);
      break;
    }

    case 'faun': {
      const vest = c.variant === 'vest';
      paint(B.body, (p) => {
        if (vest) {
          if (p.face === 'front' && p.x >= 2 && p.x <= 5 && p.y <= 9) return skin; // open vest
          if (p.y <= 9) return leather(alt);
        } else {
          // a leaf tunic over one shoulder
          if (p.face === 'front' && p.y <= 9 && p.x < 7 - p.y * 0.9 - 0.5 && p.y <= 4) return skin;
          if (p.y <= 9) return cloth((hash(p.x, p.y, sd) < 0.25 ? scale(alt, 1.2) : alt));
        }
        if (p.y === 10) return cloth(glow); // a sash of flowers
        return { c: mix(main, h.skin, 0.2), m: 'hair' };
      });
      for (const a of arms) paint(a, (p) => (p.y === 7 && isSide(p) ? cloth(glow) : skin));
      // goat legs: shaggy fur, the back of the knee bending, cloven hooves
      for (const l of legs) paint(l, (p) => {
        const [x, y] = at(l, p);
        if (p.face === 'bottom' || p.y >= 10) return flat(p.face === 'front' && p.y >= 10 && (p.x === 1 || p.x === 2) ? scale(accent, 0.55) : accent);
        const r = hash(x, y >> 1, sd);
        return { c: scale(main, r < 0.3 ? 0.82 : r > 0.8 ? 1.15 : 1), m: 'hair' };
      });
      for (const o of pants) paint(o, (p) => (isSide(p) && p.y <= 6 && hash(p.x, p.y, sd + 5) < 0.35 ? { c: scale(main, 1.1), m: 'hair' } : null), false); // shaggy tufts
      // small curled horns and pointed ears
      paint(O.hat, (p) => {
        // two horns rising from the front of the head and curling back over it
        if (p.face === 'top') return (mx(p.x) === 1 || mx(p.x) === 2) && p.y >= 3 && p.y <= 6 ? flat(p.y % 2 ? accent : scale(accent, 0.8)) : null;
        if (p.face === 'front') return p.y <= 1 && (mx(p.x) === 1 || mx(p.x) === 2) ? flat(p.y === 0 ? accent : scale(accent, 0.85)) : null;
        if (p.face === 'right' || p.face === 'left') {
          if ((p.y === 0 && p.fd >= 1 && p.fd <= 4) || (p.y === 1 && p.fd === 4)) return flat(p.fd % 2 ? accent : scale(accent, 0.85));
          if (p.y >= 3 && p.y <= 4 && p.fd === 4) return { c: p.y === 3 ? h.skin : scale(h.skin, 0.85), m: 'skin' }; // ears
        }
        return null;
      }, false);
      if (c.flag) paint(O.hat, (p) => (p.face === 'front' && p.y === 1 && p.x % 2 === 0 ? cloth(glow) : p.face !== 'bottom' && p.face !== 'top' && p.face !== 'front' && p.y === 1 && p.x % 3 === 0 ? cloth(c.alt) : null), false); // flower crown
      break;
    }

    case 'phoenix': {
      // a robe of feathers that burns from deep red at the hem to gold at the shoulders
      const fire = (y: number, rows: number) => mix(main, accent, Math.max(0, 1 - y / rows) * 0.8);
      paint(B.body, (p) => {
        const [, y] = at(B.body, p);
        if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y >= 1 && p.y <= 9) return flat(p.y === 5 ? glow : scale(main, 0.7)); // ember clasp line
        if (p.y === 8) return metal(GOLD);
        return feathers(B.body, p, fire(y - 20, 12), glow);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? skin : feathers(a, p, fire(p.y, 12), glow)));
      // wing-feathered sleeves: longer at the back, flicking out
      for (const s of sleeves) paint(s, (p) => {
        if (p.face === 'bottom' || p.face === 'top') return null;
        if (p.face === 'back' || (p.face !== 'front' && p.y <= 9)) return p.y <= 9 && (p.y < 9 || p.x % 2 === 0) ? feathers(s, p, fire(p.y, 10), glow) : null;
        return null;
      }, false);
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 11 ? leather(scale(GOLD, 0.5)) : feathers(l, p, fire(12 - p.y, 14), glow)));
      // a tail of long feathers down the back
      for (const o of pants) paint(o, (p) => (p.face === 'back' && (p.y <= 7 || (p.y <= 10 && p.x % 2 === 1)) ? feathers(o, p, mix(main, accent, p.y / 12), glow) : null), false);
      // a crest of flame feathers rising from the head
      paint(O.hat, (p) => {
        if (p.face === 'top') return p.x >= 2 && p.x <= 5 && p.y <= 4 ? flat(p.y % 2 ? accent : alt) : null;
        if (p.face === 'back') return p.y <= 3 && (p.y <= 1 || p.x % 2 === 0) ? flat(mix(alt, main, p.y / 3)) : null;
        if (p.face === 'front') return p.y === 0 && p.x >= 2 && p.x <= 5 ? flat(p.x % 2 ? glow : accent) : null;
        if (p.face === 'right' || p.face === 'left') return p.y === 0 && p.fd >= 4 ? flat(alt) : null;
        return null;
      }, false);
      // golden markings under the eyes
      paint(B.head, (p) => (p.face === 'front' && p.y === 5 && (p.x === 1 || p.x === 6) ? flat(GOLD) : null));
      break;
    }

    case 'gorgon': {
      const armour = c.variant === 'armour';
      // a draped chiton with a gold border, or a scale breastplate
      paint(B.body, (p) => {
        if (p.y === 8) return metal(GOLD);
        if (armour && p.y <= 7) return scales(B.body, p, mix(GOLD, NEAR_BLACK, 0.25));
        if (!armour && p.face === 'front' && p.y <= 3 && p.x >= 5 - p.y && p.x <= 7) return skin; // bare shoulder
        if (!armour && p.face === 'front' && Math.abs(p.x - (4 - p.y)) < 0.7 && p.y <= 4) return cloth(GOLD); // drape edge
        return cloth(p.x % 3 === 1 ? scale(main, 0.9) : main);
      });
      for (const a of arms) paint(a, (p) => {
        if (p.y >= 6 && p.y <= 7 && isSide(p)) return metal(GOLD); // arm rings
        return scales(a, p, h.skin);
      });
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 11) return leather(scale(GOLD, 0.5)); // sandals
        if (p.y >= 9 && p.face === 'front' && (p.x + p.y) % 2 === 0) return leather(scale(GOLD, 0.5)); // sandal straps
        return armour ? scales(l, p, h.skin) : cloth(p.x % 3 === 1 ? scale(main, 0.9) : main);
      });
      if (!armour) for (const o of pants) paint(o, (p) => (isSide(p) && p.y <= 8 ? cloth(p.y === 8 ? GOLD : p.x % 3 === 1 ? scale(main, 0.9) : main) : null), false); // long skirt
      // hair of snakes: writhing green strands, each with a head and a pair of eyes
      const snake = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        const strand = (x + Math.round(Math.sin(y * 1.3 + x) * 0.8)) % 3;
        if (strand === 2) return null;
        const head = hash(x, y, sd + 9) < 0.12;
        if (head) return flat(p.y % 2 ? glow : mix(alt, NEAR_BLACK, 0.4));
        return { c: strand ? scale(alt, 0.82) : mix(alt, hex('#d8e080'), 0.2), m: 'hair' };
      };
      paint(B.head, (p) => {
        if (p.face === 'top') return { c: scale(alt, 0.7), m: 'hair' };
        if (p.face === 'front') return p.y === 0 ? { c: scale(alt, 0.8), m: 'hair' } : null;
        if (p.face === 'back') return { c: scale(alt, 0.7), m: 'hair' };
        if (p.face === 'right' || p.face === 'left') return p.y <= 2 || p.fd >= 5 ? { c: scale(alt, 0.75), m: 'hair' } : null;
        return null;
      });
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'front') return p.y <= 1 ? snake(O.hat, p) : null;
        if (p.face === 'right' || p.face === 'left') return p.y <= 2 || p.fd >= 4 ? snake(O.hat, p) : null;
        return snake(O.hat, p);
      }, false);
      // snakes falling over the shoulders
      paint(O.jacket, (p) => (p.face === 'back' && p.y <= 4 ? snake(O.jacket, p) : p.face === 'top' && p.y <= 1 ? snake(O.jacket, p) : null), false);
      // a gold circlet and glowing eyes
      paint(O.hat, (p) => (p.face === 'front' && p.y === 2 ? metal(p.x === 3 || p.x === 4 ? glow : GOLD) : null), false);
      break;
    }
  }
}
