/**
 * Procedural Minecraft skin generator.
 *
 * Skins are built from a `SkinSpec` (skin tone, hair, face, outfit) so parts can be
 * re-rolled independently. Rendering paints every face of every box at its exact UV
 * location in the 64x64 layout, so details wrap around the model consistently, and
 * `validateSkin` checks the result (no holes, nothing outside the UV map).
 *
 * Pure TypeScript with no DOM access, so it can be tested outside the browser.
 */

import { EVENT_HAIR } from './skinEvents.ts';
import {
  BASE_BOXES, NEAR_BLACK, OVERLAY_BOXES, WHITE, colorDistance, createPainter, desaturate, faceRect, hash, hex, hsl, jitter, luminance, makeRng, mix, mottle, pick, pickDistinct, randInt, scale, validateSkin, weighted,
  type Box, type Face, type Material, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
export { makeRng, colorDistance, BASE_BOXES, OVERLAY_BOXES, faceRect, validateSkin };
export type { RGB, Rng };
import { shadesOf } from './skinCamo.ts';
import { BLOCK_MAP } from './blockList.ts';
import {
  COSTUME_GROUPS, FANTASY_KINDS, SCIFI_KINDS, adaptHuman, costumeRerolls, genCostume, genCostumeColors, genCostumeStyle, paintCostume, renderRobot,
  type CostumeKind, type CostumeSpec,
} from './skinCostumes.ts';
export { SCIFI_KINDS, FANTASY_KINDS, COSTUME_GROUPS };
export { POP_LABELS } from './skinPop.ts';
export type { CostumeKind };
import { MOB_DEFS, MOB_DEF_MAP, beastRerolls, genBeast, genBeastColors, genBeastEyes, genBeastVariant, renderBeast, type BeastSpec, type MobGroup } from './skinBeasts.ts';
export type { MobGroup };

// ---------------------------------------------------------------------------
// Palettes
// ---------------------------------------------------------------------------

const SKIN_TONES = ['#f7dcc8', '#f0c9aa', '#e6b892', '#d9a47c', '#c98d64', '#b67652', '#9a5f3e', '#7d4a2f', '#623822', '#4a2a19'].map(hex);
const WILD_SKIN = ['#86b86e', '#6f97c9', '#93a88c', '#a283c4', '#b9d3df', '#d98f8f'].map(hex);
const HAIR = ['#1d1612', '#2f1f16', '#4a2e1d', '#6b4026', '#8c3a1c', '#b4561f', '#b8914a', '#dcbc6e', '#ece0bd', '#8d8d8d', '#d9d9d9'].map(hex);
const WILD_HAIR = ['#e05a9c', '#3c6fd8', '#37a35c', '#7d4cc6', '#25a7a7', '#c8302f', '#f0f0f0', '#f2b134'].map(hex);
const EYES = ['#3d2414', '#5a3a1e', '#2f6db5', '#3f87c9', '#4d8a3b', '#7b6a36', '#66788a', '#232323'].map(hex);
const WILD_EYES = ['#9b3bd6', '#d63b3b', '#e0b030', '#2fd0c0', '#ff6ec7'].map(hex);
const CLOTHES = [
  '#22304f', '#2e4a7d', '#3b6fb6', '#1f5c4a', '#3c7a3e', '#6b7a2e', '#7a1f2b', '#a8323e', '#c8662a',
  '#d6a23a', '#5a3d7a', '#8c4f9e', '#d98aa8', '#2d2d33', '#4a4a52', '#8d8f94', '#e8e6e0', '#3a8c8c', '#6e4a2f',
].map(hex);
const PANTS = ['#2b3a55', '#3b5279', '#5a77a3', '#26262b', '#3d3d44', '#6f6a5d', '#b8a47e', '#5b4330', '#4d5a36', '#7a7f87'].map(hex);
const SHOES = ['#1e1e22', '#3a2a1e', '#5e3f26', '#ededed', '#7a7f87', '#8c2a2a', '#2a3f73'].map(hex);
const BELTS = ['#2a1d14', '#1c1c1c', '#4a3020'].map(hex);
const BUCKLES = ['#d1b25a', '#c4c4c4'].map(hex);

// ---------------------------------------------------------------------------
// Spec
// ---------------------------------------------------------------------------

export type HairStyle = 'short' | 'sidePart' | 'long' | 'bob' | 'ponytail' | 'braid' | 'pigtails' | 'bun' | 'curly' | 'dreads' | 'sideBraid' | 'spiky' | 'buzz' | 'mohawk' | 'bald';
export type EyeStyle = 'classic' | 'big' | 'lashes' | 'dots' | 'hollow' | 'alien';
export type MouthStyle = 'none' | 'line' | 'lips' | 'smile' | 'grin' | 'smirk' | 'open';
export type FacialHair = 'none' | 'stubble' | 'mustache' | 'beard';
export type Accessory = 'none' | 'beanie' | 'sunglasses';
export type TopStyle = 'tshirt' | 'longsleeve' | 'hoodie' | 'jacket' | 'stripes' | 'tank';
export type BottomStyle = 'jeans' | 'pants' | 'shorts' | 'skirt';
export type Gender = 'female' | 'male';
/** What the randomizer is asked for: a specific look, or either. */
export type GenderChoice = 'any' | Gender;

export type MobKind = 'zombie' | 'skeleton' | 'creeper' | 'enderman' | 'spider';
/**
 * A specific kind ('human', a mob id such as 'cow', a costume such as 'robot') or a group to pick
 * from: 'mob', 'mob:<group>' (e.g. 'mob:nether'), 'scifi', 'fantasy', or 'any' for everything.
 */
export type Theme = string;
export const MOB_KINDS: MobKind[] = ['zombie', 'skeleton', 'creeper', 'enderman', 'spider'];

export interface MobEntry { id: string; label: string; group: MobGroup }

/** Hand-made mobs, plus their relatives that share a renderer with a fixed variant. */
const BESPOKE: (MobEntry & { kind: MobKind; variants: Record<string, number> })[] = [
  { id: 'zombie', label: 'Zombie', group: 'hostile', kind: 'zombie', variants: { classic: 1 } },
  { id: 'husk', label: 'Husk', group: 'hostile', kind: 'zombie', variants: { husk: 1 } },
  { id: 'drowned', label: 'Drowned', group: 'hostile', kind: 'zombie', variants: { drowned: 1 } },
  { id: 'skeleton', label: 'Skeleton', group: 'hostile', kind: 'skeleton', variants: { bone: 1 } },
  { id: 'stray', label: 'Stray', group: 'hostile', kind: 'skeleton', variants: { stray: 1 } },
  { id: 'bogged', label: 'Bogged', group: 'hostile', kind: 'skeleton', variants: { bogged: 1 } },
  { id: 'creeper', label: 'Creeper', group: 'hostile', kind: 'creeper', variants: { classic: 60, mossy: 25, charged: 15 } },
  { id: 'spider', label: 'Spider', group: 'hostile', kind: 'spider', variants: { classic: 60, marked: 40 } },
  { id: 'cave_spider', label: 'Cave spider', group: 'hostile', kind: 'spider', variants: { classic: 60, marked: 40 } },
  { id: 'wither_skeleton', label: 'Wither skeleton', group: 'nether', kind: 'skeleton', variants: { wither: 1 } },
  { id: 'enderman', label: 'Enderman', group: 'end', kind: 'enderman', variants: { classic: 65, suit: 35 } },
];
const BESPOKE_MAP = Object.fromEntries(BESPOKE.map((m) => [m.id, m]));

export const MOB_GROUPS: { id: MobGroup; label: string }[] = [
  { id: 'hostile', label: 'Hostile' }, { id: 'nether', label: 'Nether' }, { id: 'end', label: 'End' },
  { id: 'aquatic', label: 'Aquatic' }, { id: 'animals', label: 'Animals' }, { id: 'villagers', label: 'Villagers & golems' },
  { id: 'bosses', label: 'Bosses' },
];
/** Every mob, grouped in picker order. */
export const ALL_MOBS: MobEntry[] = MOB_GROUPS.flatMap((g) =>
  [...BESPOKE, ...MOB_DEFS].filter((m) => m.group === g.id).map(({ id, label, group }) => ({ id, label, group })));
const MOB_ENTRY_MAP: Record<string, MobEntry> = Object.fromEntries(ALL_MOBS.map((m) => [m.id, m]));
export const isMobKind = (k: string) => k in MOB_ENTRY_MAP;
export const mobLabel = (k: string) => MOB_ENTRY_MAP[k]?.label;
const mobId = (mob: MobSpec) => mob.alias ?? mob.kind;

export interface MobSpec {
  kind: MobKind;
  /** The mob this is shown as, when it differs from the renderer kind (e.g. 'husk' for a zombie). */
  alias?: string;
  /** Flavor within the kind, e.g. zombie: classic/drowned/husk; skeleton: bone/wither/stray. */
  variant: string;
  base: RGB;
  alt: RGB;
  eye: RGB;
  /** Small layout choice for eyes/markings (meaning depends on the kind). */
  pattern: number;
  /** Optional extras: helmet color, suit/robe/marking/aura flags. */
  extra: { helmet: RGB | null; flag: boolean; flag2: boolean };
  /** Zombie only: fraction of clothing pixels that are torn. */
  tear: number;
}

export interface SkinSpec {
  seed: number;
  /** Look of a human (or a costume worn by one); unset on older specs and on mobs. */
  gender?: Gender;
  mob?: MobSpec;
  beast?: BeastSpec;
  costume?: CostumeSpec;
  skin: RGB;
  hair: { style: HairStyle; color: RGB; flip: boolean };
  face: {
    eyes: EyeStyle; eyeColor: RGB; brows: boolean; mouth: MouthStyle;
    facialHair: FacialHair; blush: boolean; accessory: Accessory; accessoryColor: RGB;
    /** freckles across the cheeks; makeup: eyeshadow and lipstick colour (unset on older specs) */
    freckles?: boolean; makeup?: RGB | null;
  };
  outfit: {
    top: TopStyle; topColor: RGB; accent: RGB; tucked: boolean;
    bottom: BottomStyle; bottomColor: RGB; shoes: RGB; sole: RGB; belt: RGB; buckle: RGB;
  };
}

export type RerollPart = 'all' | 'skin' | 'hair' | 'face' | 'outfit' | 'colors';

const genSkin = (rng: Rng, wild: boolean): RGB =>
  wild && rng() < 0.35 ? pick(rng, WILD_SKIN) : pick(rng, SKIN_TONES);

const genHairColor = (rng: Rng, wild: boolean, skin: RGB): RGB =>
  pickDistinct(() => (wild && rng() < 0.5 ? pick(rng, WILD_HAIR) : pick(rng, HAIR)), [skin], 120);

const HAIR_STYLES: Record<Gender | 'any', Record<HairStyle, number>> = {
  any: { short: 22, sidePart: 18, long: 14, bob: 9, ponytail: 6, braid: 3, pigtails: 2, bun: 3, curly: 7, dreads: 4, sideBraid: 2, spiky: 9, buzz: 8, mohawk: 3, bald: 4 },
  female: { long: 26, bob: 16, ponytail: 13, braid: 8, pigtails: 7, bun: 7, curly: 9, dreads: 4, sideBraid: 6, sidePart: 10, short: 7, spiky: 4, buzz: 2, mohawk: 2, bald: 1 },
  male: { short: 27, sidePart: 20, buzz: 13, spiky: 11, long: 5, bob: 2, ponytail: 3, braid: 1, pigtails: 0, bun: 2, curly: 8, dreads: 6, sideBraid: 0, mohawk: 3, bald: 8 },
};

const genHair = (rng: Rng, wild: boolean, skin: RGB, g?: Gender): SkinSpec['hair'] => ({
  style: weighted<HairStyle>(rng, { ...HAIR_STYLES[g ?? 'any'], ...(wild ? { mohawk: 8 } : {}) }),
  color: genHairColor(rng, wild, skin),
  flip: rng() < 0.5,
});

const genEyeColor = (rng: Rng, wild: boolean, skin: RGB) =>
  pickDistinct(() => (wild && rng() < 0.4 ? pick(rng, WILD_EYES) : pick(rng, EYES)), [skin], 70);

/** Eyeshadow / lipstick colours. */
const MAKEUP = ['#c0305a', '#8a2a6a', '#d0587a', '#6a3a9a', '#2a5ab0', '#a05a3a', '#c88a30', '#2a8a7a'].map(hex);

const genFace = (rng: Rng, wild: boolean, skin: RGB, g?: Gender): SkinSpec['face'] => {
  const eyes = weighted<EyeStyle>(rng, g === 'female' ? { classic: 18, big: 22, lashes: 48, dots: 12, hollow: 0, alien: 0 }
    : g === 'male' ? { classic: 50, big: 18, lashes: 0, dots: 32, hollow: 0, alien: 0 }
    : { classic: 40, big: 20, lashes: 20, dots: 20, hollow: 0, alien: 0 });
  const facialHair = eyes === 'lashes' || g === 'female' ? 'none'
    : weighted<FacialHair>(rng, g === 'male' ? { none: 50, stubble: 18, mustache: 10, beard: 22 } : { none: 68, stubble: 12, mustache: 8, beard: 12 });
  const lips = g === 'female' ? 45 : g === 'male' ? 3 : eyes === 'lashes' ? 40 : 15;
  return {
    eyes,
    eyeColor: genEyeColor(rng, wild, skin),
    brows: rng() < 0.6,
    mouth: weighted<MouthStyle>(rng, { none: 20, line: 26, lips, smile: 26, grin: 10, smirk: 8, open: 3 }),
    facialHair,
    blush: g === 'female' || eyes === 'lashes' ? rng() < 0.5 : rng() < 0.12,
    accessory: weighted<Accessory>(rng, { none: 72, beanie: 15, sunglasses: 13 }),
    accessoryColor: pick(rng, CLOTHES),
    freckles: rng() < 0.16,
    makeup: rng() < (g === 'female' ? 0.35 : eyes === 'lashes' ? 0.25 : 0.03) ? pick(rng, MAKEUP) : null,
  };
};

const genTopColor = (rng: Rng, wild: boolean): RGB =>
  wild ? hsl(randInt(rng, 0, 359), randInt(rng, 55, 85), randInt(rng, 38, 60))
    : rng() < 0.7 ? pick(rng, CLOTHES) : hsl(randInt(rng, 0, 359), randInt(rng, 35, 65), randInt(rng, 28, 55));

const genOutfitColors = (rng: Rng, wild: boolean, skin: RGB, top: TopStyle, hairColor: RGB) => {
  const topColor = pickDistinct(() => genTopColor(rng, wild), [skin, hairColor], 110);
  const accent = pickDistinct(() => {
    const r = rng();
    if (r < 0.35) return luminance(topColor) > 0.5 ? NEAR_BLACK : WHITE;
    if (r < 0.7) return pick(rng, CLOTHES);
    // complementary-ish hue
    const h = (Math.atan2(topColor[1] - topColor[2], topColor[0] - topColor[1]) * 180) / Math.PI;
    return hsl(h + randInt(rng, 150, 210), randInt(rng, 40, 70), randInt(rng, 40, 65));
  }, [topColor, skin], top === 'stripes' ? 140 : 110);
  const bottomColor = pickDistinct(() => (wild && rng() < 0.4 ? genTopColor(rng, true) : pick(rng, PANTS)), [topColor, skin], 110);
  const shoes = pickDistinct(() => pick(rng, SHOES), [bottomColor, skin], 90);
  const sole = rng() < 0.5 ? WHITE : scale(shoes, 0.6);
  return { topColor, accent, bottomColor, shoes, sole, belt: pick(rng, BELTS), buckle: pick(rng, BUCKLES) };
};

const genOutfit = (rng: Rng, wild: boolean, skin: RGB, hairColor: RGB, g?: Gender): SkinSpec['outfit'] => {
  const top = weighted<TopStyle>(rng, g === 'female' ? { tshirt: 22, longsleeve: 16, hoodie: 16, jacket: 14, stripes: 16, tank: 16 }
    : { tshirt: 24, longsleeve: 14, hoodie: 20, jacket: 16, stripes: 14, tank: 8 });
  const tuckable = top === 'tshirt' || top === 'longsleeve' || top === 'tank' || top === 'stripes';
  const bottom = weighted<BottomStyle>(rng, g === 'female' ? { jeans: 32, pants: 18, shorts: 16, skirt: 34 }
    : g === 'male' ? { jeans: 45, pants: 35, shorts: 20, skirt: 0 }
    : { jeans: 40, pants: 30, shorts: 18, skirt: 12 });
  return {
    top,
    tucked: tuckable && bottom !== 'skirt' && rng() < 0.45,
    bottom,
    ...genOutfitColors(rng, wild, skin, top, hairColor),
  };
};


// ---------------------------------------------------------------------------
// Mob themes
// ---------------------------------------------------------------------------

const HELMETS = ['#a7a9ad', '#d8b542', '#7a5232', '#5d6b73'].map(hex);

const ZOMBIE_VARIANTS = { classic: 50, drowned: 25, husk: 25 } as const;

const zombieHairColor = (rng: Rng, skin: RGB) => desaturate(pickDistinct(() => pick(rng, HAIR.slice(0, 7)), [skin], 90), 0.3);
const rotClothes = (o: SkinSpec['outfit']) => {
  for (const k of ['topColor', 'accent', 'bottomColor', 'shoes'] as const) o[k] = scale(desaturate(o[k], 0.35), 0.9);
};

/** Zombies are humans with rotten skin, drab torn clothes and hollow eyes. */
const zombify = (rng: Rng, wild: boolean, spec: SkinSpec, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) => {
  const mob = spec.mob!;
  if (parts.skin) {
    mob.variant = weighted(rng, BESPOKE_MAP[mobId(mob)]?.variants ?? ZOMBIE_VARIANTS);
    const hue = wild ? randInt(rng, 0, 359) : null;
    spec.skin = mob.variant === 'drowned' ? jitter(rng, hue ?? 178, 38, 44)
      : mob.variant === 'husk' ? jitter(rng, hue ?? 40, 32, 55)
      : jitter(rng, hue ?? 105, 36, 40);
  }
  if (parts.hair) {
    spec.hair.style = weighted<HairStyle>(rng, { bald: 40, short: 20, sidePart: 15, spiky: 15, long: 10, bob: 0, ponytail: 0, braid: 0, pigtails: 0, bun: 0, curly: 0, dreads: 0, sideBraid: 0, buzz: 0, mohawk: 0 });
    spec.hair.color = zombieHairColor(rng, spec.skin);
  }
  if (parts.face) {
    spec.face = {
      ...spec.face,
      eyes: 'hollow', brows: false, blush: false, facialHair: 'none', freckles: false, makeup: null,
      mouth: rng() < 0.6 ? 'line' : 'none',
      eyeColor: rng() < 0.5 ? hex('#1d2a1a') : pick(rng, [hex('#c23b2b'), hex('#d9c84a'), hex('#4ad9c8')]),
      accessory: rng() < 0.15 ? 'beanie' : 'none',
    };
  }
  if (parts.outfit) {
    rotClothes(spec.outfit);
    if (mob.variant === 'drowned' && rng() < 0.5) spec.outfit.top = 'tank';
    mob.tear = 0.08 + rng() * 0.12;
  }
  // keep clothes readable against the new skin
  if (colorDistance(spec.outfit.topColor, spec.skin) < 70) spec.outfit.topColor = scale(spec.outfit.topColor, 0.6);
};

const genMobPalette = (rng: Rng, wild: boolean, mob: MobSpec) => {
  const hue = wild ? randInt(rng, 0, 359) : null;
  switch (mob.kind) {
    case 'skeleton':
      if (mob.variant === 'wither') { mob.base = jitter(rng, hue ?? 0, 4, 22, 10, 4, 4); mob.alt = scale(mob.base, 0.55); }
      else if (mob.variant === 'stray') { mob.base = jitter(rng, hue ?? 200, 16, 74); mob.alt = jitter(rng, hue ?? 205, 20, 38); }
      else if (mob.variant === 'bogged') { mob.base = jitter(rng, hue ?? 70, 22, 64, 6, 6, 4); mob.alt = jitter(rng, hue ?? 95, 35, 26); }
      else { mob.base = jitter(rng, hue ?? 45, 14, 82, 6, 6, 4); mob.alt = scale(mob.base, 0.4); }
      mob.eye = rng() < 0.35 ? pick(rng, [hex('#e04040'), hex('#40c0ff'), hex('#f0d040')]) : scale(mob.base, 0.18);
      break;
    case 'creeper':
      mob.base = jitter(rng, hue ?? 112, 52, 42, 10, 8, 5);
      mob.alt = jitter(rng, (hue ?? 112) + randInt(rng, -25, 25), 45, 30);
      mob.eye = rng() < 0.75 ? scale(mob.base, 0.12) : jitter(rng, (hue ?? 112) + 180, 70, 45);
      break;
    case 'enderman':
      mob.base = jitter(rng, hue ?? 280, 18, 9, 15, 6, 2);
      mob.alt = scale(mob.base, 1.8);
      mob.eye = pick(rng, [hsl(300, 90, 60), hsl(300, 90, 60), hsl(130, 80, 55), hsl(0, 85, 55), hsl(185, 85, 55), hsl(45, 90, 55)]);
      break;
    case 'spider':
      if (mob.alias === 'cave_spider') {
        mob.base = jitter(rng, hue ?? 192, 55, 20, 8, 6, 3);
        mob.alt = jitter(rng, hue ?? 188, 45, 32);
      } else {
        mob.base = jitter(rng, hue ?? 22, 22, 18, 8, 6, 4);
        mob.alt = jitter(rng, hue ?? 25, 20, 32);
      }
      mob.eye = pick(rng, [hex('#d4202a'), hex('#d4202a'), hex('#b030d0'), hex('#30d040'), hex('#f0a020')]);
      break;
    case 'zombie':
      break;
  }
};


const genMobExtras = (rng: Rng, mob: MobSpec) => {
  mob.pattern = randInt(rng, 0, 2);
  mob.extra = {
    helmet: mob.kind === 'skeleton' && rng() < 0.35 ? pick(rng, HELMETS) : null,
    flag: rng() < 0.5,
    flag2: rng() < 0.5,
  };
};

const genMob = (rng: Rng, wild: boolean, id: string, seed: number): SkinSpec => {
  // Start from a human spec so zombies can wear clothes; other kinds only use `mob` / `beast`.
  const skin = genSkin(rng, false);
  const hair = genHair(rng, false, skin);
  const spec: SkinSpec = { seed, skin, hair, face: genFace(rng, false, skin), outfit: genOutfit(rng, wild, skin, hair.color) };
  if (MOB_DEF_MAP[id]) {
    spec.beast = genBeast(rng, wild, id);
    return spec;
  }
  const kind = BESPOKE_MAP[id].kind;
  const mob: MobSpec = { kind, alias: id, variant: 'classic', base: skin, alt: skin, eye: skin, pattern: 0, extra: { helmet: null, flag: false, flag2: false }, tear: 0 };
  spec.mob = mob;
  if (kind === 'zombie') {
    zombify(rng, wild, spec, { skin: true, hair: true, face: true, outfit: true });
  } else {
    mob.variant = weighted(rng, BESPOKE_MAP[id].variants);
    genMobPalette(rng, wild, mob);
    genMobExtras(rng, mob);
  }
  return spec;
};

/** Which re-roll buttons visibly change something for a spec. */
export const rerollsFor = (spec: SkinSpec | null): RerollPart[] => {
  if (!spec) return [];
  if (spec.costume) return costumeRerolls(spec.costume, spec.hair.style !== 'bald' || spec.costume.kind !== 'alien');
  if (spec.beast) return beastRerolls(spec.beast);
  if (!spec.mob || spec.mob.kind === 'zombie') return ['skin', 'hair', 'face', 'outfit', 'colors'];
  return ['face', 'outfit', 'colors'];
};

/** Kinds "Surprise me" leans towards at certain times of year (month 0 = January). */
const SEASONS: Partial<Record<number, { name: string; chance: number; kinds: CostumeKind[] }>> = {
  2: { name: 'Spring', chance: 0.1, kinds: ['bunny'] },
  3: { name: 'Spring', chance: 0.1, kinds: ['bunny'] },
  9: { name: 'Halloween', chance: 0.35, kinds: ['pumpkin', 'halloweenWitch', 'vampire', 'mummy', 'werewolf', 'scarecrow'] },
  11: { name: 'Holiday', chance: 0.35, kinds: ['santa', 'elf', 'sweater'] },
};
/** The season "Surprise me" is leaning towards this month, if any ('Halloween', 'Holiday', ...). */
export const seasonName = (month = new Date().getMonth()) => SEASONS[month]?.name ?? null;

type Kind = { mob?: string; costume?: CostumeKind };
const resolveTheme = (rng: Rng, theme: Theme, month = new Date().getMonth()): Kind => {
  if (theme.startsWith('mob:')) return { mob: pick(rng, ALL_MOBS.filter((m) => m.group === theme.slice(4))).id };
  switch (theme) {
    case 'human': return {};
    case 'mob': return { mob: pick(rng, ALL_MOBS).id };
    case 'any': {
      const season = SEASONS[month];
      if (season && rng() < season.chance) return { costume: pick(rng, season.kinds) };
      return resolveTheme(rng, weighted(rng, { human: 25, mob: 35, costume: 40 }));
    }
    case 'costume': return { costume: pick(rng, pick(rng, COSTUME_GROUPS).kinds) };
    default: {
      if (isMobKind(theme)) return { mob: theme };
      const group = COSTUME_GROUPS.find((g) => g.id === theme);
      if (group) return { costume: pick(rng, group.kinds) };
      if (COSTUME_GROUPS.some((g) => (g.kinds as string[]).includes(theme))) return { costume: theme as CostumeKind };
      return {};
    }
  }
};

/** The specific kind of a spec, as a theme id ('human', 'zombie', 'cow', 'robot', ...). */
export const kindOf = (spec: SkinSpec): Theme => spec.costume?.kind ?? spec.beast?.id ?? (spec.mob ? mobId(spec.mob) : 'human');

/** True for mobs whose re-roll buttons are eyes/variant/colors (everything but the zombie family). */
export const isCreature = (spec: SkinSpec | null) => !!spec && (!!spec.beast || (!!spec.mob && spec.mob.kind !== 'zombie'));

/** Does picking `theme` allow keeping the kind of `spec`? (Used so locks survive "Any …" themes.) */
export const themeIncludes = (theme: Theme, spec: SkinSpec): boolean => {
  const k = kindOf(spec);
  if (theme === k || theme === 'any') return true;
  if (theme === 'mob') return isMobKind(k);
  if (theme === 'costume') return COSTUME_GROUPS.some((g) => (g.kinds as string[]).includes(k));
  if (theme.startsWith('mob:')) return MOB_ENTRY_MAP[k]?.group === theme.slice(4);
  const group = COSTUME_GROUPS.find((g) => g.id === theme);
  if (group) return (group.kinds as string[]).includes(k);
  return false;
};

/** Make a whole new spec, or re-roll one part of an existing spec. */
export function generateSpec(opts: { wild?: boolean; seed?: number; base?: SkinSpec | null; part?: RerollPart; theme?: Theme; gender?: GenderChoice; month?: number; skinTone?: RGB } = {}): SkinSpec {
  const wild = !!opts.wild;
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 32);
  const rng = makeRng(seed);
  const base = opts.base;
  const part = base ? opts.part ?? 'all' : 'all';

  if (!base || part === 'all') {
    const kind = resolveTheme(rng, opts.theme ?? 'human', opts.month);
    if (kind.mob) return genMob(rng, wild, kind.mob, seed);
    const g: Gender = opts.gender && opts.gender !== 'any' ? opts.gender : rng() < 0.5 ? 'female' : 'male';
    const skin = opts.skinTone ? ([...opts.skinTone] as RGB) : genSkin(rng, wild);
    const hair = genHair(rng, wild, skin, g);
    const spec: SkinSpec = { seed, gender: g, skin, hair, face: genFace(rng, wild, skin, g), outfit: genOutfit(rng, wild, skin, hair.color, g) };
    if (kind.costume) spec.costume = genCostume(rng, wild, kind.costume, spec);
    return spec;
  }

  const spec: SkinSpec = structuredClone(base);
  spec.seed = seed;
  // A specific choice wins; otherwise re-rolled parts match the look the skin already has
  const g: Gender | undefined = opts.gender && opts.gender !== 'any' ? opts.gender : base.gender;
  if (g && !spec.mob && !spec.beast && (part === 'hair' || part === 'face' || part === 'outfit')) spec.gender = g;

  if (spec.costume) {
    const c = spec.costume;
    switch (part) {
      case 'skin': spec.skin = pickDistinct(() => genSkin(rng, false), [base.skin], 40); adaptHuman(rng, wild, c.kind, spec, { skin: true }); break;
      case 'hair': spec.hair = genHair(rng, wild, spec.skin, g); adaptHuman(rng, wild, c.kind, spec, { hair: true }); break;
      case 'face': spec.face = genFace(rng, wild, spec.skin, g); adaptHuman(rng, wild, c.kind, spec, { face: true }); break;
      case 'outfit': genCostumeStyle(rng, c, g); adaptHuman(rng, wild, c.kind, spec, { outfit: true }); genCostumeColors(rng, wild, c, spec.skin); break;
      case 'colors':
        spec.hair.color = EVENT_HAIR[c.kind] ?? genHairColor(rng, wild, spec.skin);
        spec.face.eyeColor = genEyeColor(rng, wild, spec.skin);
        genCostumeColors(rng, wild, c, spec.skin);
        break;
    }
    return spec;
  }

  if (spec.beast) {
    const b = spec.beast;
    if (part === 'face') genBeastEyes(rng, b);
    else if (part === 'outfit') {
      const before = b.variant;
      for (let i = 0; i < 4 && b.variant === before; i++) genBeastVariant(rng, b);
      genBeastColors(rng, wild, b);
    } else genBeastColors(rng, wild, b);
    return spec;
  }

  if (spec.mob && spec.mob.kind !== 'zombie') {
    const mob = spec.mob;
    if (part === 'face') {
      // new eye layout, and sometimes a new eye color (body colors stay)
      mob.pattern = (mob.pattern + 1 + randInt(rng, 0, 1)) % 3;
      if (rng() < 0.5) {
        const { base: b0, alt: a0 } = mob;
        genMobPalette(rng, wild, mob);
        mob.base = b0; mob.alt = a0;
      }
    } else if (part === 'outfit') {
      mob.variant = weighted(rng, BESPOKE_MAP[mobId(mob)]?.variants ?? { [mob.variant]: 1 });
      const keep = mob.pattern;
      genMobExtras(rng, mob);
      mob.pattern = keep;
      if (mob.kind === 'skeleton') genMobPalette(rng, wild, mob); // variant changes bone color
    }
    else genMobPalette(rng, wild, mob);
    return spec;
  }
  if (spec.mob?.kind === 'zombie') {
    if (part === 'colors') {
      // only colors: clothes and hair color (skin tone and styles stay)
      spec.outfit = { ...spec.outfit, ...genOutfitColors(rng, wild, spec.skin, spec.outfit.top, spec.hair.color) };
      rotClothes(spec.outfit);
      spec.hair.color = zombieHairColor(rng, spec.skin);
    } else if (part === 'outfit') {
      spec.outfit = genOutfit(rng, wild, spec.skin, spec.hair.color);
      zombify(rng, wild, spec, { outfit: true });
    } else {
      zombify(rng, wild, spec, { [part]: true });
    }
    return spec;
  }

  switch (part) {
    case 'skin':
      spec.skin = pickDistinct(() => genSkin(rng, wild), [base.skin], 40);
      break;
    case 'hair':
      spec.hair = genHair(rng, wild, spec.skin, g);
      break;
    case 'face':
      spec.face = genFace(rng, wild, spec.skin, g);
      break;
    case 'outfit':
      spec.outfit = genOutfit(rng, wild, spec.skin, spec.hair.color, g);
      break;
    case 'colors': {
      spec.hair.color = genHairColor(rng, wild, spec.skin);
      spec.face.eyeColor = genEyeColor(rng, wild, spec.skin);
      spec.face.accessoryColor = pick(rng, CLOTHES);
      spec.outfit = { ...spec.outfit, ...genOutfitColors(rng, wild, spec.skin, spec.outfit.top, spec.hair.color) };
      break;
    }
  }
  // Keep colors that depend on the skin tone readable after a partial re-roll
  if (colorDistance(spec.hair.color, spec.skin) < 70) spec.hair.color = genHairColor(rng, wild, spec.skin);
  if (colorDistance(spec.face.eyeColor, spec.skin) < 60) spec.face.eyeColor = genEyeColor(rng, wild, spec.skin);
  if (colorDistance(spec.outfit.topColor, spec.skin) < 80) {
    spec.outfit = { ...spec.outfit, ...genOutfitColors(rng, wild, spec.skin, spec.outfit.top, spec.hair.color) };
  }
  return spec;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

// Hair shapes: rows of hair per column on the front (F), per front-distance on the sides (S), and on the back (B)
const HAIR_SHAPES: Record<HairStyle, { F: number[]; S: number[]; B: number }> = {
  short: { F: [2, 1, 1, 1, 1, 1, 1, 2], S: [2, 2, 2, 3, 3, 3, 4, 4], B: 4 },
  sidePart: { F: [3, 3, 2, 1, 1, 1, 1, 2], S: [2, 2, 3, 3, 3, 4, 4, 4], B: 4 },
  long: { F: [3, 2, 2, 1, 1, 2, 2, 3], S: [3, 4, 7, 8, 8, 8, 8, 8], B: 8 },
  bob: { F: [3, 3, 3, 3, 3, 3, 3, 3], S: [3, 4, 5, 6, 6, 6, 6, 6], B: 6 },
  // pulled back off the face: neat sides, full back, the tail is drawn on the body
  ponytail: { F: [2, 1, 1, 1, 1, 1, 1, 2], S: [2, 2, 3, 3, 4, 5, 6, 7], B: 8 },
  braid: { F: [2, 2, 1, 1, 1, 1, 2, 2], S: [2, 2, 3, 3, 4, 5, 6, 7], B: 8 },
  pigtails: { F: [2, 2, 1, 1, 1, 1, 2, 2], S: [2, 2, 3, 4, 5, 6, 6, 6], B: 8 },
  bun: { F: [2, 1, 1, 1, 1, 1, 1, 2], S: [2, 2, 3, 3, 3, 4, 4, 5], B: 6 },
  curly: { F: [3, 2, 2, 2, 2, 2, 2, 3], S: [3, 4, 5, 6, 6, 6, 6, 6], B: 7 },
  dreads: { F: [3, 2, 2, 1, 1, 2, 2, 3], S: [3, 5, 8, 8, 8, 8, 8, 8], B: 8 },
  sideBraid: { F: [3, 3, 2, 1, 1, 1, 2, 2], S: [2, 2, 3, 3, 4, 5, 6, 7], B: 8 },
  spiky: { F: [2, 1, 2, 1, 1, 2, 1, 2], S: [2, 2, 2, 3, 3, 3, 4, 4], B: 4 },
  buzz: { F: [1, 1, 1, 1, 1, 1, 1, 1], S: [1, 1, 1, 1, 1, 2, 2, 2], B: 2 },
  mohawk: { F: [0, 0, 0, 2, 2, 0, 0, 0], S: [0, 0, 0, 0, 0, 0, 0, 0], B: 0 },
  bald: { F: [0, 0, 0, 0, 0, 0, 0, 0], S: [0, 0, 0, 0, 0, 0, 0, 0], B: 0 },
};

/** Render a spec to RGBA pixels (64 * 64 * 4). */
export function renderSkin(spec: SkinSpec): Uint8ClampedArray {
  if (spec.beast) {
    const out = new Uint8ClampedArray(64 * 64 * 4);
    renderBeast(createPainter(out, makeRng(spec.seed ^ 0x51ed2701)), spec.beast, spec.seed);
    return out;
  }
  if (spec.mob && spec.mob.kind !== 'zombie') return renderMob(spec, spec.mob);
  if (spec.costume?.kind === 'robot') {
    const out = new Uint8ClampedArray(64 * 64 * 4);
    renderRobot(createPainter(out, makeRng(spec.seed ^ 0x68e31da4)), spec.costume, spec.seed);
    return out;
  }
  const px = new Uint8ClampedArray(64 * 64 * 4);
  const rng = makeRng(spec.seed ^ 0x5bd1e995);
  const { skin, hair, face, outfit } = spec;

  const browColor = hair.style === 'bald' || hair.style === 'buzz' || hair.style === 'mohawk'
    ? scale(hair.color, 0.75) : scale(hair.color, 0.8);
  const facialHairColor = scale(hair.color, 0.9);
  const shaved = mix(skin, hair.color, 0.22);
  // Blush only reads as blush on natural (warm) skin tones, not on green/blue fantasy skin
  const naturalSkin = skin[0] > skin[1] && skin[1] >= skin[2];

  const zombie = spec.mob?.kind === 'zombie' ? spec.mob : null;
  const paintBox = createPainter(px, rng, zombie
    // torn clothes: holes come in 2x2 clusters so they read as rips, not speckles
    ? (p, gx, gy) => (p && (p.m === 'cloth' || p.m === 'denim') && hash(gx >> 1, gy >> 1, spec.seed & 0xffff) < zombie.tear
      ? { c: scale(skin, 0.85), m: 'skin' } : p)
    : undefined);

  // ----- Head -----
  const shape = HAIR_SHAPES[hair.style];
  const F = hair.flip ? [...shape.F].reverse() : shape.F;
  const sideDepth = (f: Face, fd: number) => {
    // Match the front edge so the hairline wraps around the corner without a step
    if (fd === 0) return f === 'right' ? F[0] : F[7];
    return shape.S[fd];
  };
  const hairPaint = (y: number, depth: number): Paint =>
    ({ c: y === depth - 1 && depth < 8 ? scale(hair.color, 0.8) : hair.color, m: 'hair' });

  paintBox(BASE_BOXES.head, ({ face: f, x, y, fd }) => {
    const sk: Paint = { c: skin, m: 'skin' };
    if (f === 'top') {
      if (hair.style === 'bald') return sk;
      if (hair.style === 'mohawk') return x === 3 || x === 4 ? { c: hair.color, m: 'hair' } : { c: shaved, m: 'skin' };
      return { c: hair.color, m: 'hair' };
    }
    if (f === 'bottom') {
      return face.facialHair === 'beard' ? { c: facialHairColor, m: 'hair' } : { c: skin, m: 'skin' };
    }
    if (f === 'back') {
      const depth = hair.style === 'mohawk' ? (x === 3 || x === 4 ? 6 : 0) : shape.B;
      if (y < depth) return hairPaint(y, depth);
      if (hair.style === 'mohawk' && y < 3) return { c: shaved, m: 'skin' };
      return sk;
    }
    if (f === 'right' || f === 'left') {
      const depth = sideDepth(f, fd);
      if (y < depth) return hairPaint(y, depth);
      if (hair.style === 'mohawk' && y < 3) return { c: shaved, m: 'skin' };
      if (face.facialHair === 'beard' && fd <= 2 && y >= 5) return { c: facialHairColor, m: 'hair' };
      if (face.accessory === 'sunglasses' && y === 4 && fd <= 1) return { c: NEAR_BLACK, m: 'flat' };
      return sk;
    }

    // ----- front: the face -----
    const depth = F[x];
    if (y < depth) return hairPaint(y, depth);

    const mirrorX = x <= 3 ? x : 7 - x; // 0..3, symmetric
    const iris = face.eyeColor;

    // Facial hair (drawn under the mouth logic below)
    let base: Paint = sk;
    if (face.blush && naturalSkin && y === 5 && (x === 1 || x === 6)) base = { c: mix(skin, hex('#e06a7a'), 0.35), m: 'skin' };
    if (y === 5 && (x === 3 || x === 4)) base = { c: scale(skin, 0.9), m: 'skin' }; // nose
    if (face.facialHair === 'stubble' && y >= 6 && x >= 1 && x <= 6) base = { c: mix(skin, facialHairColor, 0.3), m: 'skin' };
    if (face.facialHair === 'beard' && (y >= 6 || (y === 5 && (x === 0 || x === 7)))) base = { c: facialHairColor, m: 'hair' };
    if (face.facialHair === 'mustache' && y === 6 && x >= 2 && x <= 5) base = { c: facialHairColor, m: 'hair' };
    if (face.freckles && naturalSkin && base.m === 'skin' && ((y === 5 && (x === 2 || x === 5)) || (y === 6 && (x === 1 || x === 6)))) {
      base = { c: mix(skin, hex('#8a4a2a'), 0.3), m: 'skin' };
    }

    // Mouth (row 6, or row 7 under a mustache)
    const mouthRow = face.facialHair === 'mustache' ? 7 : 6;
    if (y === mouthRow && face.mouth !== 'none') {
      const dark = face.facialHair === 'beard' ? scale(facialHairColor, 0.6) : scale(skin, 0.68);
      if (face.mouth === 'line' && (x === 3 || x === 4)) return { c: dark, m: 'flat' };
      const lip = face.makeup ? mix(face.makeup, skin, 0.2) : mix(skin, hex('#b84a5a'), 0.5);
      if (face.mouth === 'lips' && (x === 3 || x === 4)) return { c: lip, m: 'flat' };
      if (face.mouth === 'smile' && x >= 2 && x <= 5) return { c: x === 2 || x === 5 ? scale(skin, 0.86) : face.makeup ? lip : dark, m: 'flat' };
      if (face.mouth === 'grin' && x >= 2 && x <= 5) return { c: x === 2 || x === 5 ? dark : hex('#f4f0e8'), m: 'flat' }; // teeth showing
      if (face.mouth === 'smirk' && (x === 3 || x === 4)) return { c: face.makeup ? lip : dark, m: 'flat' };
      if (face.mouth === 'open' && (x === 3 || x === 4)) return { c: scale(dark, 0.7), m: 'flat' };
    }
    if (face.mouth === 'smirk' && y === mouthRow - 1 && x === 5 && face.facialHair !== 'mustache') return { c: scale(skin, 0.75), m: 'flat' }; // the raised corner
    if (face.mouth === 'open' && y === mouthRow + 1 && (x === 3 || x === 4)) return { c: mix(scale(skin, 0.5), hex('#b84a5a'), 0.3), m: 'flat' };

    // Eyes
    if (face.accessory === 'sunglasses') {
      if (y === 4 && x >= 1 && x <= 6) return { c: x === 3 || x === 4 ? scale(face.accessoryColor, 0.6) : NEAR_BLACK, m: 'flat' };
      if (y === 3 && (x === 1 || x === 2 || x === 5 || x === 6)) return { c: scale(face.accessoryColor, 0.6), m: 'flat' };
    } else {
      switch (face.eyes) {
        case 'classic':
          if (y === 4 && mirrorX === 1) return { c: WHITE, m: 'flat' };
          if (y === 4 && mirrorX === 2) return { c: iris, m: 'flat' };
          break;
        case 'big':
          // eye shine: a catchlight in the top of the iris
          if ((y === 3 || y === 4) && mirrorX === 1) return { c: WHITE, m: 'flat' };
          if ((y === 3 || y === 4) && mirrorX === 2) return { c: y === 4 ? scale(iris, 0.7) : mix(iris, WHITE, 0.4), m: 'flat' };
          if (face.makeup && y === 2 && (mirrorX === 1 || mirrorX === 2) && !(y < F[x])) return { c: mix(skin, face.makeup, 0.5), m: 'skin' };
          break;
        case 'lashes': {
          const lash = scale(hair.style === 'bald' ? NEAR_BLACK : browColor, 0.7);
          if (y === 4 && mirrorX === 1) return { c: WHITE, m: 'flat' };
          if (y === 4 && mirrorX === 2) return { c: iris, m: 'flat' };
          if (y === 3 && mirrorX === 1) return { c: lash, m: 'flat' };
          if (face.makeup && y === 3 && mirrorX === 0) return { c: lash, m: 'flat' }; // winged liner
          if (face.makeup && y === 3 && mirrorX === 2) return { c: mix(skin, face.makeup, 0.55), m: 'skin' }; // eyeshadow
          break;
        }
        case 'hollow':
          if (y === 4 && (mirrorX === 1 || mirrorX === 2)) return { c: mirrorX === 2 ? mix(iris, NEAR_BLACK, 0.5) : scale(skin, 0.35), m: 'flat' };
          if (y === 3 && mirrorX === 2) return { c: scale(skin, 0.7), m: 'skin' };
          break;
        case 'dots':
          if (y === 4 && mirrorX === 2) return { c: mix(iris, NEAR_BLACK, 0.6), m: 'flat' };
          break;
      }
      if (face.brows && face.eyes !== 'big' && face.eyes !== 'lashes' && face.eyes !== 'hollow' && y === 3 && (mirrorX === 1 || mirrorX === 2)) {
        return { c: browColor, m: 'flat' };
      }
    }
    return base;
  });

  // ----- Body -----
  const o = outfit;
  const shirtEnd = o.tucked ? 9 : 10; // last row of the top
  const isLongSleeve = o.top === 'longsleeve' || o.top === 'hoodie' || o.top === 'jacket';
  const pantsMat: Material = o.bottom === 'jeans' ? 'denim' : 'cloth';
  const topMat: Material = 'cloth';

  const topRow = (y: number): RGB => {
    if (o.top === 'stripes' && y % 3 === 2) return o.accent;
    if (!o.tucked && y === shirtEnd) return scale(o.topColor, 0.86); // hem
    return o.topColor;
  };

  paintBox(BASE_BOXES.body, ({ face: f, x, y }) => {
    if (f === 'top') return { c: o.top === 'tank' && x >= 2 && x <= 5 ? skin : o.topColor, m: 'cloth' };
    if (f === 'bottom') return { c: o.bottomColor, m: pantsMat };

    if (y > shirtEnd) {
      if (o.tucked && y === 10) {
        return f === 'front' && (x === 3 || x === 4) ? { c: o.buckle, m: 'flat' } : { c: o.belt, m: 'cloth' };
      }
      return { c: o.bottomColor, m: pantsMat };
    }

    if (f === 'back') {
      if (hair.style === 'long' && y <= 2) return { c: y === 2 ? scale(hair.color, 0.8) : hair.color, m: 'hair' };
      if (o.top === 'hoodie' && y <= 2 && x >= 1 && x <= 6) return { c: scale(o.topColor, y === 2 ? 0.78 : 0.88), m: 'cloth' };
      if (o.top === 'tank' && y === 0 && x >= 2 && x <= 5) return { c: skin, m: 'skin' };
      return { c: topRow(y), m: topMat };
    }
    if (f !== 'front') return { c: topRow(y), m: topMat };

    // front details
    switch (o.top) {
      case 'tshirt':
      case 'stripes':
      case 'longsleeve':
        if (y === 0 && (x === 3 || x === 4)) return { c: skin, m: 'skin' };
        break;
      case 'tank':
        if (y === 0 && x >= 2 && x <= 5) return { c: skin, m: 'skin' };
        if (y === 1 && (x === 3 || x === 4)) return { c: skin, m: 'skin' };
        break;
      case 'hoodie':
        if (y === 0 && x >= 2 && x <= 5) return { c: scale(o.topColor, 0.75), m: 'cloth' };
        if (y >= 1 && y <= 3 && (x === 2 || x === 5)) return { c: y === 3 ? scale(o.accent, 0.85) : o.accent, m: 'flat' };
        if (y === 7 && x >= 1 && x <= 6) return { c: scale(o.topColor, 0.78), m: 'cloth' };
        if ((y === 8 || y === 9) && x >= 1 && x <= 6) return { c: scale(o.topColor, 0.9), m: 'cloth' };
        break;
      case 'jacket':
        if (x === 3 || x === 4) return { c: o.accent, m: 'cloth' };
        if ((x === 2 || x === 5) && y <= 2) return { c: scale(o.topColor, 0.78), m: 'cloth' };
        if (x === 2 || x === 5) return { c: scale(o.topColor, 0.9), m: 'cloth' };
        break;
    }
    return { c: topRow(y), m: topMat };
  });

  // ----- Arms -----
  const sleeveEnd = o.top === 'tank' ? -1 : isLongSleeve ? 9 : 3;
  const armPaint = ({ face: f, y }: Px): Paint => {
    if (f === 'top') return sleeveEnd >= 0 ? { c: o.topColor, m: 'cloth' } : { c: skin, m: 'skin' };
    if (f === 'bottom') return { c: skin, m: 'skin' };
    if (y <= sleeveEnd) {
      if (isLongSleeve && y === sleeveEnd) return { c: o.top === 'jacket' ? scale(o.topColor, 0.82) : scale(o.topColor, 0.85), m: 'cloth' };
      if (!isLongSleeve && y === sleeveEnd) return { c: o.top === 'stripes' ? o.accent : scale(o.topColor, 0.88), m: 'cloth' };
      return { c: topRow(y), m: 'cloth' };
    }
    return { c: skin, m: 'skin' };
  };
  paintBox(BASE_BOXES.rightArm, armPaint);
  paintBox(BASE_BOXES.leftArm, armPaint);

  // ----- Legs -----
  const pantsEnd = o.bottom === 'shorts' ? 4 : o.bottom === 'skirt' ? 5 : 9;
  const legPaint = ({ face: f, y }: Px): Paint => {
    if (f === 'top') return { c: o.bottomColor, m: pantsMat };
    if (f === 'bottom') return { c: o.sole, m: 'cloth' };
    if (y >= 11) return { c: o.sole, m: 'cloth' };
    if (y === 10) return { c: o.shoes, m: 'cloth' };
    if (y <= pantsEnd) return { c: y === pantsEnd ? scale(o.bottomColor, 0.88) : o.bottomColor, m: pantsMat };
    return { c: skin, m: 'skin' };
  };
  paintBox(BASE_BOXES.rightLeg, legPaint);
  paintBox(BASE_BOXES.leftLeg, legPaint);
  if (o.bottom === 'skirt' && !spec.costume) {
    // the skirt flares out on the overlay (costumes paint their own legs), with a pleat every other column
    const skirt = ({ face: f, x, y }: Px): Paint | null => (f !== 'top' && f !== 'bottom' && y <= 4 ? { c: x % 2 ? scale(o.bottomColor, 0.9) : o.bottomColor, m: 'cloth' } : null);
    paintBox(OVERLAY_BOXES.rightPants, skirt, false);
    paintBox(OVERLAY_BOXES.leftPants, skirt, false);
  }

  // ----- Overlay: a hoodie's hood, down on the back (long hair falls over it instead) -----
  if (o.top === 'hoodie' && !spec.costume && hair.style !== 'long') {
    paintBox(OVERLAY_BOXES.jacket, ({ face: f, x, y, fd }) => {
      if (f === 'back') {
        // a U-shaped hood, widest at the collar, with the dark opening facing up
        const m = x <= 3 ? x : 7 - x; // 0 = outer edge
        const edge = [0, 0, 1, 1, 2][y];
        if (edge === undefined || m < edge) return null;
        const inside = y >= 1 && y <= 2 && m >= edge + 1;
        return { c: scale(o.topColor, inside ? 0.66 : m === edge || y === 4 ? 0.86 : 0.95), m: 'cloth' };
      }
      // the hood's edge runs over the shoulders to the collar
      if ((f === 'right' || f === 'left') && y === 0 && fd >= 2) return { c: scale(o.topColor, 0.95), m: 'cloth' };
      if (f === 'top' && y <= 1 && x >= 1 && x <= 6) return { c: scale(o.topColor, 0.95), m: 'cloth' };
      return null;
    }, false);
  }

  // ----- Overlay: long hair draping down the back, in strands with ragged, tapered ends -----
  if (hair.style === 'long') {
    const [r, g, b] = hair.color;
    const len = 5 + Math.floor(hash(r, g, b, 31) * 4); // 5..8 rows down the back
    paintBox(OVERLAY_BOXES.jacket, ({ face: f, x, y }) => {
      if (f === 'top') return y === 0 && x >= 1 && x <= 6 ? { c: hair.color, m: 'hair' } : null; // over the shoulders
      if (f !== 'back') return null;
      const m = x <= 3 ? x : 7 - x; // 0 = outer edge
      const end = len - (m === 0 ? 2 : m === 1 ? 1 : 0) - (hash(x, r, g, 7) < 0.35 ? 1 : 0);
      if (y >= end) return null;
      const strand = x % 2 ? 0.9 : 1;
      return { c: scale(hair.color, y === end - 1 ? strand * 0.8 : y === 0 ? strand * 0.92 : strand), m: 'hair' };
    }, false);
  }
  // a ponytail or braid: a hair tie at the back of the head, then the tail down the middle of the back
  if (hair.style === 'ponytail' || hair.style === 'braid') {
    const [r, g, b] = hair.color;
    const tie = pick(makeRng(r * 65536 + g * 256 + b), [hex('#d03a5a'), hex('#3a7ad0'), hex('#e0c040'), hex('#2a2a30'), hex('#8a4ac0'), hex('#f0f0f0')]);
    const braid = hair.style === 'braid';
    const len = braid ? 9 : 6 + Math.floor(hash(r, g, b, 13) * 3);
    paintBox(OVERLAY_BOXES.hat, ({ face: f, x, y }) => (f === 'back' && (x === 3 || x === 4) && (y === 5 || y === 6)
      ? (y === 5 ? { c: tie, m: 'cloth' } : { c: scale(hair.color, 0.9), m: 'hair' }) : null), false);
    paintBox(OVERLAY_BOXES.jacket, ({ face: f, x, y }) => {
      if (f === 'top') return (x === 3 || x === 4) && y === 0 ? { c: hair.color, m: 'hair' } : null;
      if (f !== 'back' || y >= len) return null;
      if (braid) {
        if (x !== 3 && x !== 4) return null;
        if (y === len - 2) return { c: tie, m: 'cloth' }; // tie at the end
        if (y === len - 1) return x === 3 ? { c: scale(hair.color, 0.85), m: 'hair' } : null; // tuft
        // plaits crossing over each other
        return { c: scale(hair.color, (x + y) % 2 ? 0.78 : 1.05), m: 'hair' };
      }
      // the tail fans out a little, then narrows to a tip
      const w = y <= 1 ? 1 : y >= len - 2 ? 1 : 2;
      const m = x <= 3 ? 3 - x : x - 4; // 0 = the middle two columns
      if (m >= w || (y === len - 1 && x === 4)) return null;
      return { c: scale(hair.color, y === len - 1 ? 0.8 : m === 1 ? 0.86 : x % 2 ? 0.92 : 1), m: 'hair' };
    }, false);
  }

  // ----- Overlay: more hairstyles with volume or length off the head -----
  {
    const [r, g, b] = hair.color;
    const hc = hair.color;
    const H = (k: number): Paint => ({ c: scale(hc, k), m: 'hair' });
    const tie = pick(makeRng(r * 65536 + g * 256 + b + 1), [hex('#d03a5a'), hex('#3a7ad0'), hex('#e0c040'), hex('#2a2a30'), hex('#8a4ac0'), hex('#f0f0f0')]);
    const faceNo = (f: Face) => ['top', 'bottom', 'right', 'front', 'left', 'back'].indexOf(f);
    // tight curls: 2x2 clumps, each with its own shade and a lit top-left pixel
    const curl = (f: Face, x: number, y: number) => {
      const k = 0.82 + 0.28 * hash(x >> 1, y >> 1, faceNo(f), r);
      return H(x % 2 === 0 && y % 2 === 0 ? k * 1.14 : x % 2 && y % 2 ? k * 0.86 : k);
    };
    if (hair.style === 'curly') {
      paintBox(OVERLAY_BOXES.hat, ({ face: f, x, y, fd }) => {
        if (f === 'bottom') return null;
        if (f === 'top' || f === 'back' && y <= 6) return curl(f, x, y);
        if (f === 'front') return y <= 1 || (y === 2 && (x <= 1 || x >= 6)) ? curl(f, x, y) : null;
        return y <= (fd <= 1 ? 3 : 6) ? curl(f, x, y) : null;
      }, false);
    }
    if (hair.style === 'dreads') {
      // rope-like locks: vertical strands, the odd bead, hanging down the back
      const lock = (f: Face, x: number, y: number) => {
        if (hash(x, y >> 2, faceNo(f), g) < 0.06) return { c: tie, m: 'flat' } as Paint; // bead
        return H(x % 2 ? 0.78 : y % 3 === 0 ? 1.08 : 1);
      };
      paintBox(OVERLAY_BOXES.hat, ({ face: f, x, y, fd }) => {
        if (f === 'bottom') return null;
        if (f === 'top' || f === 'back') return lock(f, x, y);
        if (f === 'front') return y <= 1 ? lock(f, x, y) : null;
        return fd >= 2 || y <= 2 ? lock(f, x, y) : null;
      }, false);
      paintBox(OVERLAY_BOXES.jacket, ({ face: f, x, y }) => {
        if (f === 'top') return y === 0 ? H(1) : null;
        if (f !== 'back') return null;
        const len = 4 + Math.floor(hash(x, r, b, 5) * 5); // each lock its own length
        return y < len ? (y === len - 1 ? H(0.7) : lock(f, x, y)) : null;
      }, false);
    }
    if (hair.style === 'bun') {
      // a round bun on the top-back of the head, wrapped with a tie
      paintBox(OVERLAY_BOXES.hat, ({ face: f, x, y }) => {
        const inBun = x >= 2 && x <= 5 && y <= 3;
        if (!inBun || (f !== 'top' && f !== 'back')) return null;
        const corner = (x === 2 || x === 5) && (y === 0 || y === 3);
        if (f === 'back' && y === 3) return x === 3 || x === 4 ? { c: tie, m: 'cloth' } : null; // tie under the bun
        if (corner) return f === 'top' ? null : H(0.72); // rounded off
        // a dark rim, a twist line and a highlight so it reads as a round knot
        const rim = x === 2 || x === 5 || y === 0 || (f === 'top' && y === 3);
        return H(rim ? 0.74 : x === 3 && y === 1 ? 1.25 : (x + y) % 2 ? 0.9 : 1.08);
      }, false);
    }
    if (hair.style === 'pigtails') {
      // two bunches tied low at the back of the head, hanging over the shoulders
      paintBox(OVERLAY_BOXES.hat, ({ face: f, x, y, fd }) => {
        if (f === 'back' && (x <= 1 || x >= 6) && y >= 4 && y <= 5) return y === 4 ? { c: tie, m: 'cloth' } : H(0.92);
        if ((f === 'right' || f === 'left') && fd >= 6 && y >= 4 && y <= 7) return y === 4 ? { c: tie, m: 'cloth' } : H(y === 7 ? 0.8 : 0.95);
        return null;
      }, false);
      paintBox(OVERLAY_BOXES.jacket, ({ face: f, x, y }) => {
        const side = x <= 1 || x >= 6;
        if (f === 'top') return side && y <= 1 ? H(1) : null;
        if (f === 'back' && side && y <= 4) return H(y === 4 ? 0.78 : x === 1 || x === 6 ? 0.88 : 1);
        return null;
      }, false);
    }
    if (hair.style === 'sideBraid') {
      // a braid over one shoulder, hanging down the front
      paintBox(OVERLAY_BOXES.hat, ({ face: f, y, fd }) => (f === 'left' && fd >= 3 && y >= 5 ? H(y === 7 ? 0.85 : 1) : null), false);
      paintBox(OVERLAY_BOXES.jacket, ({ face: f, x, y }) => {
        if (f === 'top') return x >= 6 && y >= 1 ? H(1) : null;
        if (f === 'left') return y <= 1 ? H(0.9) : null;
        if (f !== 'front' || (x !== 6 && x !== 7) || y > 7) return null;
        if (y === 6) return { c: tie, m: 'cloth' };
        if (y === 7) return x === 6 ? H(0.85) : null;
        return H((x + y) % 2 ? 0.78 : 1.05);
      }, false);
    }
  }

  // ----- Overlay: beanie -----
  if (face.accessory === 'beanie') {
    const c = face.accessoryColor;
    paintBox(OVERLAY_BOXES.hat, ({ face: f, y }) => {
      if (f === 'bottom') return null;
      if (f === 'top') return { c, m: 'cloth' };
      if (y <= 1) return { c, m: 'cloth' };
      if (y === 2) return { c: scale(c, 0.8), m: 'cloth' }; // folded brim
      return null;
    });
  }

  if (spec.costume) {
    paintCostume(paintBox, spec.costume, spec, spec.seed);
    if (!['bald', 'buzz', 'mohawk'].includes(hair.style)) hairUnderHat(px, skin, hair.color, spec.seed);
  }

  return px;
}

/**
 * A hat or helmet painted on the hat layer hides the top rows of the head, and short hair often
 * ends right under it, which makes the head look shaved from the side and back. Where the hat
 * stops on the back and the rear of the sides, let a little hair show below it (only over bare skin).
 */
function hairUnderHat(px: Uint8ClampedArray, skin: RGB, hairColor: RGB, seed: number) {
  const alpha = (x: number, y: number) => px[(y * 64 + x) * 4 + 3];
  const isSkin = (x: number, y: number) => {
    const i = (y * 64 + x) * 4;
    return colorDistance([px[i], px[i + 1], px[i + 2]], skin) < 45;
  };
  // [texture x, rows of hair to add]: back face, then the sides by distance from the front
  const cols: [number, number][] = [];
  for (let x = 24; x < 32; x++) cols.push([x, 2]);
  for (let fd = 2; fd < 8; fd++) {
    const rows = fd >= 4 ? 2 : 1;
    cols.push([7 - fd, rows], [16 + fd, rows]);
  }
  for (const [x, rows] of cols) {
    let k = 0;
    while (k < 8 && alpha(x + 32, 8 + k)) k++;
    if (k < 1 || k > 6) continue;
    // hair that already shows below the hat counts towards `rows`
    for (let r = k; r < Math.min(8, k + rows); r++) {
      if (!isSkin(x, 8 + r)) continue;
      const c = scale(hairColor, (r === k + rows - 1 && rows > 1 ? 0.82 : 0.95) + hash(x, r, seed & 0xffff) * 0.1);
      const i = ((8 + r) * 64 + x) * 4;
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
    }
  }
}

// ---------------------------------------------------------------------------
// Mob rendering
// ---------------------------------------------------------------------------

function renderMob(spec: SkinSpec, mob: MobSpec): Uint8ClampedArray {
  const px = new Uint8ClampedArray(64 * 64 * 4);
  const rng = makeRng(spec.seed ^ 0x2545f491);
  const sd = spec.seed & 0xffff;
  const { base, alt, eye } = mob;
  const paintBox = createPainter(px, rng);
  const at = (b: Box, f: Face, x: number, y: number): [number, number] => {
    const [fx, fy] = faceRect(b, f);
    return [fx + x, fy + y];
  };
  const mot = (b: Box, p: Px, c: RGB, spread?: number): Paint => {
    const [x, y] = at(b, p.face, p.x, p.y);
    return { c: mottle(c, x, y, sd, spread), m: 'flat' };
  };
  const B = BASE_BOXES;
  const limbs = [B.rightArm, B.leftArm, B.rightLeg, B.leftLeg];

  switch (mob.kind) {
    case 'creeper': {
      const mouth = scale(eye, 1.15);
      const mossy = mob.variant === 'mossy';
      const tint = (b: Box, p: Px) => {
        const [x, y] = at(b, p.face, p.x, p.y);
        if (mossy && hash(x, y, sd + 7) < 0.18) return { c: mix(base, hex('#6b5a2e'), 0.6), m: 'flat' } as Paint;
        if (hash(x, y, sd + 3) < 0.12) return { c: mix(base, alt, 0.8), m: 'flat' } as Paint;
        return mot(b, p, base, 0.14);
      };
      // Eye/mouth layout variants: 0 classic, 1 eyes one row lower, 2 wider mouth
      const eyeTop = mob.pattern === 1 ? 3 : 2;
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          const { x, y } = p;
          const mx = x <= 3 ? x : 7 - x;
          if ((mx === 1 || mx === 2) && (y === eyeTop || y === eyeTop + 1)) return { c: eye, m: 'flat' };
          const m0 = eyeTop + 2;
          if ((mx === 3 && y >= m0 && y <= m0 + 2) || (mx === 2 && y >= m0 + 1 && y <= m0 + 3 && y <= 7)) return { c: mouth, m: 'flat' };
          if (mob.pattern === 2 && mx === 1 && y === m0 + 3 && y <= 7) return { c: mouth, m: 'flat' };
        }
        return tint(B.head, p);
      });
      paintBox(B.body, (p) => tint(B.body, p));
      for (const l of [B.rightArm, B.leftArm]) paintBox(l, (p) => tint(l, p));
      for (const l of [B.rightLeg, B.leftLeg]) paintBox(l, (p) => (p.face !== 'top' && (p.y >= 10 || p.face === 'bottom') ? mot(l, p, scale(base, 0.7)) : tint(l, p)));
      if (mob.variant === 'charged') {
        const aura = hsl(195, 90, 70);
        for (const o of Object.values(OVERLAY_BOXES)) {
          paintBox(o, (p) => {
            const [x, y] = at(o, p.face, p.x, p.y);
            return (x + y + (sd % 3)) % 5 === 0 && hash(x, y, sd) < 0.6 ? { c: aura, m: 'flat' } : null;
          }, false);
        }
      }
      break;
    }

    case 'skeleton': {
      const gap = mob.variant === 'wither' ? scale(base, 0.45) : alt;
      const bogged = mob.variant === 'bogged';
      const bone = (b: Box, p: Px, c = base): Paint => {
        if (bogged) {
          const [x, y] = at(b, p.face, p.x, p.y);
          if (hash(x >> 1, y, sd + 21) < 0.16) return { c: mottle(alt, x, y, sd, 0.1), m: 'flat' }; // moss
        }
        return mot(b, p, c, 0.06);
      };
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          const { x, y } = p;
          const mx = x <= 3 ? x : 7 - x;
          // eye sockets (pattern 1: taller sockets) with an optional glowing pupil
          const sockTop = mob.pattern === 1 ? 2 : 3;
          if ((mx === 1 || mx === 2) && y >= sockTop && y <= 4) {
            return { c: y === 4 && mx === 2 && colorDistance(eye, gap) > 80 ? eye : scale(gap, 0.6), m: 'flat' };
          }
          if (y === 5 && (x === 3 || x === 4)) return { c: scale(gap, 0.8), m: 'flat' }; // nose hole
          if (y === 6 && x >= 1 && x <= 6) return { c: x % 2 === 0 ? scale(gap, 0.7) : scale(base, 1.04), m: 'flat' }; // teeth
          if (y === 7) return bone(B.head, p, scale(base, 0.88));
        }
        return bone(B.head, p);
      });
      // Rib cage: dark body with bones on top
      paintBox(B.body, (p) => {
        const { face: f, x, y } = p;
        if (f === 'top' || f === 'bottom') return bone(B.body, p);
        const spine = (f === 'front' || f === 'back') && (x === 3 || x === 4);
        const rib = y >= 1 && y <= 7 && y % 2 === 1 && (f === 'right' || f === 'left' || (x >= 1 && x <= 6));
        const collar = y === 0;
        const pelvis = y >= 10 || (y === 9 && (f === 'front' || f === 'back') && x >= 1 && x <= 6);
        if (spine || rib || collar || pelvis) return bone(B.body, p);
        return { c: gap, m: 'flat' };
      });
      // Thin bones: only the middle of each limb face is bone; joints and hands/feet are full width
      for (const l of limbs) {
        paintBox(l, (p) => {
          if (p.face === 'top' || p.face === 'bottom') return bone(l, p);
          if (p.y === 5 || p.y >= 10 || p.x === 1 || p.x === 2) return bone(l, p, p.y === 5 ? scale(base, 1.05) : base);
          return { c: gap, m: 'flat' };
        });
      }
      // Stray: tattered robe
      if (mob.variant === 'stray') {
        const robe = (b: Box, maxY: number) => paintBox(b, (p) => {
          if (p.face === 'bottom' || p.y > maxY) return null;
          const [x, y] = at(b, p.face, p.x, p.y);
          if (p.y >= maxY - 2 && hash(x, y, sd + 11) < 0.45) return null; // ragged hem
          return { c: mottle(alt, x, y, sd, 0.1), m: 'flat' };
        }, false);
        robe(OVERLAY_BOXES.jacket, 11);
        robe(OVERLAY_BOXES.rightPants, 6);
        robe(OVERLAY_BOXES.leftPants, 6);
      }
      if (bogged && !mob.extra.helmet) {
        // mushrooms growing on the head
        const caps: [number, number, RGB][] = mob.extra.flag
          ? [[2, 2, hex('#c0302a')], [5, 5, hex('#8a5a3a')]] : [[5, 2, hex('#8a5a3a')], [2, 5, hex('#c0302a')]];
        paintBox(OVERLAY_BOXES.hat, (p) => {
          if (p.face !== 'top') return null;
          for (const [cx, cy, c] of caps) {
            if (p.x === cx && p.y === cy) return { c, m: 'flat' };
            if (p.x === cx + 1 && p.y === cy) return { c: scale(c, 0.8), m: 'flat' };
            if (p.x === cx && p.y === cy + 1 && c[0] > 150) return { c: WHITE, m: 'flat' };
          }
          return null;
        }, false);
      }
      if (mob.extra.helmet) {
        const hc = mob.extra.helmet;
        paintBox(OVERLAY_BOXES.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return { c: scale(hc, 1.05), m: 'flat' };
          if (p.y <= 1) return { c: hc, m: 'flat' };
          if (p.y === 2) return { c: scale(hc, 0.78), m: 'flat' };
          if ((p.face === 'right' || p.face === 'left') && p.y <= 5 && p.fd >= 2 && p.fd <= 5) return { c: scale(hc, 0.9), m: 'flat' };
          return null;
        }, false);
      }
      break;
    }

    case 'enderman': {
      const suit = mob.variant === 'suit';
      const skinP = (b: Box, p: Px) => {
        const [x, y] = at(b, p.face, p.x, p.y);
        if (mob.extra.flag && hash(x, y, sd + 5) < 0.025) return { c: mix(eye, base, 0.4), m: 'flat' } as Paint; // particles
        return mot(b, p, base, 0.25);
      };
      // eye layouts: 0 = 3-wide glowing slits, 1 = 2-wide, 2 = slits with a dim row above
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          const mx = p.x <= 3 ? p.x : 7 - p.x;
          const wide = mob.pattern === 1 ? mx >= 1 && mx <= 2 : mx <= 2;
          if (p.y === 4 && wide) return { c: mx === 2 ? mix(eye, WHITE, 0.55) : mx === 1 ? eye : scale(eye, 0.65), m: 'flat' };
          if (mob.pattern === 2 && p.y === 3 && wide) return { c: mix(eye, base, 0.75), m: 'flat' };
        }
        return skinP(B.head, p);
      });
      paintBox(B.body, (p) => {
        if (suit && p.face !== 'top' && p.face !== 'bottom') {
          if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y <= 7) return { c: p.y === 0 ? WHITE : scale(eye, 0.8), m: 'flat' }; // tie
          if (p.face === 'front' && (p.x === 2 || p.x === 5) && p.y <= 1) return { c: WHITE, m: 'flat' }; // collar
          return mot(B.body, p, mix(base, hex('#2a2a35'), 0.6), 0.08);
        }
        return skinP(B.body, p);
      });
      for (const l of limbs) {
        const sleeve = suit && (l === B.rightArm || l === B.leftArm);
        paintBox(l, (p) => (sleeve && p.face !== 'bottom' && p.y <= 9 ? mot(l, p, mix(base, hex('#2a2a35'), 0.6), 0.08) : skinP(l, p)));
      }
      break;
    }

    case 'spider': {
      const hairy = (b: Box, p: Px) => {
        const [x, y] = at(b, p.face, p.x, p.y);
        return { c: hash(x, y, sd + 9) < 0.15 ? scale(alt, 0.9) : mottle(base, x, y, sd, 0.2), m: 'flat' } as Paint;
      };
      // eye clusters
      // eye clusters (kept apart so they never merge into a bar)
      const EYES: [number, number][][] = [
        [[1, 4], [2, 4], [5, 4], [6, 4], [2, 2], [5, 2]],
        [[1, 3], [6, 3], [2, 4], [5, 4], [1, 5], [6, 5]],
        [[0, 3], [2, 3], [5, 3], [7, 3], [1, 5], [6, 5]],
      ];
      const eyes = EYES[mob.pattern];
      paintBox(B.head, (p) => {
        if (p.face === 'front') {
          if (eyes.some(([ex, ey]) => ex === p.x && ey === p.y)) return { c: (p.x + p.y) % 2 ? scale(eye, 1.2) : eye, m: 'flat' };
          if (p.y === 6 && (p.x === 2 || p.x === 5)) return { c: mix(alt, WHITE, 0.5), m: 'flat' }; // fangs
          if (p.y === 7 && (p.x === 2 || p.x === 5)) return { c: mix(alt, WHITE, 0.3), m: 'flat' };
        }
        return hairy(B.head, p);
      });
      paintBox(B.body, (p) => {
        // hourglass marking on the back
        if (mob.variant === 'marked' && p.face === 'back' && p.y >= 3 && p.y <= 8) {
          const half = Math.abs(p.y - 5.5);
          if (Math.abs(p.x - 3.5) <= half - 0.5) return { c: eye, m: 'flat' };
        }
        return hairy(B.body, p);
      });
      // segmented legs
      for (const l of limbs) {
        paintBox(l, (p) => (p.face !== 'top' && p.face !== 'bottom' && (p.y === 3 || p.y === 7 || p.y === 11)
          ? mot(l, p, alt, 0.08) : hairy(l, p)));
      }
      break;
    }

    case 'zombie':
      break;
  }
  return px;
}

// ---------------------------------------------------------------------------
// Locks and quality checks
// ---------------------------------------------------------------------------

/** Copy every color that the 'colors' re-roll would change from `from` onto `spec`. */
const restoreColors = (spec: SkinSpec, from: SkinSpec) => {
  if (spec.beast && from.beast) {
    const f = from.beast;
    Object.assign(spec.beast, { base: f.base, alt: f.alt, belly: f.belly, accent: f.accent, glow: f.glow, cloth: f.cloth, cloth2: f.cloth2 });
    return;
  }
  if (spec.mob && spec.mob.kind !== 'zombie' && from.mob) {
    spec.mob.base = from.mob.base;
    spec.mob.alt = from.mob.alt;
    return;
  }
  spec.hair.color = from.hair.color;
  spec.face.eyeColor = from.face.eyeColor;
  spec.face.accessoryColor = from.face.accessoryColor;
  const o = spec.outfit, f = from.outfit;
  Object.assign(o, { topColor: f.topColor, accent: f.accent, bottomColor: f.bottomColor, shoes: f.shoes, sole: f.sole, belt: f.belt, buckle: f.buckle });
  if (spec.costume && from.costume) Object.assign(spec.costume, { main: from.costume.main, alt: from.costume.alt, accent: from.costume.accent, glow: from.costume.glow });
};

/** Contrast problems that can appear when locked and new parts are combined. */
const qualityProblems = (spec: SkinSpec): string[] => {
  if (spec.beast) return [];
  if (spec.mob && spec.mob.kind !== 'zombie') return [];
  if (spec.costume?.kind === 'robot') return [];
  const p: string[] = [];
  if (spec.hair.style !== 'bald' && colorDistance(spec.hair.color, spec.skin) < 60) p.push('hair blends into skin');
  if (spec.face.eyes !== 'alien' && colorDistance(spec.face.eyeColor, spec.skin) < 50) p.push('eyes blend into skin');
  if (!spec.costume || spec.costume.kind === 'cyborg') {
    if (colorDistance(spec.outfit.topColor, spec.skin) < 70) p.push('top blends into skin');
  }
  return p;
};

export interface RandomOptions {
  wild?: boolean;
  base?: SkinSpec | null;
  part?: RerollPart;
  theme?: Theme;
  /** Parts to keep as they are. */
  locks?: RerollPart[];
  /** Female or male look for humans and costumes ('any' picks one, or keeps the current one on re-rolls). */
  gender?: GenderChoice;
  /** Month (0-11) for seasonal "Surprise me" picks; defaults to the current month. */
  month?: number;
  /** Use this skin tone for new people (e.g. to match a head kept from another skin). */
  skinTone?: RGB;
}

const generateWithLocks = (opts: RandomOptions): SkinSpec => {
  const { base, locks = [] } = opts;
  const part = opts.part ?? 'all';
  if (!base || !locks.length) return generateSpec(opts);

  if (part === 'all') {
    // Changing kind (e.g. human -> robot) can't keep locked parts, so stay on the current kind when the theme allows it
    if (!themeIncludes(opts.theme ?? 'human', base)) return generateSpec(opts);
    let spec = base;
    for (const p of rerollsFor(base)) {
      if (!locks.includes(p)) spec = generateSpec({ ...opts, base: spec, part: p, seed: undefined });
    }
    if (locks.includes('colors')) restoreColors(spec, base);
    return spec;
  }

  const spec = generateSpec(opts);
  if (locks.includes('colors') && part !== 'colors') restoreColors(spec, base);
  return spec;
};

/**
 * Generate (or re-roll) and render a valid skin, keeping locked parts.
 * Retries if validation or the contrast checks fail, or if a re-roll changed nothing.
 */
export function createRandomSkin(opts: RandomOptions = {}) {
  // a re-roll should always look different from the skin it replaces
  const before = opts.base ? renderSkin(opts.base) : null;
  let fallback: { spec: SkinSpec; pixels: Uint8ClampedArray } | null = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const spec = generateWithLocks(opts);
    const pixels = renderSkin(spec);
    if (validateSkin(pixels).length) continue;
    const unchanged = before && pixels.every((v, i) => v === before[i]);
    if (unchanged || qualityProblems(spec).length) { fallback ??= { spec, pixels }; continue; }
    return { spec, pixels };
  }
  if (fallback) return fallback;
  throw new Error('Could not generate a valid skin');
}

/**
 * "Match my build": a block disguise in one chosen colour (hex), with a random texture
 * (speckled, block-like or planks).
 */
export function customCamo(color: string) {
  const spec = generateSpec({ theme: 'blockCamo' });
  const c = spec.costume!;
  c.variant = 'custom';
  const [main, alt, accent, glow] = shadesOf(hex(color));
  Object.assign(c, { main, alt, accent, glow });
  return { spec, pixels: renderSkin(spec) };
}

/** A block disguise of one particular block, in its true colours. */
export function blockCamoSkin(id: string) {
  const block = BLOCK_MAP[id] ?? BLOCK_MAP.stone;
  const spec = generateSpec({ theme: 'blockCamo' });
  const c = spec.costume!;
  c.variant = block.id;
  [c.main, c.alt, c.accent, c.glow] = block.colors.map(hex);
  return { spec, pixels: renderSkin(spec) };
}

// ---------------------------------------------------------------------------
// Skin of the day: the same skin for everyone on a given date
// ---------------------------------------------------------------------------

/** A number from a date key ("2026-12-05"), the same everywhere. */
const daySeed = (day: string) => {
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};

/** The theme of the day: people, mobs and every costume family take turns at random. */
export const dailyTheme = (day: string): Theme => {
  const pool: Theme[] = ['human', 'mob', ...COSTUME_GROUPS.map((g) => g.id)];
  return pool[daySeed(day) % pool.length];
};

/** The skin of the day (a good-looking roll of the day's theme, from the day's seed). */
export function dailySkin(day: string) {
  const theme = dailyTheme(day);
  const base = daySeed(day + ':skin');
  let first: { spec: SkinSpec; pixels: Uint8ClampedArray } | null = null;
  for (let i = 0; i < 24; i++) {
    const spec = generateSpec({ theme, seed: (base + i * 7919) >>> 0, month: 0 });
    const pixels = renderSkin(spec);
    if (validateSkin(pixels).length) continue;
    first ??= { spec, pixels };
    if (!qualityProblems(spec).length) return { theme, spec, pixels };
  }
  return { theme, ...(first ?? (() => { const spec = generateSpec({ theme }); return { spec, pixels: renderSkin(spec) }; })()) };
}
