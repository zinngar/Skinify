/**
 * Pop-culture themes: heroes, spooky, adventure, jobs and stars (holidays and sports live in skinEvents.ts; food, onesies, history and more jobs in skinExtra.ts; storybook, circus and outdoors in skinMore.ts). These are original archetype
 * costumes (no specific characters), painted over a normal human skin like the other costumes.
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, NEAR_BLACK, WHITE,
  colorDistance, hash, hex, hsl, mix, mottle, pick, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';
import type { CostumeSpec, HumanLike } from './skinCostumes.ts';
import { BOOT, BRIGHT, DARK, H, LEATHER, at, cloth, distinct, flat, isSide, leather, metal, mx, numberAt, paintKit, randomHue } from './skinPaintKit.ts';
import {
  EVENT_LABELS, EVENT_VARIANTS, HOLIDAY_KINDS, SPORT_KINDS, adaptEventHuman, eventRerolls, genEventColors, paintEventCostume,
  type EventKind,
} from './skinEvents.ts';
import {
  EXTRA_JOB_KINDS, EXTRA_LABELS, EXTRA_VARIANTS, FOOD_KINDS, HISTORY_KINDS, ONESIE_KINDS,
  adaptExtraHuman, extraRerolls, genExtraColors, isExtraKind, paintExtraCostume, type ExtraKind,
} from './skinExtra.ts';
import {
  CIRCUS_KINDS, MORE_LABELS, MORE_VARIANTS, OUTDOOR_KINDS, STORYBOOK_KINDS,
  adaptMoreHuman, genMoreColors, isMoreKind, moreRerolls, paintMoreCostume, type MoreKind,
} from './skinMore.ts';
import {
  FUNNY_KINDS, FUNNY_LABELS, FUNNY_VARIANTS, adaptFunnyHuman, funnyRerolls, genFunnyColors, isFunnyKind, paintFunnyCostume, type FunnyKind,
} from './skinFunny.ts';
import {
  CAMO_KINDS, CAMO_LABELS, CAMO_VARIANTS, adaptCamoHuman, camoRerolls, genCamoColors, isCamoKind, paintCamoCostume, type CamoKind,
} from './skinCamo.ts';
import {
  GALAXY_KINDS, GALAXY_LABELS, GALAXY_VARIANTS, adaptGalaxyHuman, galaxyRerolls, genGalaxyColors, isGalaxyKind, paintGalaxyCostume, type GalaxyKind,
} from './skinGalaxy.ts';
import {
  QUEST_KINDS, QUEST_LABELS, QUEST_VARIANTS, adaptQuestHuman, genQuestColors, isQuestKind, paintQuestCostume, questRerolls, type QuestKind,
} from './skinQuest.ts';
import {
  LEGEND_LABELS, LEGEND_VARIANTS, MYTHIC_KINDS, NEON_KINDS, adaptLegendHuman, genLegendColors, isLegendKind, legendRerolls, paintLegendCostume, type LegendKind,
} from './skinLegends.ts';

export type PopKind =
  | EventKind
  | ExtraKind
  | MoreKind
  | FunnyKind
  | CamoKind
  | GalaxyKind
  | QuestKind
  | LegendKind
  | 'superhero' | 'villain' | 'luchador'
  | 'vampire' | 'mummy' | 'werewolf' | 'scarecrow'
  | 'pirate' | 'cowboy' | 'viking' | 'samurai'
  | 'chef' | 'firefighter' | 'doctor' | 'builder' | 'scientist'
  | 'rockstar' | 'popstar' | 'athlete' | 'gamer';

export const POP_GROUPS: { id: string; label: string; kinds: PopKind[] }[] = [
  { id: 'heroes', label: 'Heroes', kinds: ['superhero', 'villain', 'luchador'] },
  { id: 'spooky', label: 'Spooky', kinds: ['vampire', 'mummy', 'werewolf', 'scarecrow'] },
  { id: 'adventure', label: 'Adventure', kinds: ['pirate', 'cowboy', 'viking', 'samurai'] },
  { id: 'jobs', label: 'Jobs', kinds: ['chef', 'firefighter', 'doctor', 'builder', 'scientist', ...EXTRA_JOB_KINDS] },
  { id: 'stars', label: 'Stars', kinds: ['rockstar', 'popstar', 'gamer'] },
  { id: 'funny', label: 'Funny', kinds: FUNNY_KINDS },
  { id: 'camo', label: 'Camo', kinds: CAMO_KINDS },
  { id: 'galaxy', label: 'Space saga', kinds: GALAXY_KINDS },
  { id: 'quest', label: 'Adventurers', kinds: QUEST_KINDS },
  { id: 'neon', label: 'Cyberpunk', kinds: NEON_KINDS },
  { id: 'mythic', label: 'Mythic folk', kinds: MYTHIC_KINDS },
  { id: 'food', label: 'Food', kinds: FOOD_KINDS },
  { id: 'onesies', label: 'Onesies', kinds: ONESIE_KINDS },
  { id: 'history', label: 'History', kinds: HISTORY_KINDS },
  { id: 'storybook', label: 'Storybook', kinds: STORYBOOK_KINDS },
  { id: 'circus', label: 'Circus', kinds: CIRCUS_KINDS },
  { id: 'outdoors', label: 'Outdoors', kinds: OUTDOOR_KINDS },
  { id: 'holidays', label: 'Holidays', kinds: HOLIDAY_KINDS },
  { id: 'sports', label: 'Sports', kinds: ['athlete', ...SPORT_KINDS] },
];
export const POP_KINDS: PopKind[] = POP_GROUPS.flatMap((g) => g.kinds);
const EVENT_KINDS: string[] = [...HOLIDAY_KINDS, ...SPORT_KINDS];
const isEventKind = (k: string): k is EventKind => EVENT_KINDS.includes(k);
export const isPopKind = (k: string): k is PopKind => (POP_KINDS as string[]).includes(k);

export const POP_LABELS: Record<PopKind, string> = {
  superhero: 'Superhero', villain: 'Supervillain', luchador: 'Masked wrestler',
  vampire: 'Vampire', mummy: 'Mummy', werewolf: 'Werewolf', scarecrow: 'Scarecrow',
  pirate: 'Pirate', cowboy: 'Cowboy', viking: 'Viking', samurai: 'Samurai',
  chef: 'Chef', firefighter: 'Firefighter', doctor: 'Doctor', builder: 'Builder', scientist: 'Scientist',
  rockstar: 'Rock star', popstar: 'Pop star', athlete: 'Basketball / soccer', gamer: 'Gamer',
  ...EVENT_LABELS,
  ...EXTRA_LABELS,
  ...MORE_LABELS,
  ...FUNNY_LABELS,
  ...CAMO_LABELS,
  ...GALAXY_LABELS,
  ...QUEST_LABELS,
  ...LEGEND_LABELS,
};

export const POP_VARIANTS: Record<PopKind, Record<string, number>> = {
  superhero: { classic: 70, cowl: 30 }, villain: { villain: 1 }, luchador: { luchador: 1 },
  vampire: { vampire: 1 }, mummy: { mummy: 1 }, werewolf: { werewolf: 1 }, scarecrow: { scarecrow: 1 },
  pirate: { captain: 55, deckhand: 45 }, cowboy: { cowboy: 1 }, viking: { viking: 1 }, samurai: { samurai: 1 },
  chef: { chef: 1 }, firefighter: { firefighter: 1 }, doctor: { coat: 60, scrubs: 40 }, builder: { builder: 1 }, scientist: { scientist: 1 },
  rockstar: { rockstar: 1 }, popstar: { popstar: 1 }, athlete: { basketball: 50, soccer: 50 }, gamer: { gamer: 1 },
  ...EVENT_VARIANTS,
  ...EXTRA_VARIANTS,
  ...MORE_VARIANTS,
  ...FUNNY_VARIANTS,
  ...CAMO_VARIANTS,
  ...GALAXY_VARIANTS,
  ...QUEST_VARIANTS,
  ...LEGEND_VARIANTS,
};

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

export function genPopColors(rng: Rng, wild: boolean, c: CostumeSpec, skin: RGB) {
  const k = c.kind as PopKind;
  if (isEventKind(k)) return genEventColors(rng, wild, c);
  if (isExtraKind(k)) return genExtraColors(rng, wild, c);
  if (isMoreKind(k)) return genMoreColors(rng, wild, c);
  if (isFunnyKind(k)) return genFunnyColors(rng, wild, c);
  if (isCamoKind(k)) return genCamoColors(rng, wild, c);
  if (isGalaxyKind(k)) return genGalaxyColors(rng, wild, c);
  if (isQuestKind(k)) return genQuestColors(rng, wild, c);
  if (isLegendKind(k)) return genLegendColors(rng, wild, c);
  const bright = () => (wild ? randomHue(rng, 70, 45) : pick(rng, BRIGHT));
  switch (k) {
    case 'superhero':
      c.main = bright();
      c.alt = distinct(rng, [...BRIGHT, hex('#f0f0ea')], [c.main], 110);
      c.accent = distinct(rng, H('#f0d030', '#f0f0ea', '#c8202a', '#2050c0', '#1d1d22'), [c.main], 120);
      c.glow = rng() < 0.5 ? c.alt : distinct(rng, H('#c8202a', '#1d2a5a', '#f0d030', '#1d1d22'), [c.main], 90);
      break;
    case 'villain':
      c.main = wild ? randomHue(rng, 40, 18) : pick(rng, DARK);
      c.alt = distinct(rng, H('#7a2ab0', '#2f9a4a', '#b82a2a', '#1aa0a0', '#d06a1a', '#c0c0c8'), [c.main], 90);
      c.accent = distinct(rng, H('#f0d030', '#e8e8f0', '#40e080', '#e04040'), [c.main, c.alt], 80);
      c.glow = pick(rng, [hsl(0, 90, 55), hsl(130, 85, 55), hsl(280, 85, 65), hsl(45, 95, 60)]);
      break;
    case 'luchador':
      c.main = bright();
      c.alt = distinct(rng, [...H('#f0f0ea', '#f0d030', '#c0c4cc'), ...BRIGHT], [c.main], 120);
      c.accent = distinct(rng, H('#f0d030', '#f0f0ea', '#c0c4cc', '#1d1d22'), [c.main, c.alt], 70);
      c.glow = c.alt;
      break;
    case 'vampire':
      c.main = wild ? randomHue(rng, 40, 14) : pick(rng, H('#17171c', '#17171c', '#241828', '#1c1424'));
      c.alt = wild ? randomHue(rng, 70, 35) : pick(rng, H('#9a1020', '#6a1030', '#7a1a5a', '#8a0f1a'));
      c.accent = hex('#ebe7df');
      c.glow = hex('#c81828');
      break;
    case 'mummy':
      c.main = pick(rng, H('#d9cfb0', '#cfc6a8', '#e2dcc8', '#c4b590'));
      c.alt = scale(c.main, 0.8);
      c.accent = hex('#3a3226');
      c.glow = pick(rng, [NEAR_BLACK, NEAR_BLACK, hsl(120, 90, 55), hsl(45, 95, 55), hsl(190, 90, 60)]);
      break;
    case 'werewolf':
      c.main = wild ? randomHue(rng, 30, 30) : pick(rng, H('#5a4030', '#4a4440', '#2a2624', '#7a6450', '#6a6a70'));
      c.alt = mix(c.main, WHITE, 0.35);
      c.accent = distinct(rng, H('#a8232e', '#2f5a9a', '#3a6a3a', '#d9d4c7', '#6b4a2a'), [c.main], 70);
      c.glow = pick(rng, [hsl(48, 95, 55), hsl(30, 95, 55), hsl(0, 85, 55)]);
      break;
    case 'scarecrow':
      c.main = pick(rng, H('#b89b6a', '#a8875a', '#c9ad7c'));
      c.alt = wild ? randomHue(rng, 60, 40) : pick(rng, H('#a8232e', '#2f5a9a', '#3a6a3a', '#7a4a2a'));
      c.accent = hex('#e0c050');
      c.glow = pick(rng, H('#d9b85a', '#6b4a2a', '#4a3a2a'));
      break;
    case 'pirate':
      c.main = wild ? randomHue(rng, 50, 30) : pick(rng, H('#7a1f2b', '#1f2d5a', '#4a3020', '#1d1d22', '#2a4a2a'));
      c.alt = pick(rng, H('#1d1d22', '#a8232e', '#1f2d5a'));
      c.accent = hex('#d4b04a');
      c.glow = wild ? randomHue(rng, 70, 45) : pick(rng, H('#a8232e', '#1d1d22', '#2050c0', '#7a2ab0'));
      break;
    case 'cowboy':
      c.main = pick(rng, H('#6b4a2a', '#8a6a3a', '#2a2420', '#c9b08a', '#5a3a22'));
      c.alt = wild ? randomHue(rng, 60, 45) : pick(rng, H('#a8232e', '#2f5a9a', '#3a6a3a', '#d9d4c7', '#c97a2a'));
      c.accent = distinct(rng, H('#c8302f', '#2f6db5', '#e0b030', '#1d1d22'), [c.alt], 90);
      c.glow = pick(rng, H('#34507a', '#2a3a5a', '#5a6a8a'));
      break;
    case 'viking':
      c.main = wild ? randomHue(rng, 50, 35) : pick(rng, H('#7a1f2b', '#24408f', '#1f6b3a', '#6b4a2a', '#5a5f69'));
      c.alt = pick(rng, H('#8a6a4a', '#5a4a3a', '#c9c0b0', '#3a3a3a'));
      c.accent = pick(rng, H('#a9adb3', '#8a9099', '#b8a070'));
      c.glow = hex('#d4b04a');
      break;
    case 'samurai':
      c.main = wild ? randomHue(rng, 55, 30) : pick(rng, H('#8a1a1a', '#1d1d22', '#1d2a4a', '#5a2a1a'));
      c.alt = distinct(rng, H('#d4b04a', '#2f6db5', '#e8e4da', '#c8302f', '#3a8a5a'), [c.main], 90);
      c.accent = hex('#d4b04a');
      c.glow = pick(rng, H('#2a2a33', '#3a2a4a', '#1f2a3a', '#4a4440'));
      break;
    case 'chef':
      c.main = hex('#f0f0ec');
      c.alt = hex('#26262b');
      c.accent = wild ? randomHue(rng, 70, 45) : pick(rng, H('#c8302f', '#2f6db5', '#1d1d22', '#e0b030'));
      c.glow = pick(rng, H('#26262b', '#d4b04a'));
      break;
    case 'firefighter':
      c.main = pick(rng, H('#c9a85a', '#1d1d22', '#d9b830', '#8a1a1a'));
      c.alt = c.main[0] > 190 && c.main[1] > 160 ? hex('#d0d4d8') : pick(rng, H('#e8e070', '#d0d4d8'));
      c.accent = distinct(rng, H('#c8202a', '#e0b030', '#1d1d22', '#f0f0ea'), [c.main], 80);
      c.glow = hex('#d4b04a');
      break;
    case 'doctor':
      c.main = hex('#eef0f2');
      c.alt = wild ? randomHue(rng, 45, 50) : pick(rng, H('#3aa0a0', '#4a7ac8', '#6a9a5a', '#9a6ac8', '#2a4a7a'));
      c.accent = hex('#3a3d44');
      c.glow = hex('#c9ccd1');
      break;
    case 'builder':
      c.main = pick(rng, H('#ff7a1a', '#d8e830', '#ff7a1a'));
      c.alt = hex('#d8dce0');
      c.accent = distinct(rng, H('#f0c020', '#f07020', '#f0f0ea', '#2f6db5'), [c.main], 60);
      c.glow = pick(rng, H('#3a4a6a', '#6b5a3a', '#4a4a50'));
      break;
    case 'scientist':
      c.main = hex('#eef0f2');
      c.alt = pick(rng, H('#7fd0e0', '#c0e070', '#e0a050', '#c090e0'));
      c.accent = pick(rng, H('#3fa0e0', '#e0e050', '#8a5ad0', '#40c070'));
      c.glow = wild ? randomHue(rng, 70, 45) : pick(rng, H('#c8302f', '#2f6db5', '#3a3d44', '#2f8a4a'));
      break;
    case 'rockstar':
      c.main = pick(rng, H('#1d1d22', '#1d1d22', '#3a2a2a', '#2a2a3a'));
      c.alt = wild ? randomHue(rng, 75, 50) : pick(rng, H('#c8302f', '#e8e4da', '#2f6db5', '#e0b030', '#8a2be2'));
      c.accent = hex('#c9ccd1');
      c.glow = distinct(rng, H('#1d1d22', '#f0f0ea', '#e0b030', '#c8302f'), [c.alt], 100);
      break;
    case 'popstar':
      c.main = wild ? randomHue(rng, 80, 55) : pick(rng, H('#e040a0', '#8a40e0', '#40c0e0', '#e0b030', '#f0f0f0', '#e04040'));
      c.alt = distinct(rng, H('#f0f0f0', '#d4b04a', '#c9ccd1', '#1d1d22'), [c.main], 90);
      c.accent = distinct(rng, H('#ffffff', '#ffe680'), [c.main], 60);
      c.glow = hex('#2a2a2e');
      break;
    case 'athlete':
      c.main = bright();
      c.alt = distinct(rng, [...BRIGHT, hex('#f0f0ea')], [c.main], 120);
      c.accent = distinct(rng, [...BRIGHT, hex('#f0f0ea')], [c.main], 80);
      c.glow = pick(rng, H('#f0f0ea', '#1d1d22', '#e04040', '#40e0a0', '#f0d030'));
      break;
    case 'gamer':
      c.main = wild ? randomHue(rng, 50, 35) : pick(rng, H('#2a2a33', '#3a3d44', '#2a3a5a', '#4a2a5a', '#8a1a2a', '#2a4a3a'));
      c.alt = pick(rng, H('#1d1d22', '#e8e8ec'));
      c.accent = pick(rng, [hsl(190, 95, 58), hsl(300, 90, 62), hsl(130, 90, 52), hsl(15, 95, 58)]);
      c.glow = pick(rng, H('#26262b', '#3a3d44', '#4a4a55'));
      break;
  }
  void skin;
}

// ---------------------------------------------------------------------------
// Human tweaks and re-roll buttons
// ---------------------------------------------------------------------------

/** Kinds that hide all hair (masks, wraps, sacks, fur). */
const HAIRLESS: PopKind[] = ['luchador', 'mummy', 'werewolf', 'scarecrow'];

export function adaptPopHuman(rng: Rng, wild: boolean, kind: PopKind, h: HumanLike, parts: { skin?: boolean; hair?: boolean; face?: boolean; outfit?: boolean }) {
  if (isEventKind(kind)) return adaptEventHuman(rng, wild, kind, h, parts);
  if (isExtraKind(kind)) return adaptExtraHuman(rng, wild, kind, h, parts);
  if (isMoreKind(kind)) return adaptMoreHuman(rng, wild, kind, h, parts);
  if (isFunnyKind(kind)) return adaptFunnyHuman(rng, wild, kind, h, parts);
  if (isCamoKind(kind)) return adaptCamoHuman(rng, wild, kind, h, parts);
  if (isGalaxyKind(kind)) return adaptGalaxyHuman(rng, wild, kind, h, parts);
  if (isQuestKind(kind)) return adaptQuestHuman(rng, wild, kind, h, parts);
  if (isLegendKind(kind)) return adaptLegendHuman(rng, wild, kind, h, parts);
  if (parts.hair && HAIRLESS.includes(kind)) h.hair.style = 'bald';
  if (parts.face) {
    h.face.accessory = kind === 'rockstar' && rng() < 0.4 ? 'sunglasses' : 'none';
    if (['superhero', 'luchador', 'mummy', 'werewolf', 'scarecrow', 'firefighter', 'samurai'].includes(kind)) h.face.facialHair = 'none';
  }
  switch (kind) {
    case 'vampire':
      if (parts.skin) h.skin = wild ? randomHue(rng, 25, 84) : pick(rng, H('#ece6e2', '#dedad8', '#d2d6de', '#e2d8e8', '#d4dcd2'));
      if (parts.hair) {
        h.hair.style = pick(rng, ['sidePart', 'short', 'bob', 'long']);
        h.hair.color = pick(rng, H('#141418', '#1e1a1a', '#2a1a14', '#e8e8e8'));
      }
      if (parts.face) Object.assign(h.face, { eyes: 'classic', eyeColor: hex('#c81828'), facialHair: 'none', mouth: 'line', blush: false });
      break;
    case 'viking':
      if (parts.hair) {
        h.hair.style = pick(rng, ['long', 'long', 'short', 'sidePart']);
        h.hair.color = pick(rng, H('#d8b860', '#b8682a', '#8a4a22', '#5a3a22', '#e0c890'));
      }
      if (parts.face && rng() < 0.8) h.face.facialHair = 'beard';
      break;
    case 'pirate':
      if (parts.face) h.face.facialHair = pick(rng, ['beard', 'beard', 'stubble', 'mustache', 'none']);
      break;
    case 'scientist':
      if (parts.hair && rng() < 0.45) {
        h.hair.style = 'spiky';
        h.hair.color = pick(rng, H('#e8e8e8', '#b8b8b8'));
      }
      break;
    case 'rockstar':
      if (parts.hair) {
        h.hair.style = pick(rng, ['long', 'mohawk', 'spiky', 'bob', 'long']);
        h.hair.color = wild ? randomHue(rng, 80, 55) : pick(rng, H('#141418', '#e8e4c8', '#c8302f', '#2f6db5', '#8a2be2', '#e04090', '#3ac080'));
      }
      break;
    case 'popstar':
      if (parts.hair) {
        h.hair.style = pick(rng, ['long', 'bob', 'long', 'spiky']);
        if (rng() < 0.5) h.hair.color = pick(rng, H('#f0d8e8', '#e8c860', '#e070b0', '#70c0f0', '#a070e0'));
      }
      break;
  }
}

/** Re-roll buttons that visibly change something for this costume. */
export function popRerolls(c: CostumeSpec): ('skin' | 'hair' | 'face' | 'outfit' | 'colors')[] {
  const k = c.kind as PopKind;
  if (isEventKind(k)) return eventRerolls(c);
  if (isExtraKind(k)) return extraRerolls(c);
  if (isMoreKind(k)) return moreRerolls(c);
  if (isFunnyKind(k)) return funnyRerolls(c);
  if (isCamoKind(k)) return camoRerolls(c);
  if (isGalaxyKind(k)) return galaxyRerolls(c);
  if (isQuestKind(k)) return questRerolls(c);
  if (isLegendKind(k)) return legendRerolls(c);
  if (k === 'mummy' || k === 'werewolf' || k === 'scarecrow') return ['outfit', 'colors'];
  if (k === 'luchador') return ['skin', 'face', 'outfit', 'colors'];
  if (k === 'superhero' && c.variant === 'cowl') return ['skin', 'outfit', 'colors'];
  if ((k === 'villain' && c.flag) || (k === 'samurai' && c.flag)) return ['skin', 'face', 'outfit', 'colors'];
  return ['skin', 'hair', 'face', 'outfit', 'colors'];
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

/** Chest emblems on the 8x12 body front: diamond, lightning bolt, star. */
const EMBLEMS: string[][] = [
  ['...##...', '..####..', '.######.', '..####..', '...##...'],
  ['....##..', '...##...', '..####..', '...##...', '..##....'],
  ['...##...', '.######.', '..####..', '..#..#..', '........'],
];
const emblemAt = (pattern: number, x: number, y: number, top = 2) => {
  const row = EMBLEMS[pattern % 3][y - top];
  return !!row && row[x] === '#';
};

export function paintPopCostume(paint: BoxPainter, c: CostumeSpec, h: HumanLike, seed: number) {
  if (isEventKind(c.kind)) return paintEventCostume(paint, c, h, seed);
  if (isExtraKind(c.kind)) return paintExtraCostume(paint, c, h, seed);
  if (isMoreKind(c.kind)) return paintMoreCostume(paint, c, h, seed);
  if (isFunnyKind(c.kind)) return paintFunnyCostume(paint, c, h, seed);
  if (isCamoKind(c.kind)) return paintCamoCostume(paint, c, h, seed);
  if (isGalaxyKind(c.kind)) return paintGalaxyCostume(paint, c, h, seed);
  if (isQuestKind(c.kind)) return paintQuestCostume(paint, c, h, seed);
  if (isLegendKind(c.kind)) return paintLegendCostume(paint, c, h, seed);
  const { main, alt, accent, glow } = c;
  const sd = seed & 0xffff;
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const skin: Paint = { c: h.skin, m: 'skin' };
  const { mot, plaid, hat, coatTails } = paintKit(paint, sd);

  switch (c.kind as PopKind) {
    // ----- Heroes -----
    case 'superhero': {
      const cowl = c.variant === 'cowl';
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 8) return p.face === 'front' && (p.x === 3 || p.x === 4) ? flat(accent) : cloth(alt);
        if (p.face === 'front' && emblemAt(c.pattern, p.x, p.y)) return flat(accent);
        if (p.face === 'back') return cloth(p.y === 0 ? scale(glow, 0.85) : glow); // cape
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 8 ? cloth(alt) : cloth(main)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 8) return cloth(p.y === 8 && isSide(p) ? scale(alt, 0.85) : alt);
          if (c.flag2 && (p.y <= 2 || p.face === 'top')) return cloth(alt); // trunks
          return cloth(main);
        });
      }
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (p.face === 'back' && p.y <= 8 ? cloth(glow) : null), false); // long cape
      if (cowl) {
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face !== 'front') return cloth(main);
          if (p.y === 4 && (mx(p.x) === 1 || mx(p.x) === 2)) return flat(WHITE); // lenses
          if (p.y <= 4 || p.x === 0 || p.x === 7) return cloth(main);
          return null; // chin and mouth show
        }, false);
      } else if (c.flag) {
        paint(O.hat, (p) => {
          if (p.face !== 'front') return (p.face === 'right' || p.face === 'left') && p.y === 4 && p.fd <= 2 ? cloth(alt) : null;
          if (p.y === 3 && p.x >= 1 && p.x <= 6) return cloth(alt);
          if (p.y === 4 && (p.x === 0 || p.x === 3 || p.x === 4 || p.x === 7)) return cloth(alt); // domino mask
          return null;
        }, false);
      }
      break;
    }

    case 'villain': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y <= 1 && p.face !== 'back') return cloth(alt); // collar
        if (p.y === 8) return cloth(scale(main, 0.65));
        if (p.face === 'front' && emblemAt(c.pattern, p.x, p.y)) return flat(accent);
        if (p.face === 'back') return cloth(scale(alt, 0.7)); // cape
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(alt) : p.y <= 1 ? cloth(scale(main, 1.2)) : cloth(main)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(scale(main, 0.6)) : cloth(main)));
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (p.face === 'back' && p.y <= 9 ? cloth(scale(alt, 0.7)) : null), false);
      if (c.flag2) {
        paint(B.head, (p) => (p.face === 'front' && p.y === 4 && (mx(p.x) === 1 || mx(p.x) === 2) ? flat(mx(p.x) === 2 ? glow : mix(glow, WHITE, 0.4)) : null));
      }
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (c.flag) {
          // hood
          if (p.face === 'front') return p.y <= 1 || p.x === 0 || p.x === 7 ? cloth(scale(alt, 0.55)) : null;
          return cloth(scale(alt, p.face === 'top' ? 0.6 : 0.55));
        }
        // tall collar behind the head
        if (p.face === 'back' && p.y >= 4) return cloth(alt);
        if ((p.face === 'right' || p.face === 'left') && p.y >= 5 && p.fd >= 5) return cloth(alt);
        return null;
      }, false);
      break;
    }

    case 'luchador': {
      paint(B.head, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face !== 'front') {
          if (p.face === 'back' && (p.x === 3 || p.x === 4) && p.y >= 2 && p.y <= 6) return cloth(p.y % 2 ? accent : scale(accent, 0.7)); // laces
          if (p.face === 'top' && (p.x === 3 || p.x === 4)) return cloth(alt);
          return cloth(main);
        }
        const m = mx(p.x);
        if (p.y === 4 && (m === 1 || m === 2)) return null; // eye holes
        if ((p.y === 3 || p.y === 5) && (m === 1 || m === 2)) return cloth(alt); // eye trim
        if (p.y === 4 && (m === 0 || m === 3)) return cloth(alt);
        if (p.y >= 6 && p.x >= 2 && p.x <= 5) return null; // mouth and chin
        if (p.y === 5 && p.x >= 3 && p.x <= 4) return cloth(alt);
        if ((p.x === 3 || p.x === 4) && p.y <= 2) return cloth(accent); // forehead stripe
        return cloth(main);
      });
      paint(B.body, (p) => {
        if (isSide(p) && p.y === 9) return cloth(accent); // belt
        if (p.y >= 10 || p.face === 'bottom') return cloth(main); // tights
        if (h.gender === 'female' && p.y >= 1) return cloth(p.y === 1 ? alt : main); // singlet
        return skin; // bare chest
      });
      for (const a of arms) paint(a, (p) => (p.y >= 9 && isSide(p) ? cloth(p.y === 9 ? WHITE : scale(WHITE, 0.9)) : skin)); // wrist tape
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 8) return cloth(p.face === 'front' && p.y >= 8 && p.y <= 10 && p.x % 2 ? accent : alt); // boots
          if ((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2)) return cloth(alt);
          return cloth(main);
        });
      }
      break;
    }

    // ----- Spooky -----
    case 'vampire': {
      paint(B.head, (p) => (p.face === 'front' && p.y === 7 && (p.x === 3 || p.x === 4) ? flat(WHITE) : null)); // fangs
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.face === 'front' && (p.x === 3 || p.x === 4)) return p.y <= 1 ? cloth(alt) : cloth(accent); // cravat + shirt
        if (p.face === 'front' && (p.x === 2 || p.x === 5) && p.y <= 5) return cloth(scale(main, 1.6)); // lapels
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? cloth(accent) : cloth(main)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? leather(BOOT) : cloth(scale(main, 0.9))));
      paint(O.jacket, (p) => (p.face === 'back' ? cloth(scale(main, 1.25)) : null), false); // cape
      for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (p.face === 'back' && p.y <= 9 ? cloth(scale(main, 1.25)) : null), false);
      paint(O.hat, (p) => {
        if (p.face === 'back' && p.y >= 3) return cloth(alt); // high collar
        if ((p.face === 'right' || p.face === 'left') && p.y >= 4 && p.fd >= 5) return cloth(p.fd === 5 ? scale(alt, 0.8) : alt);
        return null;
      }, false);
      break;
    }

    case 'mummy': {
      const wrap = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        if (hash(x, y, sd + 1) < 0.04) return flat(accent); // gaps in the wrapping
        const band = (y + (x >> 1) + (sd & 3)) % 3;
        return cloth(mottle(band === 0 ? alt : main, x, y, sd, 0.05));
      };
      paint(B.head, (p) => {
        if (p.face === 'front' && p.y === 4 && p.x >= 1 && p.x <= 6) {
          const m = mx(p.x);
          if (m === 2 && colorDistance(glow, NEAR_BLACK) > 50) return flat(glow);
          return flat(m === 3 ? alt : accent); // eye slit
        }
        return wrap(B.head, p);
      });
      for (const b of [B.body, ...arms, ...legs]) paint(b, (p) => wrap(b, p));
      // loose bandage ends
      paint(O.jacket, (p) => {
        const [x, y] = at(O.jacket, p);
        return isSide(p) && p.y >= 9 && hash(x, y, sd + 2) < 0.15 ? cloth(main) : null;
      }, false);
      for (const a of [O.rightSleeve, O.leftSleeve]) paint(a, (p) => (isSide(p) && p.y === 11 && p.x % 3 === (c.pattern % 3) ? cloth(main) : null), false);
      break;
    }

    case 'werewolf': {
      const fur = (b: Box, p: Px, col = main): Paint => {
        const [x, y] = at(b, p);
        return { c: scale(mottle(col, x, y, sd, 0.09), 1 + (hash(x, 0, sd) - 0.5) * 0.14), m: 'flat' };
      };
      const claw = hex('#e8e0cc');
      const pants = hex('#3d4f6e');
      paint(B.head, (p) => {
        if (p.face !== 'front') return fur(B.head, p);
        const { x, y } = p;
        const m = mx(x);
        if (y === 3 && m === 1) return flat(glow);
        if (y === 3 && m === 2) return flat(scale(glow, 0.6));
        if (y === 2 && (m === 1 || m === 2)) return flat(scale(main, 0.55)); // brow
        if (y >= 5 && x >= 2 && x <= 5) {
          if (y === 5 && (x === 3 || x === 4)) return flat(hex('#141414')); // nose
          if (y === 7 && (x === 2 || x === 5)) return flat(WHITE); // fangs
          if (y === 7) return flat(scale(main, 0.4));
          return fur(B.head, p, alt);
        }
        return fur(B.head, p);
      });
      paint(O.hat, (p) => {
        if (p.face === 'front') {
          const m = mx(p.x);
          if (p.y === 0 && m === 0) return flat(scale(main, 0.8));
          if (p.y === 1 && m <= 1) return flat(m === 1 ? hsl(350, 35, 55) : scale(main, 0.8));
          return null;
        }
        if (p.face === 'top' && mx(p.x) === 0 && p.y >= 6) return flat(scale(main, 0.8));
        if ((p.face === 'right' || p.face === 'left') && p.fd <= 1 && p.y >= 5) return fur(O.hat, p); // cheek tufts
        return null;
      }, false);
      paint(B.body, (p) => {
        const [x, y] = at(B.body, p);
        if (p.face === 'front' && p.x >= 2 && p.x <= 5 && p.y <= 4) return fur(B.body, p, alt); // open shirt
        if (!isSide(p)) return cloth(accent);
        if (hash(x, y, sd + 3) < 0.14 || (p.y >= 10 && hash(x, 0, sd + 4) < 0.5)) return fur(B.body, p); // rips
        return plaid(B.body, p, accent);
      });
      for (const a of arms) {
        paint(a, (p) => {
          const [x] = at(a, p);
          if (p.y <= 2 + (hash(x, 1, sd) < 0.5 ? 1 : 0) && p.face !== 'bottom') return plaid(a, p, accent); // torn sleeve
          if (p.y === 11 && p.face === 'front' && p.x % 2 === 0) return flat(claw);
          return fur(a, p, p.y >= 10 ? scale(main, 0.8) : main);
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          const [x] = at(l, p);
          if (p.face !== 'bottom' && p.y <= 5 + (hash(x, 2, sd) < 0.5 ? 1 : 0)) return mot(l, p, pants, 0.08); // torn jeans
          if (p.y === 11 && p.face === 'front' && p.x % 2 === 0) return flat(claw);
          return fur(l, p);
        });
      }
      break;
    }

    case 'scarecrow': {
      const sack = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return cloth(mottle((x + y) % 2 ? scale(main, 0.94) : main, x, y, sd, 0.05));
      };
      const dark = hex('#2a2018');
      const straw = (b: Box, p: Px): Paint => {
        const [x, y] = at(b, p);
        return flat(scale(accent, x % 2 ? 0.85 : 1 + hash(x, y, sd) * 0.1));
      };
      paint(B.head, (p) => {
        if (p.face !== 'front') return sack(B.head, p);
        const { x, y } = p;
        const m = mx(x);
        const eye = c.pattern === 0 ? (y === 3 || y === 4) && (m === 1 || m === 2)
          : c.pattern === 1 ? (y === 3 && m === 2) || (y === 4 && (m === 1 || m === 2))
          : y === 4 && (m === 1 || m === 2);
        if (eye) return flat(dark);
        if (y === 6 && x >= 1 && x <= 6) return flat(dark); // stitched mouth
        if ((y === 5 || y === 7) && (x === 2 || x === 5)) return flat(dark);
        return sack(B.head, p);
      });
      hat(glow, 1, scale(glow, 0.8));
      paint(B.body, (p) => (isSide(p) && p.y === 9 ? cloth(scale(accent, 0.7)) : plaid(B.body, p, alt)));
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? straw(a, p) : plaid(a, p, alt)));
      const denim = hex('#3d5a8a');
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return straw(l, p);
          if (p.face === 'front' && l === B.rightLeg && p.y >= 3 && p.y <= 5 && p.x >= 1 && p.x <= 2) return cloth(scale(alt, 0.8)); // patch
          return mot(l, p, denim, 0.07);
        });
      }
      break;
    }

    // ----- Adventure -----
    case 'pirate': {
      const shirt = hex('#e8e4da');
      if (c.variant === 'captain') {
        paint(B.body, (p) => {
          if (!isSide(p)) return cloth(main);
          if (p.y === 8) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(accent) : cloth(glow); // sash
          if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y <= 7) return cloth(shirt);
          if (p.face === 'front' && (p.x === 2 || p.x === 5) && p.y % 2 === 0) return metal(accent); // buttons
          return cloth(main);
        });
        for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? cloth(accent) : cloth(main)));
        coatTails(main, 5);
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 6 ? cloth(p.y === 6 ? scale(BOOT, 1.8) : BOOT) : cloth(hex('#3a3028'))));
        hat(hex('#1d1a18'), 1, accent, (p) => (p.y === 1 && (p.x === 3 || p.x === 4) ? flat(WHITE) : null));
      } else {
        paint(B.body, (p) => (!isSide(p) ? cloth(shirt) : p.y === 8 ? cloth(glow) : cloth(p.y % 2 ? alt : shirt))); // striped shirt
        for (const a of arms) paint(a, (p) => (p.y >= 6 && p.face !== 'top' ? null : cloth(p.y % 2 ? alt : shirt)));
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? leather(LEATHER) : p.y === 8 ? cloth(scale(main, 1.2)) : cloth(main)));
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top' || p.y <= 1) return cloth(glow); // bandana
          if (p.face === 'back' && p.y <= 4 && (p.x === 5 || p.x === 6)) return cloth(scale(glow, 0.85)); // knot
          return null;
        }, false);
      }
      if (c.flag) {
        // eye patch and strap, painted after the hat so they sit on top
        paint(O.hat, (p) => {
          if (p.face === 'front') return (p.y === 4 && (p.x === 1 || p.x === 2)) || (p.y === 3 && p.x >= 1) ? flat(NEAR_BLACK) : null;
          return isSide(p) && p.y === 3 ? flat(NEAR_BLACK) : null;
        }, false);
      }
      break;
    }

    case 'cowboy': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 8) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(hex('#d4b04a')) : leather(LEATHER);
        if (p.face === 'front' && ((p.y <= 1 && p.x >= 2 && p.x <= 5) || (p.y === 2 && (p.x === 3 || p.x === 4)))) return cloth(accent); // bandana
        if (p.face === 'front' && (p.x <= 1 || p.x >= 6)) return c.flag2 && p.x === 6 && p.y === 3 ? metal(hex('#e0c050')) : cloth(main); // vest
        if (p.face === 'back' || p.face === 'right' || p.face === 'left') return cloth(main);
        return plaid(B.body, p, alt);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : plaid(a, p, alt)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 9) return cloth(p.y === 9 && isSide(p) ? scale(LEATHER, 1.2) : LEATHER);
          return mot(l, p, glow, 0.07);
        });
      }
      const hatCol = c.flag ? hex('#2a2420') : main;
      hat(hatCol, 1, scale(hatCol, 0.8), (p) => (p.y === 1 ? cloth(scale(hatCol, 0.6)) : p.y === 0 && (p.x === 3 || p.x === 4) ? cloth(scale(hatCol, 0.85)) : null));
      break;
    }

    case 'viking': {
      const furry = (b: Box, p: Px) => {
        const [x, y] = at(b, p);
        return flat(mottle(alt, x, y, sd, 0.14));
      };
      paint(B.body, (p) => {
        if (p.face === 'top' || (isSide(p) && p.y <= 1) || p.face === 'back') return furry(B.body, p); // fur cloak
        if (p.y === 8 && isSide(p)) return p.face === 'front' && (p.x === 3 || p.x === 4) ? metal(glow) : leather(LEATHER);
        if (p.face === 'front' && p.y === 2 && p.x >= 2 && p.x <= 5) return cloth(glow); // trim
        return mot(B.body, p, main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'top' || p.y <= 1) return furry(a, p);
          if (p.y >= 7 && p.y <= 9 && isSide(p)) return cloth(p.y === 8 ? scale(LEATHER, 1.3) : LEATHER); // bracers
          if (p.y >= 10) return null;
          return mot(a, p, main);
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y === 11) return leather(LEATHER);
          if (p.y >= 6) return cloth((p.x + p.y) % 2 ? hex('#c9b08a') : hex('#8a7050')); // leg wraps
          return mot(l, p, hex('#5a4a3a'));
        });
      }
      const horn = hex('#e8e0cc');
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (c.flag) {
          if (p.face === 'front' && p.y === 0 && (p.x === 0 || p.x === 7)) return flat(horn);
          if ((p.face === 'right' || p.face === 'left') && p.y <= 1 && (p.fd === 3 || p.fd === 4)) return flat(p.y === 0 ? horn : scale(horn, 0.85));
        }
        if (p.face === 'top') return metal(accent);
        if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y <= 4) return metal(scale(accent, 0.9)); // nose guard
        if (p.y <= 1) return metal(accent);
        if (p.y === 2) return metal(scale(accent, 0.8));
        return null;
      }, false);
      break;
    }

    case 'samurai': {
      // rows of plates held together by bands of colored lacing
      const lamellar = (p: Px, col = main): Paint =>
        p.y % 3 === 2 ? cloth(p.x % 2 ? alt : scale(alt, 0.85)) : metal(p.y % 3 === 0 ? scale(col, 1.1) : col);
      paint(B.body, (p) => {
        if (p.face === 'top' || p.face === 'bottom') return metal(main);
        if (p.face === 'front' && p.y <= 3) return p.y === 2 && (p.x === 3 || p.x === 4) ? metal(accent) : metal(main); // chest plate + crest
        if (p.y >= 9) return lamellar(p, scale(main, 0.9)); // skirt plates
        return lamellar(p);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (p.face === 'top' || p.y <= 3) return lamellar(p); // shoulder plates
          if (p.y >= 10) return null;
          if (p.y >= 8) return metal(scale(main, 0.6)); // bracers
          return cloth(glow);
        });
      }
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y === 11) return leather(LEATHER);
          if (p.y === 10) return cloth(hex('#e8e4da'));
          return cloth(p.x % 2 ? scale(glow, 0.85) : glow); // pleated hakama
        });
      }
      if (c.flag) {
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top') return metal(main);
          if (p.face === 'front') {
            if ((p.y === 0 && (p.x === 1 || p.x === 6)) || (p.y === 1 && (p.x === 2 || p.x === 5 || p.x === 3 || p.x === 4))) return metal(accent); // crest
            if (p.y <= 1) return metal(main);
            if (p.y === 2) return metal(scale(main, 0.7));
            return null;
          }
          return p.y <= 5 ? lamellar(p) : null; // neck guard
        }, false);
      } else {
        paint(O.hat, (p) => {
          if (p.face === 'top' && (p.x === 3 || p.x === 4) && p.y >= 3 && p.y <= 5) return { c: h.hair.color, m: 'hair' }; // topknot
          if (isSide(p) && p.y === 2) return cloth(p.face === 'front' && (p.x === 3 || p.x === 4) ? hex('#c8302f') : WHITE); // headband
          return null;
        }, false);
      }
      break;
    }

    // ----- Jobs -----
    case 'chef': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.face === 'front' && ((p.y === 0 && p.x >= 2 && p.x <= 5) || (p.y === 1 && (p.x === 3 || p.x === 4)))) return cloth(accent); // neckerchief
        if (p.face === 'front' && (p.x === 2 || p.x === 5) && p.y >= 3 && p.y <= 7 && p.y % 2 === 1) return flat(glow); // buttons
        if (c.flag && p.face === 'front' && p.y >= 8) return cloth(scale(main, 0.92)); // apron
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : cloth(p.y === 9 ? scale(main, 0.9) : main)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(hex('#1d1d22'));
          const [x, y] = at(l, p);
          return cloth(((x >> 1) + (y >> 1)) % 2 ? alt : hex('#e8e8e4')); // check trousers
        });
      }
      hat(main, 2, scale(main, 0.88), (p) => (p.y <= 2 ? cloth(p.x % 2 ? scale(main, 0.93) : main) : null));
      break;
    }

    case 'firefighter': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 5 || p.y === 9) return flat(alt); // reflective stripes
        if (p.face === 'front' && (p.x === 3 || p.x === 4)) return cloth(scale(main, 0.8)); // closure
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(hex('#2a2a2e')) : p.y === 6 && isSide(p) ? flat(alt) : cloth(main)));
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 9 ? cloth(hex('#1d1d22')) : p.y === 6 && isSide(p) ? flat(alt) : cloth(main)));
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return metal(p.x === 3 || p.x === 4 ? scale(accent, 0.85) : accent);
        if (p.face === 'front' && p.y === 1 && (p.x === 3 || p.x === 4)) return metal(glow); // badge
        if (p.y <= 1) return metal(accent);
        if (p.y === 2 || (p.face === 'back' && p.y === 3)) return metal(scale(accent, 0.8)); // brim
        return null;
      }, false);
      break;
    }

    case 'doctor': {
      if (c.variant === 'coat') {
        paint(B.body, (p) => {
          if (!isSide(p)) return cloth(main);
          if (p.face === 'front') {
            if (p.x === 3 || p.x === 4) return p.y <= 7 ? cloth(alt) : cloth(main); // shirt under the coat
            if ((p.x === 2 || p.x === 5) && p.y <= 3) return flat(accent); // stethoscope
            if (p.x === 2 && p.y === 4) return metal(glow);
            if (p.x === 6 && p.y === 3) return cloth(hex('#2f6db5')); // pen in the pocket
            if (p.x >= 5 && p.y === 4) return cloth(scale(main, 0.88));
          }
          return cloth(main);
        });
        for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : cloth(main)));
        coatTails(main, 3);
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(hex('#2a2a2e')) : cloth(hex('#3a3d44'))));
      } else {
        paint(B.body, (p) => {
          if (p.face === 'front' && ((p.y === 0 && p.x >= 2 && p.x <= 5) || (p.y === 1 && (p.x === 3 || p.x === 4)))) return skin; // v-neck
          if (p.face === 'front' && p.x === 6 && p.y === 3) return cloth(scale(alt, 0.75)); // pocket
          return cloth(alt);
        });
        for (const a of arms) paint(a, (p) => (p.y >= 4 && p.face !== 'top' ? null : cloth(alt)));
        for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 11 ? cloth(WHITE) : cloth(alt)));
        paint(O.hat, (p) => {
          if (p.face === 'bottom') return null;
          if (p.face === 'top' || p.y <= 1) return cloth(alt); // scrub cap
          if (c.flag && p.face === 'front' && p.y >= 5) return cloth(hex('#a8d0e8')); // face mask
          if (c.flag && (p.face === 'right' || p.face === 'left') && p.y === 5 && p.fd <= 3) return cloth(WHITE);
          return null;
        }, false);
      }
      break;
    }

    case 'builder': {
      paint(B.body, (p) => {
        if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y <= 9) return null; // shirt shows between the vest panels
        if (isSide(p) && p.y === 10) return p.face === 'front' && p.x === 6 ? metal(hex('#8a9099')) : leather(LEATHER); // tool belt
        if (isSide(p) && (p.y === 4 || p.y === 8)) return flat(alt); // reflective strips
        return isSide(p) ? cloth(main) : null;
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(hex('#c9a060')) : null)); // work gloves
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 11 && p.face === 'front' ? scale(LEATHER, 0.7) : LEATHER);
          return mot(l, p, glow, 0.07);
        });
      }
      paint(O.hat, (p) => {
        if (p.face === 'bottom') return null;
        if (p.face === 'top') return metal(p.x === 3 || p.x === 4 ? scale(accent, 1.08) : accent);
        if (p.y <= 1) return metal(p.face === 'front' && p.y === 0 && (p.x === 3 || p.x === 4) ? scale(accent, 1.08) : accent);
        if (p.y === 2 && p.face === 'front') return metal(scale(accent, 0.85)); // brim
        return null;
      }, false);
      break;
    }

    case 'scientist': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.face === 'front' && (p.x === 3 || p.x === 4)) {
          if (p.y === 0) return cloth(hex('#e8e8f0'));
          if (p.y <= 7) return cloth(p.y === 1 ? scale(glow, 0.8) : glow); // tie
        }
        if (p.face === 'front' && p.x === 6 && p.y === 3) return cloth(hex('#c8302f')); // pens
        if (p.face === 'front' && p.x === 7 && p.y === 3) return cloth(hex('#2f6db5'));
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(accent) : cloth(main))); // gloves
      coatTails(main, 3);
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 10 ? cloth(hex('#2a2a2e')) : cloth(hex('#3a3d44'))));
      const gy = c.flag ? 4 : 1; // goggles over the eyes or pushed up
      const frame = hex('#2a2a2e');
      paint(O.hat, (p) => {
        if (p.face === 'front') {
          const m = mx(p.x);
          if (p.y === gy && (m === 1 || m === 2)) return flat(mix(alt, WHITE, m === 1 ? 0.3 : 0));
          if (p.y === gy && (m === 0 || m === 3)) return flat(frame);
          if ((p.y === gy - 1 || p.y === gy + 1) && (m === 1 || m === 2)) return flat(frame);
          return null;
        }
        if (isSide(p) && p.y === gy) return flat(frame);
        return null;
      }, false);
      break;
    }

    // ----- Stars -----
    case 'rockstar': {
      paint(B.body, (p) => {
        if (p.face === 'top') return p.x % 2 ? metal(accent) : cloth(main); // studded shoulders
        if (p.face === 'front' && p.x >= 2 && p.x <= 5) {
          if (emblemAt(c.pattern, p.x, p.y, 3) && p.x >= 2 && p.x <= 5) return flat(glow); // band tee logo
          return cloth(alt);
        }
        if (p.face === 'front' && (p.x === 1 || p.x === 6) && p.y <= 2) return cloth(scale(main, 1.5)); // lapels
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : p.y === 9 && isSide(p) ? (p.x % 2 ? metal(accent) : cloth(NEAR_BLACK)) : cloth(main)));
      const jeans = c.flag2 ? hex('#1d1d22') : hex('#2a3248');
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return leather(BOOT);
          if (p.face === 'front' && p.y >= 4 && p.y <= 5 && p.x >= 1 && p.x <= 2) return p.y === 4 ? cloth(hex('#d9d9e0')) : skin; // knee rips
          return mot(l, p, jeans, 0.07);
        });
      }
      break;
    }

    case 'popstar': {
      const sparkle = (b: Box, p: Px, col: RGB): Paint => {
        const [x, y] = at(b, p);
        if (hash(x, y, sd + 3) < 0.12) return flat(accent);
        return cloth(scale(col, (x + y) % 3 === 0 ? 1.1 : 1));
      };
      paint(B.body, (p) => {
        if (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return skin;
        if (isSide(p) && p.y === 8) return metal(alt);
        return sparkle(B.body, p, main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (c.pattern === 0) return p.y >= 5 || p.face === 'bottom' ? cloth(alt) : skin; // long gloves
          if (c.pattern === 1) return p.y === 9 && isSide(p) ? metal(alt) : skin; // bracelets
          return p.y >= 10 && p.face !== 'top' ? null : sparkle(a, p, main);
        });
      }
      for (const l of legs) paint(l, (p) => (p.face === 'bottom' || p.y >= 6 ? metal(alt) : sparkle(l, p, main))); // tall boots
      paint(O.hat, (p) => {
        const right = p.face === 'right';
        if (p.face === 'top' && p.y === 3) return flat(glow); // headset band
        if ((p.face === 'right' || p.face === 'left') && p.fd >= 3 && p.fd <= 4 && p.y <= 5) return flat(glow);
        if (right && p.y === 6 && p.fd <= 2) return flat(glow); // mic boom
        if (p.face === 'front' && p.y === 6 && p.x === 0) return flat(scale(glow, 1.6));
        return null;
      }, false);
      break;
    }

    case 'athlete': {
      const num = c.pattern * 4 + (c.flag ? 2 : 0) + (c.flag2 ? 1 : 0) + 1 + (sd % 3) * 12;
      const tank = c.variant === 'basketball';
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.y === 0 && (p.face === 'front' || p.face === 'back') && p.x >= 2 && p.x <= 5) return tank ? skin : cloth(alt); // neckline / collar
        if ((p.face === 'front' && numberAt(num, p.x, p.y, 3)) || (p.face === 'back' && numberAt(num, p.x, p.y, 2))) return flat(alt);
        if ((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2)) return cloth(accent); // side panels
        return cloth(main);
      });
      for (const a of arms) {
        paint(a, (p) => {
          if (!tank && (p.y <= 3 || p.face === 'top')) return cloth(p.y === 3 ? alt : main); // sleeves
          if (c.flag && p.y === 8 && isSide(p)) return cloth(accent); // sweatband
          return skin;
        });
      }
      const shorts = tank ? main : alt;
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 10 && isSide(p) ? accent : glow); // shoes
          if (p.y <= (tank ? 5 : 4) || p.face === 'top') return cloth((p.face === 'right' || p.face === 'left') && (p.x === 1 || p.x === 2) ? accent : shorts);
          if (tank) return p.y >= 7 ? cloth(p.y === 8 ? accent : WHITE) : skin; // socks
          return cloth(p.y === 6 ? accent : main); // soccer socks
        });
      }
      break;
    }

    case 'gamer': {
      paint(B.body, (p) => {
        if (!isSide(p)) return cloth(main);
        if (p.face === 'back' && p.y <= 3) return cloth(scale(main, 0.8)); // hood down
        if (p.face === 'front' && (p.x === 2 || p.x === 5) && p.y >= 1 && p.y <= 3) return cloth(WHITE); // strings
        if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y >= 3 && p.y <= 4) return flat(accent); // logo
        if (p.face === 'front' && p.y >= 7 && p.y <= 9 && p.x >= 2 && p.x <= 5) return cloth(scale(main, 0.85)); // pocket
        return cloth(main);
      });
      for (const a of arms) paint(a, (p) => (p.y >= 10 && p.face !== 'top' ? null : cloth(p.y === 9 ? scale(main, 0.85) : main)));
      for (const l of legs) {
        paint(l, (p) => {
          if (p.face === 'bottom' || p.y >= 10) return cloth(p.y === 10 && isSide(p) ? accent : WHITE); // sneakers
          return cloth(p.y === 9 ? scale(glow, 0.8) : glow); // joggers
        });
      }
      paint(O.hat, (p) => {
        if (p.face === 'top' && p.y === 3) return flat(alt);
        if (p.face === 'right' || p.face === 'left') {
          if (p.fd >= 3 && p.fd <= 5 && p.y >= 3 && p.y <= 6) return flat(p.fd === 4 && (p.y === 4 || p.y === 5) ? accent : alt); // ear cups
          if (p.fd === 4 && p.y <= 2) return flat(alt);
          if (p.face === 'right' && p.y === 6 && p.fd <= 2) return flat(alt); // mic
        }
        if (p.face === 'front' && p.y === 6 && p.x === 0) return flat(accent);
        return null;
      }, false);
      break;
    }
  }
}

