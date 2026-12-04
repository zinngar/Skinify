/**
 * Adventurers: classic fantasy party archetypes (no specific characters): a wood elf, a hooded
 * ranger, a plated paladin, a necromancer, a fur-clad barbarian and a rogue. Painted over a normal
 * human skin like the other costumes (see skinPop.ts), using both layers for armour, cloaks and fur.
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  colorDistance, hash, hex, mix, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import { BOOT, H, LEATHER, at, cloth, flat, isSide, leather, metal, mx, paintKit, randomHue } from './skinPaintKit.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';

export type QuestKind = 'woodElf' | 'ranger' | 'paladin' | 'necromancer' | 'barbarian' | 'rogue';

export const QUEST_KINDS: QuestKind[] = ['woodElf', 'ranger', 'paladin', 'necromancer', 'barbarian', 'rogue'];
export const isQuestKind = (k: string): k is QuestKind => (QUEST_KINDS as string[]).includes(k);

export const QUEST_LABELS: Record<QuestKind, string> = {
  woodElf: 'Wood elf', ranger: 'Ranger', paladin: 'Paladin', necromancer: 'Necromancer', barbarian: 'Barbarian', rogue: 'Rogue',
};

export const QUEST_VARIANTS: Record<QuestKind, Record<string, number>> = {
  woodElf: { archer: 55, druid: 45 },
  ranger: { cloak: 1 },
  paladin: { greatHelm: 45, open: 55 },
  necromancer: { robe: 1 },
  barbarian: { fur: 1 },
  rogue: { shadow: 1 },
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

const FOREST = H('#2e6a32', '#3a7a3a', '#4a6a2a', '#2a5a4a', '#5a7a3a', '#6a5a2a');
const CLOAKS = H('#3a4a2a', '#4a4a44', '#5a4a32', '#2a3a4a', '#3a3a30', '#5a2a22');
const LEATHERS = H('#5a3a22', '#6a4a2a', '#4a3020', '#7a5a3a', '#3a2a1e');
const PLATE = H('#b8bec6', '#9aa2ac', '#d0c08a', '#c8ccd2', '#7a828c');
const HERALDRY = H('#a8232e', '#24408f', '#1f6b3a', '#5b2a7a', '#e8e4da', '#c9a227', '#1d1d22');
const ROBES = H('#1d1a22', '#2a1a34', '#1a2a22', '#2a1414', '#22222a');
const RUNES = H('#5ae07a', '#a05ae0', '#40c0e0', '#e04a5a');
const FURS = H('#6a4a2e', '#8a6a4a', '#d8d0c0', '#3a3230', '#9a8a70', '#5a5048');
const PAINT = H('#2a5ad0', '#c02a2a', '#e8e8e8', '#1d1d22', '#2a8a4a');
const DARK_LEATHER = H('#2a2624', '#3a2a22', '#22282a', '#3a1e22', '#2a2a34');
const SASHES = H('#a02030', '#5a2a8a', '#1a7a7a', '#c88a30', '#3a5a9a');
const BONE = hex('#d8d0b8');
const GOLD = hex('#d4a838');

/** A colour from `list` that differs from `current` (so a colors re-roll always shows). */
const other = (rng: Rng, list: RGB[], current: RGB) => {
  const rest = list.filter((c) => colorDistance(c, current) > 20);
  return pick(rng, rest.length ? rest : list);
};

export function genQuestColors(rng: Rng, wild: boolean, c: CostumeSpec) {
  switch (c.kind as QuestKind) {
    case 'woodElf':
      c.main = wild ? randomHue(rng, 45, 35) : other(rng, FOREST, c.main);
      c.alt = pick(rng, LEATHERS);
      c.accent = pick(rng, H('#d4a838', '#c8ccd2', '#b87a3a'));
      c.glow = mix(c.main, hex('#c8f070'), 0.55); // leaf embroidery
      break;
    case 'ranger':
      c.main = wild ? randomHue(rng, 30, 30) : other(rng, CLOAKS, c.main);
      c.alt = pick(rng, LEATHERS);
      c.accent = pick(rng, H('#6a2a22', '#3a4a3a', '#5a5040', '#2a2a30'));
      c.glow = pick(rng, H('#c8ccd2', '#d4a838'));
      break;
    case 'paladin':
      c.main = other(rng, PLATE, c.main);
      c.alt = wild ? randomHue(rng, 60, 40) : pick(rng, HERALDRY.filter((h) => colorDistance(h, c.main) > 80));
      c.accent = colorDistance(c.main, GOLD) > 60 ? GOLD : hex('#e8e4da');
      c.glow = colorDistance(c.alt, hex('#e8e4da')) > 90 ? hex('#f0ead8') : GOLD;
      break;
    case 'necromancer':
      c.main = other(rng, ROBES, c.main);
      c.alt = BONE;
      c.glow = wild ? randomHue(rng, 80, 60) : other(rng, RUNES, c.glow);
      c.accent = mix(c.glow, NEAR_BLACK, 0.45);
      break;
    case 'barbarian':
      c.main = other(rng, FURS, c.main);
      c.alt = pick(rng, LEATHERS);
      c.accent = pick(rng, PAINT);
      c.glow = pick(rng, H('#8a9099', '#b0864a'));
      break;
    case 'rogue':
      c.main = other(rng, DARK_LEATHER, c.main);
      c.alt = pick(rng, H('#2a2a2e', '#34302c', '#26282e'));
      c.accent = wild ? randomHue(rng, 60, 45) : pick(rng, SASHES);
      c.glow = hex('#c8ccd2');
      break;
  }
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

export function adaptQuestHuman(rng: Rng, _wild: boolean, kind: QuestKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (parts.face) h.face.accessory = 'none';
  switch (kind) {
    case 'woodElf':
      if (parts.hair) h.hair.style = pick(rng, ['long', 'long', 'braid', 'sideBraid', 'ponytail']);
      if (parts.face) h.face.facialHair = 'none';
      break;
    case 'necromancer':
      if (parts.skin) h.skin = mix(h.skin, hex('#b8b8c0'), 0.55); // deathly pale
      if (parts.hair) h.hair.style = pick(rng, ['long', 'short', 'bald', 'long']);
      break;
    case 'barbarian':
      if (parts.hair) h.hair.style = pick(rng, ['long', 'dreads', 'braid', 'long', 'bald']);
      if (parts.face && h.gender !== 'female') h.face.facialHair = pick(rng, ['beard', 'beard', 'stubble']);
      break;
    case 'paladin':
      if (parts.hair) h.hair.style = pick(rng, ['short', 'sidePart', 'buzz', 'bob', 'curly']); // nothing hanging down over the tabard
      if (parts.face) h.face.facialHair = h.gender === 'female' ? 'none' : pick(rng, ['none', 'beard', 'stubble']);
      break;
  }
}

export function questRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  if (c.kind === 'paladin' && c.variant === 'greatHelm') return ['skin', 'outfit', 'colors'];
  return ['skin', 'hair', 'face', 'outfit', 'colors'];
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

/** 6x6 tabard emblems (sun, star, chevron) for paladins, drawn from x 1, y 2 of the chest. */
const EMBLEMS = [
  ['#.##.#', '.####.', '######', '######', '.####.', '#.##.#'],
  ['..##..', '..##..', '######', '.####.', '.#..#.', '#....#'],
  ['......', '#....#', '##..##', '.####.', '..##..', '......'],
];
const emblemAt = (pattern: number, x: number, y: number) => {
  const row = EMBLEMS[pattern % 3][y - 2];
  return !!row && x >= 1 && x <= 6 && row[x - 1] === '#';
};

export function paintQuestCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const sleeves = [O.rightSleeve, O.leftSleeve];
  const pants = [O.rightPants, O.leftPants];
  const { mot } = paintKit(paint, sd);
  const skin: Paint = { c: h.skin, m: 'skin' };
  /** Fur: tufts in vertical strands with lighter tips. */
  const fur = (b: Box, p: Px, col: RGB = main): Paint => {
    const [x, y] = at(b, p);
    const r = hash(x, y >> 1, sd);
    return { c: scale(col, r < 0.3 ? 0.8 : r > 0.8 ? 1.18 : (y & 1) ? 0.94 : 1.04), m: 'hair' };
  };
  /** Chainmail: rings in offset rows. */
  const mail = (b: Box, p: Px, col: RGB): Paint => {
    const [x, y] = at(b, p);
    return metal((x + (y >> 1)) % 2 ? scale(col, 0.72) : col);
  };
  /** Pointed elf ears on the hat layer, sticking out and up at the back of each side. */
  const elfEars = () => paint(O.hat, (p) => {
    if (p.face !== 'right' && p.face !== 'left') return null;
    // lobe at the front, widening, then a long point sweeping up and back to a tip
    const shape: Record<number, [number, number]> = { 3: [4, 5], 4: [3, 5], 5: [2, 4], 6: [1, 2], 7: [0, 0] };
    const r = shape[p.fd];
    if (!r || p.y < r[0] || p.y > r[1]) return null;
    const inner = (p.fd === 4 && p.y === 4) || (p.fd === 5 && p.y === 3);
    const rim = p.y === r[1] && p.fd >= 5; // shadowed underside of the point
    return { c: inner ? scale(h.skin, 0.72) : rim ? scale(h.skin, 0.86) : p.fd === 7 ? scale(h.skin, 1.06) : h.skin, m: 'skin' };
  }, false);
  /** A hood on the hat layer: open at the face, shadowed inside. */
  const hood = (col: RGB) => paint(O.hat, (p) => {
    if (p.face === 'bottom') return null;
    if (p.face === 'front') return p.y <= 1 || p.x === 0 || p.x === 7 ? cloth(p.y === 1 && p.x >= 1 && p.x <= 6 ? scale(col, 0.75) : col) : null;
    return cloth(p.face === 'top' ? scale(col, 1.05) : col);
  }, false);
  /** Shadow cast by a hood over the top of the face. */
  const hoodShadow = () => paint(B.head, (p) => (p.face === 'front' && p.y <= 2 ? { c: scale(h.skin, 0.55), m: 'skin' } : null));

  switch (c.kind as QuestKind) {
    case 'woodElf': {
      const druid = c.variant === 'druid';
      const vine = (x: number, y: number) => (x + y) % 5 === 0 || (x * 3 + y) % 7 === 0;
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if (p.y === 0 && p.x >= 2 && p.x <= 5) return cloth(scale(main, 0.75)); // collar
          if (p.y === 8 && !druid) return p.x === 3 || p.x === 4 ? metal(accent) : leather(alt); // belt
          if (p.y === 8 && druid) return cloth(scale(alt, 1.3)); // rope belt
          if (p.y >= 2 && p.y <= 7 && vine(p.x, p.y)) return cloth(glow); // leaf embroidery
        }
        if (isSide(p) && p.y === 8) return druid ? cloth(scale(alt, 1.3)) : leather(alt);
        return mot(B.body, p, main, 0.05);
      });
      for (const a of arms) paint(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return druid ? cloth(main) : skin; // fingerless gloves
        if (!druid && p.y >= 6) return leather(p.y === 6 && isSide(p) ? scale(alt, 1.2) : alt); // bracers
        return mot(a, p, main, 0.05);
      });
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return leather(scale(alt, 0.8));
        if (!druid && p.y >= 5) return leather(p.y === 5 && isSide(p) ? scale(alt, 1.2) : alt); // tall boots
        return cloth(druid ? main : scale(main, 0.62));
      });
      // a tunic (or long robe) with a hem cut into leaf points
      const hem = druid ? 9 : 3;
      for (const o of pants) paint(o, (p) => (isSide(p) && (p.y < hem || (p.y === hem && p.x % 2 === 0)) ? cloth(p.y === hem ? scale(main, 0.85) : main) : null), false);
      if (druid) {
        // a crown of leaves
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return p.x === 0 || p.x === 7 || p.y === 0 || p.y === 7 ? cloth(p.x % 2 ? glow : main) : null;
          return p.y === 0 ? cloth((p.x + (p.face === 'front' ? 0 : 1)) % 2 ? glow : scale(main, 1.1)) : null;
        }, false);
      } else {
        // a circlet with a gem, and a quiver across the back
        paint(O.hat, (p) => (p.face !== 'bottom' && p.face !== 'top' && p.y === 2 ? (p.face === 'front' && (p.x === 3 || p.x === 4) ? flat(glow) : metal(accent)) : null), false);
        paint(O.jacket, (p) => {
          if (p.face === 'back' && Math.abs(p.x - (6 - p.y * 0.5)) < 0.8 && p.y <= 9) return leather(alt); // quiver
          if (p.face === 'top' && p.x >= 5 && p.x <= 6 && p.y <= 1) return cloth(p.x === 5 ? WHITE : hex('#c83a2a')); // fletching
          return null;
        }, false);
      }
      elfEars();
      break;
    }

    case 'ranger': {
      const cloak = main;
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if ((p.x === 3 || p.x === 4) && p.y >= 1 && p.y <= 6) return p.y % 2 ? cloth(scale(alt, 0.6)) : leather(alt); // laces
          if (p.y === 8) return p.x === 3 || p.x === 4 ? metal(glow) : leather(scale(alt, 0.8));
        }
        if (isSide(p) && p.y === 8) return leather(scale(alt, 0.8));
        return leather(alt); // leather jerkin
      });
      for (const a of arms) paint(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return leather(scale(alt, 0.7)); // gloves
        if (p.y >= 6) return leather(p.y === 6 ? scale(alt, 1.2) : alt); // bracers
        return cloth(scale(cloak, 0.8));
      });
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 7) return leather(p.y === 7 && isSide(p) ? scale(LEATHER, 1.3) : LEATHER); // boots
        return cloth(scale(alt, 0.55));
      });
      // the cloak: over the shoulders, down the back, hanging open at the front, with a clasp
      paint(O.jacket, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(cloak);
        if (p.face === 'back') return cloth(p.x % 3 === 1 ? scale(cloak, 0.85) : cloak); // folds
        if (p.face === 'front') {
          if (p.y === 0 && (p.x === 1 || p.x === 6)) return metal(glow); // clasp
          return p.x === 0 || p.x === 7 ? cloth(cloak) : null;
        }
        return p.y <= 3 || p.fd >= 2 ? cloth(cloak) : null;
      }, false);
      for (const o of pants) paint(o, (p) => (p.face === 'back' && p.y <= 5 ? cloth(p.y === 5 ? scale(cloak, 0.8) : cloak) : null), false); // cloak tail
      for (const s of sleeves) paint(s, (p) => (p.face !== 'bottom' && (p.face === 'top' || p.y <= 2) ? cloth(cloak) : null), false); // cloak over the shoulders
      // quiver and bow over the cloak
      paint(O.jacket, (p) => {
        if (p.face === 'back' && Math.abs(p.x - (1 + p.y * 0.5)) < 0.8 && p.y <= 9) return leather(alt);
        if (p.face === 'top' && p.x >= 1 && p.x <= 2 && p.y <= 1) return cloth(p.x === 1 ? WHITE : hex('#3a6a3a'));
        return null;
      }, false);
      if (c.flag2) {
        // a scarf over the nose and mouth
        const scarf = (p: Px): Paint => (p.face !== 'top' && p.face !== 'bottom' && p.y >= 5 ? cloth(p.y === 5 ? scale(accent, 1.15) : accent) : null);
        paint(B.head, (p) => (p.face === 'front' ? scarf(p) : null));
        paint(O.hat, (p) => (p.face === 'front' ? scarf(p) : null), false);
      }
      if (c.flag) { hood(cloak); hoodShadow(); }
      break;
    }

    case 'paladin': {
      const helm = c.variant === 'greatHelm';
      const plate = (b: Box, p: Px, col: RGB = main): Paint => {
        const [x, y] = at(b, p);
        return metal(hash(x, y, sd) < 0.03 ? scale(col, 1.15) : col);
      };
      if (helm) {
        let opening = false;
        const greatHelm = (b: Box, p: Px): Paint => {
          opening = false;
          if (p.face === 'front') {
            const m = mx(p.x);
            if (p.y === 3 && m >= 1) { opening = true; return flat(NEAR_BLACK); } // eye slit
            if (p.y >= 5 && p.y <= 6 && m >= 1 && m <= 2 && (p.x + p.y) % 2 === 0) { opening = true; return flat(NEAR_BLACK); } // breaths
            if ((p.x === 3 || p.x === 4) && p.y >= 4) return metal(accent); // brass nose bar
          }
          if (p.face !== 'bottom' && p.y === 2) return metal(accent); // brow band
          return plate(b, p);
        };
        paint(B.head, (p) => greatHelm(B.head, p));
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          const pt = greatHelm(O.hat, p);
          return opening ? null : pt;
        }, false);
        if (c.flag) paint(O.hat, (p) => (p.face === 'top' && (p.x === 3 || p.x === 4) ? cloth(alt) : null), false); // plume ridge
      } else {
        // a mail coif framing the face
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'front') return p.y <= 1 || p.x === 0 || p.x === 7 || p.y === 7 ? mail(O.hat, p, scale(main, 0.9)) : null;
          return mail(O.hat, p, scale(main, 0.9));
        }, false);
      }
      // mail under a tabard with the emblem
      paint(B.body, (p) => {
        if ((p.face === 'front' || p.face === 'back') && p.x >= 1 && p.x <= 6) {
          if (p.y === 8) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(accent) : leather(LEATHER);
          if (p.face === 'front' && emblemAt(c.pattern, p.x, p.y)) return cloth(glow);
          return cloth(p.x === 1 || p.x === 6 ? scale(alt, 0.82) : alt);
        }
        if (isSide(p) && p.y === 8) return leather(LEATHER);
        return mail(B.body, p, scale(main, 0.85));
      });
      paint(O.jacket, (p) => {
        if (p.face === 'top') return p.x <= 1 || p.x >= 6 ? plate(O.jacket, p) : null;
        if (p.face === 'front' && p.y === 0 && p.x >= 1 && p.x <= 6) return plate(O.jacket, p, accent); // gorget
        if (isSide(p) && p.face !== 'front' && p.face !== 'back' && p.y <= 6) return plate(O.jacket, p); // side plates
        return null;
      }, false);
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 9 ? plate(a, p) : mail(a, p, scale(main, 0.85))));
      for (const s of sleeves) paint(s, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top' || p.y <= 3) return plate(s, p, p.y === 3 && isSide(p) ? accent : main); // pauldrons
        if (p.y >= 7 && p.y <= 10) return plate(s, p, p.y === 7 && isSide(p) ? accent : main); // vambraces
        return null;
      }, false);
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 6 ? plate(l, p) : mail(l, p, scale(main, 0.85))));
      for (const o of pants) paint(o, (p) => {
        if (p.face === 'top' || p.face === 'bottom') return null;
        if ((p.face === 'front' || p.face === 'back') && p.y <= 3) return cloth(p.y === 3 ? scale(alt, 0.8) : alt); // tabard skirt
        if (p.y >= 5 && p.y <= 6) return plate(o, p, p.y === 5 ? accent : main); // knee cops
        if (p.face === 'front' && p.y >= 7 && p.y <= 10) return plate(o, p); // greaves
        return null;
      }, false);
      break;
    }

    case 'necromancer': {
      const rune = (x: number, y: number) => (x === 3 || x === 4) && y >= 2 && y <= 6 ? y % 2 === 0 : false;
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if (rune(p.x, p.y)) return flat(glow); // glowing runes down the front
          if (p.y === 8) return p.x === 3 || p.x === 4 ? flat(BONE) : cloth(accent); // skull clasp on a sash
          if (p.x === 2 || p.x === 5) return cloth(accent); // trim
        }
        if (isSide(p) && p.y === 8) return cloth(accent);
        return mot(B.body, p, main, 0.04);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? { c: h.skin, m: 'skin' } : mot(a, p, main, 0.04)));
      // wide sleeves and a long robe on the outer layer
      for (const s of sleeves) paint(s, (p) => (isSide(p) && p.y >= 6 && p.y <= 10 ? cloth(p.y === 10 ? accent : scale(main, 0.95)) : null), false);
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 11 ? leather(BOOT) : mot(l, p, main, 0.04)));
      for (const o of pants) paint(o, (p) => (isSide(p) && p.y <= 10 ? cloth(p.y === 10 ? accent : p.x % 2 ? scale(main, 0.9) : main) : null), false);
      // a mantle over the shoulders
      paint(O.jacket, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(scale(main, 1.15));
        return p.y <= 1 ? cloth(p.y === 1 ? accent : scale(main, 1.15)) : null;
      }, false);
      if (c.flag) {
        // a skull on the left shoulder
        paint(O.leftSleeve, (p) => {
          if (p.face === 'bottom' || p.y > 3) return null;
          if (p.face === 'front' && p.y === 1 && (p.x === 1 || p.x === 2)) return flat(NEAR_BLACK); // eye sockets
          if (p.face === 'front' && p.y === 3 && p.x % 2 === 0) return flat(scale(BONE, 0.6)); // teeth
          return { c: scale(BONE, p.face === 'top' ? 1.05 : p.y === 3 ? 0.85 : 1), m: 'flat' };
        }, false);
      }
      if (c.flag2) {
        hood(scale(main, 1.1));
        // eyes glowing from the shadow of the hood
        paint(B.head, (p) => {
          if (p.face !== 'front' || p.y > 4) return null;
          if (p.y === 4 && (mx(p.x) === 1 || mx(p.x) === 2)) return flat(mx(p.x) === 2 ? glow : mix(glow, NEAR_BLACK, 0.5));
          return { c: scale(h.skin, 0.4), m: 'skin' };
        });
      }
      break;
    }

    case 'barbarian': {
      // bare chest with crossed leather straps, a belt with an iron buckle
      paint(B.body, (p) => {
        const strap = Math.abs(p.x - p.y * 0.75) < 0.7 || Math.abs(7 - p.x - p.y * 0.75) < 0.7;
        if ((p.face === 'front' || p.face === 'back') && strap && p.y <= 7) return leather(alt);
        if (p.y === 8) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(glow) : leather(scale(alt, 0.85));
        if (p.y >= 9) return fur(B.body, p); // fur kilt
        return { c: p.face === 'front' && p.y === 3 && (p.x === 2 || p.x === 5) ? scale(h.skin, 0.88) : h.skin, m: 'skin' };
      });
      for (const a of arms) paint(a, (p) => (p.face !== 'bottom' && p.y >= 7 && p.y <= 9 ? leather(p.y === 8 && isSide(p) && p.x % 2 ? glow : alt) : skin)); // studded bracers
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 8 ? fur(l, p, scale(main, 0.9)) : leather(scale(alt, 0.8))));
      for (const o of pants) paint(o, (p) => (isSide(p) && (p.y <= 2 || p.y === 8) ? fur(o, p) : null), false); // kilt and boot tops
      // a fur mantle over both shoulders
      paint(O.jacket, (p) => (p.face === 'bottom' ? null : p.face === 'top' || p.y <= 2 ? fur(O.jacket, p) : null), false);
      for (const s of sleeves) paint(s, (p) => (p.face === 'bottom' ? null : p.face === 'top' || p.y <= 2 ? fur(s, p) : null), false);
      if (c.flag2) {
        // war paint across the eyes
        paint(B.head, (p) => (p.face === 'front' && p.y === 5 && (mx(p.x) === 0 || mx(p.x) === 1) ? flat(accent) : null));
      }
      if (c.flag) {
        // an iron cap with horns and a nose guard
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if ((p.face === 'right' || p.face === 'left') && ((p.y === 0 && p.fd === 2) || (p.y === 1 && p.fd >= 2 && p.fd <= 3) || (p.y === 2 && p.fd >= 3 && p.fd <= 4))) {
            return { c: p.y === 0 ? hex('#ece4d0') : hex('#d8ceb4'), m: 'flat' }; // horns
          }
          if (p.face === 'top') return metal(glow);
          if (p.y <= 1) return metal(p.y === 1 ? scale(glow, 0.8) : glow);
          if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y <= 4) return metal(glow); // nose guard
          return null;
        }, false);
      }
      break;
    }

    case 'rogue': {
      paint(B.body, (p) => {
        if (p.face === 'front') {
          if (Math.abs(p.x - (7 - p.y * 0.8)) < 0.6 && p.y <= 8) return leather(scale(main, 0.6)); // strap
          if (p.y === 8) return cloth(accent); // sash
          if (p.y === 9 && p.x === 1) return metal(glow); // dagger hilt
          if (p.y >= 10 && p.x === 1) return leather(scale(main, 0.6)); // sheath
        }
        if (isSide(p) && p.y === 8) return cloth(accent);
        return leather(main); // fitted leather armour
      });
      for (const a of arms) paint(a, (p) => {
        if (p.face === 'bottom' || p.y >= 10) return leather(scale(main, 0.7));
        if (p.y >= 6) return leather(p.y === 6 || p.y === 9 ? scale(main, 1.25) : main); // bracers
        return cloth(alt);
      });
      for (const l of legs) paint(l, (p) => {
        if (p.face === 'bottom' || p.y >= 6) return leather(p.y === 6 && isSide(p) ? scale(main, 1.2) : scale(main, 0.8)); // soft boots
        return cloth(alt);
      });
      paint(O.leftSleeve, (p) => (p.face !== 'bottom' && (p.face === 'top' || p.y <= 2) ? leather(p.y === 2 && isSide(p) ? scale(main, 1.25) : main) : null), false); // one pauldron
      paint(O.rightPants, (p) => (isSide(p) && p.y === 2 ? leather(scale(main, 0.6)) : p.face === 'front' && p.x === 1 && p.y >= 1 && p.y <= 4 ? metal(p.y === 1 ? glow : scale(glow, 0.7)) : null), false); // thigh dagger
      if (c.flag) {
        // a mask over the lower face
        const mask = (p: Px): Paint => (p.face !== 'top' && p.face !== 'bottom' && p.y >= 5 ? cloth(p.y === 5 ? scale(alt, 1.3) : alt) : null);
        paint(B.head, (p) => (p.face === 'front' ? mask(p) : null));
        paint(O.hat, (p) => (p.face === 'front' || p.face === 'right' || p.face === 'left' ? mask(p) : null), false);
      }
      if (c.flag2) { hood(alt); hoodShadow(); }
      break;
    }
  }
}
