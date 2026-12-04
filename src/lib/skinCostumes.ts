/**
 * Sci-fi and fantasy themes. Most are costumes painted over a normal human skin
 * (so skin tone, face and hair still vary underneath); the robot is a full body.
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  colorDistance, faceRect, hash, hex, hsl, jitter, mix, mottle, pick, pickDistinct, randInt, scale, weighted,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';

import { POP_GROUPS, POP_VARIANTS, adaptPopHuman, genPopColors, isPopKind, paintPopCostume, popRerolls, type PopKind } from './skinPop.ts';

export type CostumeKind = 'astronaut' | 'cyborg' | 'robot' | 'alien' | 'knight' | 'wizard' | 'ninja' | PopKind;
export const SCIFI_KINDS: CostumeKind[] = ['astronaut', 'cyborg', 'robot', 'alien'];
export const FANTASY_KINDS: CostumeKind[] = ['knight', 'wizard', 'ninja'];

/** Costume categories, in picker order. */
export const COSTUME_GROUPS: { id: string; label: string; kinds: CostumeKind[] }[] = [
  { id: 'scifi', label: 'Sci-fi', kinds: SCIFI_KINDS },
  { id: 'fantasy', label: 'Fantasy', kinds: FANTASY_KINDS },
  ...POP_GROUPS,
];

export interface CostumeSpec {
  kind: CostumeKind;
  variant: string;
  /** main = suit/armor/robe/metal, alt = trim/joints/wraps, accent = details, glow = lights/visor/plume */
  main: RGB;
  alt: RGB;
  accent: RGB;
  glow: RGB;
  pattern: number;
  /** Kind-specific switches (visor down, closed helm, beard, hood, headband, ...) */
  flag: boolean;
  flag2: boolean;
}

/** The parts of the human spec a costume may adjust. Kept structural to avoid a circular import. */
export interface HumanLike {
  /** 'female' or 'male' (unset on older specs) */
  gender?: string;
  skin: RGB;
  hair: { style: string; color: RGB; flip: boolean };
  face: { eyes: string; eyeColor: RGB; brows: boolean; mouth: string; facialHair: string; blush: boolean; accessory: string; accessoryColor: RGB };
  outfit: { top: string; topColor: RGB; accent: RGB; bottom: string; bottomColor: RGB; tucked: boolean };
}

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

const METALS = ['#a9adb3', '#8a9099', '#cfd3d8', '#d4b04a', '#6f7782'].map(hex);
const HERALDRY = ['#a8232e', '#24408f', '#1f6b3a', '#5b2a7a', '#1d1d22', '#c9a227', '#e8e4da'].map(hex);
const ROBES = ['#2b2f7a', '#5a2a82', '#7a1f2b', '#1f5c4a', '#3a3a44', '#6b4a2a', '#d9d4c7', '#1d3d6b'].map(hex);
const NINJA = ['#1b1b20', '#1d2436', '#3a1418', '#1e2e22', '#2b2b2f', '#e9e6df'].map(hex);
const SUITS = ['#e8e9ec', '#e8e9ec', '#e06a2a', '#c9ccd1', '#2d3a5e', '#d9c27a'].map(hex);
const VISORS = ['#d8a83a', '#3a6fd8', '#26303a', '#7a3ad8', '#2aa39a'].map(hex);
const GLOWS = [hsl(190, 95, 58), hsl(0, 90, 55), hsl(130, 85, 50), hsl(45, 95, 55), hsl(290, 85, 62)];
const ALIEN_SKIN = ['#7fbf6a', '#9aa7b0', '#a48ad1', '#6fb3c9', '#c4d36a', '#8fd1b0'].map(hex);

const randomHue = (rng: Rng, s: number, l: number) => hsl(randInt(rng, 0, 359), s, l);

/** New colors for a costume (keeps kind/variant/flags). */
export function genCostumeColors(rng: Rng, wild: boolean, c: CostumeSpec, skin: RGB) {
  const k = c.kind;
  if (isPopKind(k)) return genPopColors(rng, wild, c, skin);
  if (k === 'astronaut') {
    c.main = wild ? randomHue(rng, 55, 60) : pick(rng, SUITS);
    c.alt = pickDistinct(() => pick(rng, [hex('#5a5f69'), hex('#3d4048'), hex('#9aa0a8'), hex('#e06a2a'), hex('#2d3a5e')]), [c.main], 90);
    c.accent = pickDistinct(() => pick(rng, [hex('#c8302f'), hex('#2f6db5'), hex('#e0b030'), hex('#37a35c')]), [c.main], 90);
    c.glow = pick(rng, VISORS);
  } else if (k === 'cyborg') {
    c.main = pick(rng, METALS.slice(0, 3));
    c.alt = scale(c.main, 0.55);
    c.glow = wild ? randomHue(rng, 95, 60) : pick(rng, GLOWS);
    c.accent = pick(rng, [hex('#1c1d22'), hex('#2a2f3a'), hex('#3a2a2a')]);
  } else if (k === 'robot') {
    c.main = c.variant === 'white' ? hex('#e6e8ec') : c.variant === 'gold' ? jitter(rng, 45, 60, 52)
      : wild ? randomHue(rng, 45, 50) : pick(rng, [hex('#9aa0a8'), hex('#7d8794'), hex('#a8a090'), hex('#6c7a89')]);
    c.alt = c.variant === 'white' ? (wild ? randomHue(rng, 70, 50) : pick(rng, [hex('#2f6db5'), hex('#c8302f'), hex('#3a3d44'), hex('#e0702a')])) : scale(c.main, 0.5);
    c.glow = wild ? randomHue(rng, 95, 60) : pick(rng, GLOWS);
    c.accent = hex('#22252c');
  } else if (k === 'alien') {
    c.main = wild ? randomHue(rng, 60, 45) : pick(rng, [hex('#c7ccd4'), hex('#2a2d35'), hex('#3a6fd8'), hex('#8a2be2'), hex('#c06030'), hex('#e0e0e0')]);
    c.alt = pickDistinct(() => (wild ? randomHue(rng, 80, 55) : pick(rng, [hex('#e0b030'), hex('#2fd0c0'), hex('#c8302f'), hex('#7fe060'), hex('#e8e8e8')])), [c.main, skin], 100);
    c.accent = scale(c.alt, 0.7);
    c.glow = pick(rng, [NEAR_BLACK, NEAR_BLACK, hex('#10203a'), hex('#2a0f2f')]);
  } else if (k === 'knight') {
    c.main = pick(rng, METALS);
    c.alt = wild ? randomHue(rng, 65, 40) : pickDistinct(() => pick(rng, HERALDRY), [c.main], 90);
    c.accent = pickDistinct(() => pick(rng, [hex('#e0b030'), hex('#f0f0ea'), hex('#1d1d22'), hex('#c8302f')]), [c.alt], 110);
    c.glow = pickDistinct(() => pick(rng, [...HERALDRY, hex('#f0f0ea')]), [c.main], 100);
  } else if (k === 'wizard') {
    c.main = wild ? randomHue(rng, 60, 40) : pick(rng, ROBES);
    c.alt = pickDistinct(() => pick(rng, [hex('#e0b030'), hex('#c9ccd1'), hex('#e8e4da'), hex('#7a1f2b'), hex('#2fa3a3')]), [c.main], 110);
    c.accent = pickDistinct(() => pick(rng, [hex('#f2d55a'), hex('#e8e8f0'), hex('#9fe0ff')]), [c.main], 120);
    c.glow = c.alt;
  } else {
    c.main = wild ? randomHue(rng, 55, 28) : pick(rng, NINJA);
    c.alt = pickDistinct(() => pick(rng, [hex('#8d8f94'), hex('#5a5f69'), hex('#d8d4c8'), hex('#3d3d44')]), [c.main], 70);
    c.accent = pickDistinct(() => pick(rng, [hex('#c8302f'), hex('#e8e4da'), hex('#e0b030'), hex('#2f6db5'), hex('#1b1b20')]), [c.main], 110);
    c.glow = c.accent;
  }
}

const VARIANTS: Record<CostumeKind, Record<string, number>> = {
  ...POP_VARIANTS,
  astronaut: { suit: 100 },
  cyborg: { tech: 100 },
  robot: { steel: 40, white: 30, gold: 15, rusty: 15 },
  alien: { grey: 100 },
  knight: { plate: 100 },
  wizard: { robe: 100 },
  ninja: { shinobi: 100 },
};

/** New style for a costume: variant, layout pattern and switches. */
/** Variants that belong to one look (a queen's gown, a swimsuit), keyed by costume kind. */
const GENDER_VARIANTS: Partial<Record<CostumeKind, Record<string, string>>> = {
  royal: { female: 'queen', male: 'king' },
  swimmer: { female: 'suit', male: 'trunks' },
};

export function genCostumeStyle(rng: Rng, c: CostumeSpec, gender?: string) {
  c.variant = (gender && GENDER_VARIANTS[c.kind]?.[gender]) || weighted(rng, VARIANTS[c.kind]);
  c.pattern = randInt(rng, 0, 2);
  c.flag = rng() < 0.5;
  c.flag2 = rng() < 0.5;
}

/** Face/hair tweaks a costume needs (alien eyes, wizard beard, no sunglasses under helmets, ...). */
export function adaptHuman(rng: Rng, wild: boolean, kind: CostumeKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  adaptCostumeHuman(rng, wild, kind, h, parts);
  if (h.gender === 'female') h.face.facialHair = 'none'; // costumes add beards and moustaches only to male looks
}

function adaptCostumeHuman(rng: Rng, wild: boolean, kind: CostumeKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (isPopKind(kind)) return adaptPopHuman(rng, wild, kind, h, parts);
  if (kind === 'alien') {
    if (parts.skin) h.skin = wild ? randomHue(rng, 45, 60) : pick(rng, ALIEN_SKIN);
    if (parts.hair && rng() < 0.75) h.hair.style = 'bald';
    if (parts.face) Object.assign(h.face, { eyes: 'alien', brows: false, facialHair: 'none', blush: false, mouth: rng() < 0.5 ? 'line' : 'none' });
  }
  if (kind === 'wizard') {
    if (parts.hair && rng() < 0.6) {
      h.hair.style = pick(rng, ['long', 'long', 'sidePart', 'short']);
      h.hair.color = pick(rng, [hex('#e8e8e8'), hex('#b8b8b8'), hex('#8d8d8d')]);
    }
    if (parts.face) h.face.facialHair = 'none'; // the wizard beard is part of the costume
  }
  if (parts.face) {
    if (kind !== 'cyborg' && kind !== 'alien' && kind !== 'wizard') h.face.accessory = 'none';
    else if (h.face.accessory === 'beanie') h.face.accessory = 'none';
    if (kind === 'ninja' || kind === 'astronaut' || kind === 'knight') h.face.facialHair = 'none';
  }
  if (kind === 'cyborg' && parts.outfit) {
    // dark techwear under the implants
    h.outfit.topColor = pick(rng, [hex('#22252c'), hex('#2d3a5e'), hex('#3a3d44'), hex('#1f2a2a')]);
    h.outfit.bottomColor = pick(rng, [hex('#26262b'), hex('#3d3d44'), hex('#2b3a55')]);
    h.outfit.top = pick(rng, ['tshirt', 'jacket', 'longsleeve', 'hoodie']);
  }
}

export function genCostume(rng: Rng, wild: boolean, kind: CostumeKind, h: HumanLike): CostumeSpec {
  const c: CostumeSpec = { kind, variant: '', main: WHITE, alt: WHITE, accent: WHITE, glow: WHITE, pattern: 0, flag: false, flag2: false };
  genCostumeStyle(rng, c, h.gender);
  adaptHuman(rng, wild, kind, h, { skin: true, hair: true, face: true, outfit: true });
  genCostumeColors(rng, wild, c, h.skin);
  return c;
}

/** Re-roll buttons that visibly change something for this costume. */
export function costumeRerolls(c: CostumeSpec, hairVisible: boolean): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  if (isPopKind(c.kind)) return popRerolls(c);
  switch (c.kind) {
    case 'robot': return ['face', 'outfit', 'colors'];
    case 'astronaut': return c.flag ? ['outfit', 'colors'] : ['skin', 'face', 'outfit', 'colors'];
    case 'knight': return c.flag ? ['outfit', 'colors'] : ['skin', 'face', 'outfit', 'colors'];
    case 'ninja': return ['skin', 'face', 'outfit', 'colors'];
    default: return hairVisible ? ['skin', 'hair', 'face', 'outfit', 'colors'] : ['skin', 'face', 'outfit', 'colors'];
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const at = (b: Box, p: Px): [number, number] => {
  const [fx, fy] = faceRect(b, p.face);
  return [fx + p.x, fy + p.y];
};
const metal = (c: RGB): Paint => ({ c, m: 'metal' });
const cloth = (c: RGB): Paint => ({ c, m: 'cloth' });
const flat = (c: RGB): Paint => ({ c, m: 'flat' });
const isSide = (p: Px) => p.face !== 'top' && p.face !== 'bottom';
const mirrorX = (x: number) => (x <= 3 ? x : 7 - x);

/** Paint a costume over an already-rendered human skin. Painters return null to keep what's underneath. */
export function paintCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];

  switch (c.kind) {
    case 'astronaut': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 9) return cloth(alt); // belt
        if (p.face === 'front' && p.y >= 2 && p.y <= 4 && p.x >= 2 && p.x <= 5) {
          // chest control panel
          if (p.y === 3 && p.x === 3) return flat(accent);
          if (p.y === 3 && p.x === 4) return flat(hsl(130, 80, 50));
          if (p.y === 4) return flat(p.x % 2 ? hex('#9aa0a8') : hex('#5a5f69'));
          return flat(hex('#3a3d44'));
        }
        if (p.face === 'front' && p.y === 2 && p.x === 6) return flat(accent); // mission patch
        if (p.face === 'back' && p.y >= 1 && p.y <= 8 && p.x >= 1 && p.x <= 6) {
          if ((p.y === 3 || p.y === 5 || p.y === 7) && p.x >= 2 && p.x <= 5) return cloth(scale(main, 0.65));
          return cloth(c.flag2 && (p.x === 1 || p.x === 6) ? accent : scale(main, 0.88)); // backpack
        }
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(alt) : p.y === 1 && isSide(p) ? cloth(accent) : cloth(main)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(scale(alt, 0.8)) : p.y === 9 ? cloth(alt) : p.y === 5 && isSide(p) ? cloth(scale(main, 0.88)) : cloth(main)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return metal(scale(main, 1.04));
        if (p.face === 'front') {
          if (p.y <= 1 || p.y === 7 || p.x === 0 || p.x === 7) return metal(main);
          if (!c.flag) return null; // visor up: face visible
          if (p.y === 2 && (p.x === 1 || p.x === 2)) return flat(mix(c.glow, WHITE, 0.6)); // reflection
          return flat(p.y === 6 ? scale(glow, 0.8) : glow);
        }
        if ((p.face === 'right' || p.face === 'left') && p.y >= 3 && p.y <= 5 && p.fd >= 3 && p.fd <= 5) return metal(alt);
        if (p.face === 'back' && p.y >= 5 && p.y <= 6 && p.x >= 2 && p.x <= 5) return metal(alt);
        return metal(main);
      }, false);
      break;
    }

    case 'cyborg': {
      const left = c.flag; // implant on the viewer's left half of the face (character's right)
      const onImplant = (x: number) => (left ? x <= 3 : x >= 4);
      paint(B.head, (p) => {
        if (p.face === 'front' && onImplant(p.x) && p.y >= 1 && p.y <= 6) {
          const mx = mirrorX(p.x);
          if (p.y === 4 && mx === 2) return flat(glow);
          if (p.y === 4 && mx === 1) return flat(scale(glow, 0.55));
          if (mx === 3) return metal(scale(main, 0.7)); // seam
          return metal(p.y === 1 || p.y === 6 ? scale(main, 0.85) : main);
        }
        const side = left ? 'right' : 'left';
        if (p.face === side && p.y >= 1 && p.y <= 6 && p.fd <= 4) {
          if (p.y === 3 && p.fd >= 1 && p.fd <= 3) return flat(scale(glow, 0.8)); // circuit line
          return metal(p.fd === 4 ? scale(main, 0.7) : main);
        }
        return null;
      });
      paint(B.body, (p) => {
        if (p.face !== 'front' || p.y < 1 || p.y > 5 || p.x < 1 || p.x > 6) return null;
        if (p.y === 3 && (p.x === 3 || p.x === 4)) return flat(glow);
        if (c.pattern === 1 && (p.y === 2 || p.y === 4) && p.x !== 3 && p.x !== 4) return metal(alt); // vents
        if (c.pattern === 2 && (p.x === 1 || p.x === 6)) return null; // narrow plate
        return metal(p.y === 1 || p.y === 5 ? scale(main, 0.85) : main);
      });
      const arm = c.flag2 ? B.rightArm : B.leftArm;
      paint(arm, (p) => {
        if (!isSide(p)) return metal(p.face === 'bottom' ? alt : main);
        if (p.y === 4 || p.y === 8) return metal(alt); // joints
        if (p.y >= 10) return metal(scale(alt, 1.2)); // hand
        if (p.face === 'front' && p.x === 1 && p.y >= 1 && p.y <= 3) return flat(glow);
        return metal(main);
      });
      break;
    }

    case 'alien': {
      paint(B.head, (p) => {
        if (p.face !== 'front') return null;
        const mx = mirrorX(p.x);
        if ((p.y === 3 || p.y === 4) && (mx === 1 || mx === 2)) return flat(p.y === 3 && mx === 1 ? mix(glow, WHITE, 0.55) : glow);
        if (p.y === 5 && mx === 2) return flat(glow);
        if (p.y === 5 && (p.x === 3 || p.x === 4)) return { c: h.skin, m: 'skin' }; // no nose
        return null;
      });
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 8) return p.face === 'front' && (p.x === 3 || p.x === 4) ? flat(alt) : cloth(accent);
        if (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return cloth(alt);
        if (p.face === 'front' && p.x === 3 && p.y <= 7) return cloth(scale(main, 0.8)); // zip
        if ((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2)) return cloth(alt); // piping
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? null : p.y === 9 ? cloth(alt) : cloth(main)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 9) return cloth(scale(alt, 0.6));
          if ((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2)) return cloth(alt);
          return cloth(main);
        });
      }
      break;
    }

    case 'knight': {
      const plate = (b: Box, p: Px, f = 1) => {
        const [x, y] = at(b, p);
        return metal(mottle(scale(main, f), x, y, sd, 0.04));
      };
      const emblem = (x: number, y: number) => {
        if (c.pattern === 0) return ((x === 3 || x === 4) && y >= 2 && y <= 7) || (y === 4 && x >= 2 && x <= 5);
        if (c.pattern === 1) return y >= 2 && y <= 7 && (x === y - 1 || x === y - 2);
        return Math.abs(x - 3.5) + Math.abs(y - 4.5) <= 2;
      };
      paint(B.body, (p) => {
        if (p.y === 8 && isSide(p)) return p.face === 'front' && (p.x === 3 || p.x === 4) ? flat(hex('#d1b25a')) : cloth(hex('#4a3020'));
        if ((p.face === 'front' || p.face === 'back') && p.x >= 1 && p.x <= 6 && p.y >= 1) {
          if (p.face === 'front' && emblem(p.x, p.y)) return flat(accent);
          return cloth(p.y === 11 ? scale(alt, 0.85) : alt); // tabard
        }
        if (isSide(p) && (p.y === 4 || p.y === 8)) return plate(B.body, p, 0.85);
        return plate(B.body, p);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'bottom') return plate(a, p, 0.7);
          if (p.face === 'top' || p.y <= 1) return plate(a, p, 1.1); // pauldron
          if (p.y === 2) return plate(a, p, 0.78);
          if (p.y === 5) return plate(a, p, 0.85);
          if (p.y >= 9) return plate(a, p, 0.8); // gauntlet
          return plate(a, p);
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          if ((p.face === 'front' || p.face === 'back') && p.y <= 2) return cloth(alt);
          if (p.face === 'bottom' || p.y >= 10) return plate(l, p, 0.7);
          if (p.y === 4) return plate(l, p, 1.1);
          if (p.y === 5) return plate(l, p, 0.8);
          return plate(l, p);
        });
      }
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        const crest = c.flag2 && (p.x === 3 || p.x === 4);
        if (p.face === 'top') return crest ? cloth(glow) : metal(scale(main, 1.05));
        if (p.face === 'back') return crest && p.y === 0 ? cloth(glow) : p.y <= 6 ? metal(main) : null;
        if (p.face === 'front') {
          if (c.flag) {
            // closed helm: eye slit and breathing holes
            if (p.y === 3 && p.x >= 1 && p.x <= 6) return flat(scale(main, 0.22));
            if ((p.y === 5 || p.y === 6) && (p.x === 2 || p.x === 5)) return flat(scale(main, 0.35));
            return metal(p.y === 0 ? scale(main, 1.1) : main);
          }
          if (p.y <= 1 || p.x === 0 || p.x === 7) return metal(main);
          if ((p.x === 3 || p.x === 4) && p.y <= 4) return metal(scale(main, 0.9)); // nose guard
          return null;
        }
        return p.y <= (c.flag ? 7 : 6) ? metal(main) : null;
      }, false);
      break;
    }

    case 'wizard': {
      const density = [0.05, 0.09, 0.0][c.pattern];
      const robe = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return hash(x, y, sd) < density ? flat(accent) : cloth(main);
      };
      const beard = c.flag && h.gender !== 'female' ? (colorDistance(h.hair.color, h.skin) > 90 && h.hair.style !== 'bald' ? h.hair.color : hex('#e6e6e6')) : null;
      if (beard) {
        paint(B.head, (p) => {
          if (p.face === 'bottom') return { c: beard, m: 'hair' };
          if (p.face === 'front' && p.y >= 5 && p.x >= 1 && p.x <= 6 && !(p.y === 5 && (p.x === 3 || p.x === 4))) {
            if (p.y === 6 && (p.x === 3 || p.x === 4)) return flat(scale(beard, 0.6));
            return { c: beard, m: 'hair' };
          }
          if ((p.face === 'right' || p.face === 'left') && p.fd <= 1 && p.y >= 5) return { c: beard, m: 'hair' };
          return null;
        });
      }
      paint(B.body, (p) => {
        if (beard && p.face === 'front' && ((p.y <= 2 && p.x >= 2 && p.x <= 5) || (p.y === 3 && (p.x === 3 || p.x === 4)))) return { c: beard, m: 'hair' };
        if (p.y === 7 && isSide(p)) return cloth(alt); // sash
        if (p.face === 'front' && (p.x === 3 || p.x === 4)) return cloth(alt); // trim
        return robe(B.body, p);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? null : p.y === 9 ? cloth(alt) : robe(a, p)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(hex('#3a2a1e')) : p.y === 9 ? cloth(alt) : robe(l, p)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return cloth(main);
        if (c.flag2) {
          // hood framing the face
          if (p.face === 'front') return p.y <= 1 || p.x === 0 || p.x === 7 ? cloth(main) : null;
          if ((p.face === 'right' || p.face === 'left') && p.fd === 0 && p.y >= 2) return cloth(scale(main, 0.8));
          return cloth(main);
        }
        // hat with a band and a star
        if (p.y <= 1) return p.face === 'front' && p.y === 1 && p.x === 3 ? flat(accent) : cloth(main);
        if (p.y === 2) return cloth(alt);
        return null;
      }, false);
      break;
    }

    case 'ninja': {
      paint(B.head, (p) => {
        // mask everywhere except an eye band
        if (p.face === 'front' && (p.y === 3 || p.y === 4) && p.x >= 1 && p.x <= 6) return null;
        return cloth(p.face === 'front' && p.y >= 5 ? scale(main, 0.9) : main);
      });
      paint(B.body, (p) => {
        if (p.y === 8 && isSide(p)) return cloth(accent); // sash
        if (p.face === 'front' && (p.y === 9 || p.y === 10) && (p.x === 5 || p.x === 6)) return cloth(scale(accent, 0.85)); // knot
        if (p.face === 'front' && p.y <= 2) {
          if (p.x === 2 + p.y || p.x === 5 - p.y) return cloth(alt); // crossed collar
          if (p.x > 2 + p.y && p.x < 5 - p.y) return cloth(scale(main, 0.7));
        }
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(scale(main, 0.8)) : p.y >= 7 && isSide(p) ? cloth(p.y % 2 ? alt : scale(alt, 0.85)) : cloth(main)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(scale(main, 0.7)) : p.y >= 6 && isSide(p) ? cloth(p.y % 2 ? alt : scale(alt, 0.85)) : cloth(main)));
      if (c.flag) {
        paint(O.hat, (p) => {
          if (p.face === 'top' || p.face === 'bottom') return null;
          if (p.y === 2) return cloth(accent);
          if (p.face === 'back' && (p.x === 3 || p.x === 4) && p.y >= 3 && p.y <= 5) return cloth(scale(accent, 0.85)); // tails
          return null;
        }, false);
      }
      break;
    }

    case 'robot':
      break;
    default:
      paintPopCostume(paint, c, h, seed);
  }
}

/** Robots replace the whole body. */
export function renderRobot(paint: BoxPainter, c: CostumeSpec, seed: number) {
  const sd = seed & 0xffff;
  const { main, alt, glow } = c;
  const screen: RGB = hex('#1c1f26');
  const body = (b: Box, p: Px, f = 1): Paint => {
    const [x, y] = at(b, p);
    if (c.variant === 'rusty' && hash(x >> 1, y >> 1, sd + 4) < 0.22) return flat(mottle(hex('#8a4a26'), x, y, sd, 0.15));
    if (isSide(p) && p.y % 4 === 3 && p.face !== 'front') return metal(scale(main, 0.82 * f)); // panel seams
    return metal(mottle(scale(main, f), x, y, sd, 0.03));
  };

  paint(B.head, (p) => {
    if (p.face === 'front') {
      const { x, y } = p;
      if ((x === 0 || x === 7) && (y === 0 || y === 7)) return metal(scale(main, 1.15)); // rivets
      if (y >= 2 && y <= 6 && x >= 1 && x <= 6) {
        const mx = mirrorX(x);
        if (c.pattern === 0 && y === 3 && mx === 2) return flat(glow);
        if (c.pattern === 0 && y === 5 && x >= 2 && x <= 5) return flat(x % 2 ? scale(glow, 0.55) : screen);
        if (c.pattern === 1 && y === 3) return flat(mx === 1 ? scale(glow, 0.6) : glow);
        if (c.pattern === 1 && y === 5 && (x === 3 || x === 4)) return flat(scale(glow, 0.5));
        if (c.pattern === 2 && (y === 3 || y === 4) && (x === 3 || x === 4)) return flat(y === 3 && x === 3 ? mix(glow, WHITE, 0.5) : glow);
        if (c.pattern === 2 && y === 6 && x >= 2 && x <= 5) return flat(scale(glow, 0.4));
        return flat(screen);
      }
    }
    if (p.face === 'top' && p.x >= 2 && p.x <= 5 && p.y >= 2 && p.y <= 5) return metal(p.y % 2 ? scale(main, 0.7) : main); // vent
    if ((p.face === 'right' || p.face === 'left') && p.y >= 3 && p.y <= 4 && p.fd >= 3 && p.fd <= 4) return metal(alt); // ear bolt
    return body(B.head, p);
  });
  paint(B.body, (p) => {
    if (p.face === 'front') {
      if (c.flag && p.y >= 2 && p.y <= 5 && p.x >= 2 && p.x <= 5) {
        // chest display with a level meter
        return flat(p.y >= 5 - ((p.x * 3 + c.pattern) % 3) ? scale(glow, 0.9) : screen);
      }
      if (!c.flag && (p.y === 3 || p.y === 4) && (p.x === 3 || p.x === 4)) return flat(glow);
    }
    if (p.y === 9 && isSide(p)) return metal(alt); // waist joint
    return body(B.body, p);
  });
  for (const l of [B.rightArm, B.leftArm, B.rightLeg, B.leftLeg]) {
    paint(l, (p) => {
      if (isSide(p) && (p.y === 4 || p.y === 5)) return metal(p.y === 4 ? alt : scale(alt, 0.8)); // joints
      if (p.face === 'bottom' || p.y >= 10) return metal(scale(c.variant === 'white' ? alt : main, 0.75));
      if (c.variant === 'white' && p.y <= 1 && isSide(p)) return metal(alt); // colored shoulders/hips
      return body(l, p);
    });
  }
}
