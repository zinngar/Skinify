/**
 * Data-driven mob skins. Each mob is a short definition (colors per variant +
 * a set of features); one shared renderer turns any definition into a skin.
 * The five hand-made mobs (zombie, skeleton, creeper, enderman, spider) live in
 * randomSkin.ts; everything else is here.
 */
import {
  BASE_BOXES as B, OVERLAY_BOXES as O, WHITE,
  faceRect, hash, hsl, mix, mottle, pick, randInt, scale, weighted,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';

type HSL = [number, number, number];

type Texture = 'smooth' | 'mottle' | 'fur' | 'scales' | 'feathers' | 'stone' | 'slime' | 'cracks';
type Pattern = 'none' | 'spots' | 'patches' | 'stripes' | 'rings' | 'ribs' | 'points' | 'vines';
type Eyes = 'dot' | 'white' | 'glow' | 'slit' | 'big' | 'compound' | 'angry' | 'hollow' | 'closed' | 'single' | 'patch' | 'none';
type Snout = 'none' | 'pig' | 'muzzle' | 'beak' | 'nose' | 'face' | 'pumpkin';
type Mouth = 'none' | 'line' | 'teeth' | 'fangs' | 'tusks' | 'grin';
type HeadExtra = 'none' | 'horns' | 'ears' | 'pointyEars' | 'foxEars' | 'longEars' | 'antennae' | 'crown' | 'witchHat' | 'comb' | 'mane' | 'gills' | 'fins' | 'mushrooms' | 'shell' | 'spikes';
type Back = 'none' | 'wings' | 'shell' | 'saddle' | 'blanket' | 'moss';
type Limbs = 'same' | 'dark' | 'hooves' | 'paws' | 'socks' | 'bird' | 'fins' | 'hands' | 'sticks' | 'tentacles' | 'claws';
type Outfit = 'none' | 'robe' | 'tunic' | 'apron' | 'loincloth';

interface Features {
  tex: Texture;
  pattern?: Pattern;
  eyes: Eyes;
  eyeRow?: number;
  snout?: Snout;
  mouth?: Mouth;
  head?: HeadExtra;
  belly?: boolean;
  back?: Back;
  limbs?: Limbs;
  outfit?: Outfit;
  /** Brow line over the eyes (villagers, illagers). */
  brow?: boolean;
  /** Fraction of glowing pixels (warden souls, glow squid). */
  glowSpots?: number;
  /** Spiky overlay on the whole body (guardians, pufferfish). */
  spikes?: boolean;
  /** A row of spines down the head and back (dragon). */
  spine?: boolean;
  /** Chicken wattle / witch wart / goat beard. */
  chin?: 'wattle' | 'wart' | 'beard';
  /** A hand-drawn front face from FACES (replaces eyes, snout and mouth). */
  face?: keyof typeof FACES;
  /** Colored collar around the neck (wolves). */
  collar?: boolean;
}

/**
 * Front faces, top row first. Legend: . fur, d darker fur, l muzzle/belly color, e eye color,
 * k near-black, w white, p pink, W whisker (contrasts with the fur), B white blaze on some horses,
 * a alt color, g glow color, h hood (cloth color), n nose (shaded fur), S stubble, c accent.
 */
const FACES = {
  wolf: ['........', '........', '.dd..dd.', '.wk..kw.', '...ll...', '..llll..', '..lkkl..', '...dd...'],
  fox: ['........', '........', '........', '.kk..kk.', 'l......l', 'll....ll', 'lll..lll', 'lllkklll'],
  cat: ['........', '........', '........', '.ee..ee.', '.ek..ke.', 'W..pp..W', '...ll...', '........'],
  rabbit: ['........', '........', '........', '.e....e.', '........', '...pp...', '..lwwl..', '...ll...'],
  horse: ['........', '........', '...BB...', 'e..BB..e', '...BB...', '........', '.dddddd.', '.dkddkd.'],
  donkey: ['........', '........', '........', 'e......e', '........', '.llllll.', '.llllll.', '.lkllkl.'],
  camel: ['........', '........', '........', 'dd....dd', 'ek....ke', '........', '.llllll.', '.lkllkl.'],
  llama: ['........', '........', '........', '.k....k.', '........', '...ll...', '..llll..', '..lddl..'],
  goat: ['........', '........', '........', '........', 'ek....ke', '........', '...kk...', '...ww...'],
  cow: ['........', '........', '........', '.we..ew.', '........', '.llllll.', '.lkllkl.', '.llllll.'],
  armadillo: ['........', '........', '........', '.k....k.', '...pp...', '...pp...', '...pp...', '...kk...'],
  sniffer: ['........', '........', '........', '.e....e.', '..llll..', '.llllll.', '.lkllkl.', '..llll..'],
  dolphin: ['........', '........', '........', '.k....k.', '........', '..llll..', '..dddd..', '..llll..'],
  // water
  cod: ['........', '........', '........', 'ek....ke', '........', '...dd...', '..dkkd..', 'lllddlll'],
  salmon: ['........', '........', '........', '.wk..kw.', '........', '........', '.dkkkkd.', '..dddd..'],
  tropical: ['...aa...', '...aa...', '...aa...', 'wk.aa.kw', '...aa...', '...aa...', '..dkkd..', '...aa...'],
  puffer: ['........', '.ww..ww.', '.wk..kw.', '........', '........', '...cc...', '...kk...', '........'],
  axolotl: ['........', '........', '........', 'k......k', '........', '........', '.d....d.', '..dddd..'],
  turtle: ['........', '........', '........', '.wk..kw.', '........', '........', '.dddddd.', '........'],
  frog: ['.ww..ww.', '.wk..kw.', '........', '........', '........', 'dddddddd', '.llllll.', '........'],
  squid: ['........', '........', '........', 'wwk..kww', '........', '........', '...kk...', '..d..d..'],
  glowSquid: ['........', '........', '........', 'ggk..kgg', '........', '........', '...kk...', '..d..d..'],
  // bugs
  endermite: ['........', '........', '........', 'gg....gg', 'gg....gg', '........', '.k....k.', '..k..k..'],
  silverfish: ['........', '........', '........', '.k....k.', '........', '........', '.d....d.', '..d..d..'],
  // flying things
  vex: ['........', '........', '.dd..dd.', '.gg..gg.', '........', '...kk...', '...kk...', '........'],
  bat: ['........', '........', '........', '.e....e.', '........', '...pp...', '..w..w..', '........'],
  // people
  villager: ['........', '........', '.dddddd.', '.we..ew.', '...nn...', '..nnnn..', '..nnnn..', '...nn...'],
  trader: ['hhhhhhhh', 'h......h', 'h.dddd.h', 'hwe..ewh', 'h..nn..h', '..nnnn..', '..nnnn..', '...nn...'],
  zombieVillager: ['........', '........', '.dddddd.', '.dg..gd.', '...nn...', '..nnnn..', '..nnnn..', '.k.nn.k.'],
  pillager: ['........', '........', '.dddddd.', '.we..ew.', '...nn...', '.S.nn.S.', '.SSnnSS.', '..SSSS..'],
  vindicator: ['........', '........', 'dd....dd', '.dd..dd.', '.we..ew.', '...nn...', '...nn...', '..kkkk..'],
  evoker: ['hhhhhhhh', 'hh....hh', 'h.dddd.h', 'hwe..ewh', 'h..nn..h', 'h..nn..h', '...nn...', '..cccc..'],
  strider: ['........', '.ww..ww.', '.kk..kk.', '........', '........', '.kkkkkk.', '.kwkkwk.', '........'],
  snowman: ['........', '........', '........', '.kk..kk.', '.kk..kk.', '...cc...', '.k....k.', '..kkkk..'],
};

interface Variant {
  name: string;
  w?: number;
  base: HSL;
  alt?: HSL;
  belly?: HSL;
  eye?: HSL | HSL[];
  cloth?: HSL | HSL[];
  cloth2?: HSL | HSL[];
  accent?: HSL;
  glow?: HSL;
  /** Feature overrides for this variant. */
  f?: Partial<Features>;
}

export interface MobDef {
  id: string;
  label: string;
  group: MobGroup;
  f: Features;
  variants: Variant[];
}

export type MobGroup = 'hostile' | 'nether' | 'end' | 'aquatic' | 'animals' | 'villagers' | 'bosses';

// Shorthand for definitions
const v = (name: string, base: HSL, rest: Omit<Variant, 'name' | 'base'> = {}): Variant => ({ name, base, ...rest });
const BLACK_EYE: HSL = [0, 0, 8];
const DYES: [string, HSL][] = [
  ['white', [0, 0, 92]], ['orange', [28, 85, 55]], ['magenta', [300, 55, 58]], ['light blue', [200, 65, 65]],
  ['yellow', [50, 85, 58]], ['lime', [95, 60, 50]], ['pink', [340, 60, 75]], ['gray', [0, 0, 40]],
  ['light gray', [0, 0, 65]], ['cyan', [185, 60, 40]], ['purple', [275, 50, 42]], ['blue', [230, 55, 40]],
  ['brown', [25, 40, 32]], ['green', [100, 45, 30]], ['red', [0, 60, 40]], ['black', [0, 0, 12]],
];
const ROBES: HSL[] = [[25, 30, 32], [35, 40, 55], [15, 45, 40], [210, 15, 68], [140, 25, 28], [20, 30, 28], [80, 30, 32]];
const PROFESSION: HSL[] = [[45, 50, 60], [0, 0, 90], [0, 0, 18], [275, 40, 40], [200, 45, 45], [25, 45, 30], [10, 55, 40], [120, 30, 35]];

export const MOB_DEFS: MobDef[] = [
  // ----- Hostile -----
  { id: 'zombie_villager', label: 'Zombie villager', group: 'hostile',
    f: { tex: 'mottle', eyes: 'glow', face: 'zombieVillager', outfit: 'robe', limbs: 'hands' },
    variants: [v('farmer', [100, 32, 40], { cloth: ROBES, cloth2: PROFESSION, eye: [[130, 70, 35], [0, 70, 40]], glow: [0, 75, 45] })] },
  { id: 'witch', label: 'Witch', group: 'hostile',
    f: { tex: 'smooth', eyes: 'white', snout: 'nose', chin: 'wart', head: 'witchHat', outfit: 'robe', limbs: 'hands' },
    variants: [v('witch', [28, 35, 62], { cloth: [[275, 35, 22], [280, 30, 18], [160, 30, 20]], cloth2: [[110, 50, 35]], accent: [110, 55, 40], eye: [[275, 50, 40], [110, 60, 35]] })] },
  { id: 'slime', label: 'Slime', group: 'hostile',
    f: { tex: 'slime', eyes: 'big', mouth: 'line', limbs: 'same' },
    variants: [v('green', [105, 55, 55], { eye: [100, 60, 18] })] },
  { id: 'silverfish', label: 'Silverfish', group: 'hostile',
    f: { tex: 'scales', eyes: 'dot', face: 'silverfish', head: 'antennae', pattern: 'rings', limbs: 'same' },
    variants: [v('stone', [210, 6, 58], { alt: [210, 6, 42], accent: [210, 6, 35] })] },
  { id: 'phantom', label: 'Phantom', group: 'hostile',
    f: { tex: 'scales', eyes: 'glow', mouth: 'teeth', back: 'wings', limbs: 'claws' },
    variants: [v('night', [222, 40, 30], { alt: [222, 30, 42], glow: [120, 85, 60] })] },
  { id: 'pillager', label: 'Pillager', group: 'hostile',
    f: { tex: 'smooth', eyes: 'white', face: 'pillager', outfit: 'tunic', limbs: 'hands' },
    variants: [v('pillager', [200, 6, 58], { cloth: [[30, 25, 28], [25, 20, 22]], cloth2: [[0, 0, 35]], eye: [[0, 0, 15]] })] },
  { id: 'vindicator', label: 'Vindicator', group: 'hostile',
    f: { tex: 'smooth', eyes: 'angry', face: 'vindicator', outfit: 'tunic', limbs: 'hands' },
    variants: [v('vindicator', [200, 6, 58], { cloth: [[200, 10, 24]], cloth2: [[0, 0, 14]], eye: [[160, 50, 30]] })] },
  { id: 'evoker', label: 'Evoker', group: 'hostile',
    f: { tex: 'smooth', eyes: 'white', face: 'evoker', outfit: 'robe', limbs: 'hands' },
    variants: [v('evoker', [200, 6, 58], { cloth: [[0, 0, 14]], cloth2: [[45, 80, 50]], accent: [45, 80, 50], eye: [[0, 0, 15]] })] },
  { id: 'vex', label: 'Vex', group: 'hostile',
    f: { tex: 'smooth', eyes: 'glow', face: 'vex', back: 'wings', limbs: 'same' },
    variants: [v('vex', [210, 15, 75], { alt: [200, 40, 88], glow: [0, 80, 55] }), v('charging', [210, 15, 75], { alt: [200, 40, 88], glow: [0, 90, 50] })] },
  { id: 'ravager', label: 'Ravager', group: 'hostile',
    f: { tex: 'fur', eyes: 'glow', snout: 'muzzle', mouth: 'tusks', head: 'horns', limbs: 'hooves' },
    variants: [v('ravager', [30, 10, 30], { belly: [30, 10, 22], accent: [40, 15, 72], glow: [0, 0, 85] })] },
  { id: 'breeze', label: 'Breeze', group: 'hostile',
    f: { tex: 'smooth', pattern: 'stripes', eyes: 'glow', mouth: 'none', limbs: 'same' },
    variants: [v('breeze', [245, 45, 72], { alt: [260, 45, 58], glow: [190, 95, 70] })] },
  { id: 'creaking', label: 'Creaking', group: 'hostile',
    f: { tex: 'fur', eyes: 'glow', mouth: 'none', limbs: 'sticks' },
    variants: [v('dormant', [25, 25, 22], { alt: [25, 20, 32], glow: [0, 0, 35] }), v('awake', [25, 25, 22], { alt: [25, 20, 32], glow: [30, 95, 55], w: 3 })] },
  { id: 'warden', label: 'Warden', group: 'hostile',
    f: { tex: 'mottle', eyes: 'none', head: 'horns', glowSpots: 0.06, belly: true, limbs: 'claws' },
    variants: [v('warden', [195, 45, 16], { belly: [185, 50, 22], accent: [185, 35, 42], glow: [180, 85, 58] })] },

  // ----- Nether -----
  { id: 'blaze', label: 'Blaze', group: 'nether',
    f: { tex: 'mottle', pattern: 'stripes', eyes: 'dot', mouth: 'none', limbs: 'sticks' },
    variants: [v('blaze', [45, 95, 55], { alt: [30, 95, 45], belly: [20, 80, 35] })] },
  { id: 'ghast', label: 'Ghast', group: 'nether',
    f: { tex: 'smooth', eyes: 'closed', mouth: 'line', limbs: 'tentacles' },
    variants: [v('calm', [0, 0, 92], { alt: [0, 0, 80] }), v('crying', [0, 0, 92], { alt: [0, 0, 80], f: { eyes: 'glow' }, glow: [0, 75, 50] })] },
  { id: 'magma_cube', label: 'Magma cube', group: 'nether',
    f: { tex: 'cracks', eyes: 'glow', mouth: 'line', limbs: 'same' },
    variants: [v('magma', [8, 60, 16], { glow: [30, 100, 55] })] },
  { id: 'piglin', label: 'Piglin', group: 'nether',
    f: { tex: 'smooth', eyes: 'white', snout: 'pig', mouth: 'tusks', head: 'ears', outfit: 'loincloth', limbs: 'hands' },
    variants: [v('piglin', [350, 45, 72], { cloth: [[25, 40, 30], [20, 35, 25]], accent: [45, 85, 55], eye: [[0, 0, 15]] })] },
  { id: 'piglin_brute', label: 'Piglin brute', group: 'nether',
    f: { tex: 'smooth', eyes: 'angry', snout: 'pig', mouth: 'tusks', head: 'ears', outfit: 'tunic', limbs: 'hands' },
    variants: [v('brute', [350, 40, 66], { cloth: [[0, 0, 14]], cloth2: [[25, 35, 22]], accent: [45, 85, 55], eye: [[0, 0, 15]] })] },
  { id: 'zombified_piglin', label: 'Zombified piglin', group: 'nether',
    f: { tex: 'mottle', pattern: 'patches', eyes: 'hollow', snout: 'pig', mouth: 'teeth', head: 'ears', outfit: 'loincloth', limbs: 'hands' },
    variants: [v('rotten', [350, 35, 68], { alt: [100, 30, 45], cloth: [[25, 35, 28]], accent: [45, 70, 50] })] },
  { id: 'hoglin', label: 'Hoglin', group: 'nether',
    f: { tex: 'fur', eyes: 'dot', snout: 'pig', mouth: 'tusks', head: 'ears', limbs: 'hooves' },
    variants: [v('hoglin', [18, 40, 38], { belly: [350, 40, 70], accent: [40, 20, 85] })] },
  { id: 'zoglin', label: 'Zoglin', group: 'nether',
    f: { tex: 'fur', pattern: 'patches', eyes: 'glow', snout: 'pig', mouth: 'tusks', head: 'ears', limbs: 'hooves' },
    variants: [v('zoglin', [350, 40, 70], { alt: [100, 30, 45], belly: [350, 35, 60], accent: [40, 20, 85], glow: [0, 80, 50] })] },
  { id: 'strider', label: 'Strider', group: 'nether',
    f: { tex: 'fur', eyes: 'dot', face: 'strider', limbs: 'same' },
    variants: [v('warm', [0, 65, 45], { w: 3 }), v('cold', [270, 20, 55]), v('saddled', [0, 65, 45], { f: { back: 'saddle' } })] },

  // ----- End -----
  { id: 'endermite', label: 'Endermite', group: 'end',
    f: { tex: 'scales', pattern: 'rings', eyes: 'glow', face: 'endermite', head: 'antennae', limbs: 'same' },
    variants: [v('endermite', [270, 35, 20], { alt: [270, 30, 30], accent: [270, 25, 15], glow: [290, 80, 60] })] },
  { id: 'shulker', label: 'Shulker', group: 'end',
    f: { tex: 'smooth', eyes: 'dot', head: 'shell', back: 'shell', limbs: 'same' },
    variants: [
      v('purple', [60, 50, 75], { alt: [285, 35, 48], w: 4 }),
      ...DYES.map(([n, c]) => v(n, [60, 50, 75], { alt: c })),
    ] },

  // ----- Aquatic -----
  { id: 'guardian', label: 'Guardian', group: 'aquatic',
    f: { tex: 'scales', pattern: 'patches', eyes: 'single', spikes: true, limbs: 'fins' },
    variants: [v('guardian', [170, 30, 52], { alt: [25, 70, 55], accent: [35, 60, 80], eye: [[290, 40, 40], [30, 70, 45]] })] },
  { id: 'elder_guardian', label: 'Elder guardian', group: 'aquatic',
    f: { tex: 'scales', pattern: 'patches', eyes: 'single', spikes: true, limbs: 'fins' },
    variants: [v('elder', [40, 10, 80], { alt: [270, 25, 55], accent: [40, 15, 92], eye: [[270, 40, 35]] })] },
  { id: 'squid', label: 'Squid', group: 'aquatic',
    f: { tex: 'smooth', eyes: 'white', face: 'squid', limbs: 'tentacles' },
    variants: [v('squid', [215, 40, 26], { alt: [215, 35, 36], eye: [[0, 0, 10]] })] },
  { id: 'glow_squid', label: 'Glow squid', group: 'aquatic',
    f: { tex: 'smooth', eyes: 'glow', face: 'glowSquid', glowSpots: 0.1, limbs: 'tentacles' },
    variants: [v('glow', [185, 60, 28], { alt: [185, 55, 38], glow: [175, 90, 65] })] },
  { id: 'dolphin', label: 'Dolphin', group: 'aquatic',
    f: { tex: 'smooth', eyes: 'dot', face: 'dolphin', belly: true, limbs: 'fins' },
    variants: [v('dolphin', [210, 15, 55], { alt: [210, 18, 40], belly: [210, 10, 85] })] },
  { id: 'axolotl', label: 'Axolotl', group: 'aquatic',
    f: { tex: 'smooth', eyes: 'dot', face: 'axolotl', head: 'gills', belly: true, limbs: 'same' },
    variants: [
      v('lucy', [340, 60, 80], { accent: [345, 70, 55], belly: [340, 50, 88] }),
      v('wild', [30, 35, 40], { accent: [30, 40, 25], belly: [35, 30, 55] }),
      v('gold', [45, 80, 60], { accent: [35, 85, 45], belly: [50, 75, 75] }),
      v('cyan', [185, 45, 75], { accent: [330, 60, 70], belly: [185, 40, 85] }),
      v('blue', [230, 60, 55], { accent: [50, 85, 55], belly: [230, 50, 70], w: 0.3 }),
    ] },
  { id: 'cod', label: 'Cod', group: 'aquatic',
    f: { tex: 'scales', eyes: 'white', face: 'cod', head: 'fins', belly: true, limbs: 'fins' },
    variants: [v('cod', [35, 30, 55], { alt: [35, 25, 42], belly: [40, 20, 80], accent: [35, 20, 40], eye: [[0, 0, 10]] })] },
  { id: 'salmon', label: 'Salmon', group: 'aquatic',
    f: { tex: 'scales', eyes: 'white', face: 'salmon', head: 'fins', belly: true, limbs: 'fins' },
    variants: [v('salmon', [5, 55, 45], { alt: [140, 25, 30], belly: [25, 35, 75], accent: [140, 25, 30], eye: [[0, 0, 10]] })] },
  { id: 'tropical_fish', label: 'Tropical fish', group: 'aquatic',
    f: { tex: 'scales', pattern: 'stripes', eyes: 'white', face: 'tropical', head: 'fins', limbs: 'fins' },
    variants: DYES.filter(([n]) => n !== 'black' && n !== 'gray').map(([n, c]) => v(n, c, { alt: [0, 0, 92], accent: c, eye: [[0, 0, 10]] })) },
  { id: 'pufferfish', label: 'Pufferfish', group: 'aquatic',
    f: { tex: 'smooth', eyes: 'white', face: 'puffer', spikes: true, belly: true, limbs: 'fins' },
    variants: [v('puffed', [50, 80, 55], { alt: [45, 70, 40], belly: [50, 60, 80], accent: [40, 20, 85], eye: [[200, 40, 30]] })] },
  { id: 'turtle', label: 'Turtle', group: 'aquatic',
    f: { tex: 'scales', eyes: 'dot', face: 'turtle', back: 'shell', belly: true, limbs: 'fins' },
    variants: [v('turtle', [110, 35, 50], { alt: [120, 40, 26], belly: [50, 40, 70] })] },
  { id: 'frog', label: 'Frog', group: 'aquatic',
    f: { tex: 'smooth', eyes: 'big', face: 'frog', belly: true, limbs: 'same' },
    variants: [
      v('temperate', [25, 60, 50], { belly: [35, 55, 75], eye: [0, 0, 10] }),
      v('cold', [140, 40, 45], { belly: [120, 30, 70], eye: [0, 0, 10] }),
      v('warm', [40, 25, 82], { belly: [40, 30, 90], eye: [0, 0, 10] }),
    ] },

  // ----- Animals -----
  { id: 'pig', label: 'Pig', group: 'animals',
    f: { tex: 'smooth', eyes: 'white', eyeRow: 3, snout: 'pig', limbs: 'hooves' },
    variants: [v('temperate', [350, 55, 75], { w: 3, eye: [[0, 0, 10]] }), v('cold', [30, 35, 48], { eye: [[0, 0, 10]] }), v('warm', [20, 55, 48], { eye: [[0, 0, 10]] })] },
  { id: 'cow', label: 'Cow', group: 'animals',
    f: { tex: 'fur', pattern: 'spots', eyes: 'white', eyeRow: 3, face: 'cow', head: 'horns', limbs: 'hooves' },
    variants: [
      v('temperate', [25, 35, 28], { alt: [0, 0, 90], belly: [0, 0, 85], accent: [40, 15, 80], w: 3 }),
      v('cold', [25, 30, 45], { alt: [30, 25, 70], belly: [30, 20, 80], accent: [40, 15, 80] }),
      v('warm', [15, 55, 40], { alt: [20, 40, 70], belly: [20, 30, 80], accent: [40, 15, 80] }),
    ] },
  { id: 'mooshroom', label: 'Mooshroom', group: 'animals',
    f: { tex: 'fur', pattern: 'spots', eyes: 'white', eyeRow: 3, face: 'cow', head: 'mushrooms', limbs: 'hooves' },
    variants: [v('red', [0, 70, 42], { alt: [0, 0, 90], belly: [0, 0, 85], accent: [0, 80, 45], w: 3 }), v('brown', [25, 40, 38], { alt: [30, 20, 75], belly: [30, 20, 82], accent: [25, 45, 40] })] },
  { id: 'sheep', label: 'Sheep', group: 'animals',
    f: { tex: 'fur', eyes: 'white', eyeRow: 4, snout: 'face', limbs: 'socks' },
    variants: DYES.map(([n, c]) => v(n, c, { belly: [30, 15, 72], w: n === 'white' ? 8 : n === 'black' || n === 'gray' || n === 'light gray' || n === 'brown' ? 2 : n === 'pink' ? 0.5 : 0.7, eye: [[0, 0, 10]] })) },
  { id: 'chicken', label: 'Chicken', group: 'animals',
    f: { tex: 'feathers', eyes: 'dot', snout: 'beak', chin: 'wattle', head: 'comb', limbs: 'bird' },
    variants: [v('temperate', [0, 0, 94], { accent: [40, 90, 55], w: 3 }), v('cold', [30, 25, 75], { accent: [40, 90, 55] }), v('warm', [25, 55, 50], { accent: [40, 90, 55] })] },
  { id: 'horse', label: 'Horse', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'horse', head: 'mane', limbs: 'hooves' },
    variants: [
      v('white', [40, 15, 88], { alt: [40, 10, 75] }), v('creamy', [38, 45, 70], { alt: [35, 40, 55] }),
      v('chestnut', [20, 55, 38], { alt: [20, 45, 25] }), v('brown', [25, 40, 28], { alt: [25, 35, 18] }),
      v('black', [0, 0, 14], { alt: [0, 0, 8] }), v('gray', [0, 0, 50], { alt: [0, 0, 35] }),
      v('dark brown', [20, 35, 18], { alt: [20, 30, 12] }),
      v('paint', [25, 40, 35], { alt: [0, 0, 92], f: { pattern: 'patches' } }),
    ] },
  { id: 'donkey', label: 'Donkey', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'donkey', head: 'longEars', limbs: 'hooves' },
    variants: [v('donkey', [30, 10, 50], { belly: [30, 10, 75], accent: [30, 10, 50] })] },
  { id: 'mule', label: 'Mule', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'donkey', head: 'longEars', limbs: 'hooves' },
    variants: [v('mule', [25, 40, 24], { belly: [30, 30, 45], accent: [25, 40, 24] })] },
  { id: 'skeleton_horse', label: 'Skeleton horse', group: 'animals',
    f: { tex: 'smooth', pattern: 'ribs', eyes: 'hollow', face: 'horse', head: 'mane', limbs: 'hooves' },
    variants: [v('bone', [45, 12, 82], { alt: [45, 10, 45], belly: [45, 10, 70], eye: [45, 10, 30] })] },
  { id: 'llama', label: 'Llama', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'llama', head: 'longEars', limbs: 'same' },
    variants: [v('creamy', [40, 40, 85], { belly: [40, 30, 75], accent: [40, 40, 85] }), v('white', [0, 0, 92], { belly: [0, 0, 82], accent: [0, 0, 92] }),
      v('brown', [28, 40, 40], { belly: [28, 30, 55], accent: [28, 40, 40] }), v('gray', [0, 0, 58], { belly: [0, 0, 70], accent: [0, 0, 58] })] },
  { id: 'trader_llama', label: 'Trader llama', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'llama', head: 'longEars', back: 'blanket', limbs: 'same' },
    variants: [v('trader', [40, 40, 85], { belly: [40, 30, 75], accent: [40, 40, 85], cloth: [[220, 60, 45]], cloth2: [[45, 85, 55]] })] },
  { id: 'camel', label: 'Camel', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'camel', limbs: 'hooves' },
    variants: [v('wild', [38, 45, 62], { belly: [38, 40, 72], alt: [30, 35, 45] }), v('saddled', [38, 45, 62], { belly: [38, 40, 72], alt: [30, 35, 45], f: { back: 'saddle' } })] },
  { id: 'rabbit', label: 'Rabbit', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'rabbit', head: 'longEars', limbs: 'paws' },
    variants: [
      v('brown', [28, 30, 45], { belly: [30, 25, 70], accent: [28, 30, 45] }), v('white', [0, 0, 94], { belly: [0, 0, 98], accent: [350, 50, 80], eye: [0, 70, 45] }),
      v('black', [0, 0, 15], { belly: [0, 0, 25], accent: [0, 0, 15] }), v('gold', [42, 60, 65], { belly: [45, 50, 80], accent: [42, 60, 65] }),
      v('salt & pepper', [30, 10, 45], { alt: [30, 10, 25], belly: [30, 10, 65], accent: [30, 10, 45], f: { pattern: 'spots' } }),
      v('black & white', [0, 0, 94], { alt: [0, 0, 15], belly: [0, 0, 98], accent: [0, 0, 15], f: { pattern: 'patches' } }),
    ] },
  { id: 'cat', label: 'Cat', group: 'animals',
    f: { tex: 'fur', eyes: 'slit', face: 'cat', head: 'pointyEars', limbs: 'paws' },
    variants: [
      v('tabby', [30, 30, 45], { alt: [30, 30, 25], belly: [35, 25, 70], f: { pattern: 'stripes' } }),
      v('tuxedo', [0, 0, 12], { belly: [0, 0, 92] }), v('red', [25, 75, 55], { alt: [20, 70, 40], belly: [35, 60, 80], f: { pattern: 'stripes' } }),
      v('siamese', [40, 35, 82], { alt: [25, 35, 25], belly: [40, 30, 88], f: { pattern: 'points' } }),
      v('british shorthair', [210, 8, 55], { belly: [210, 8, 65] }), v('calico', [0, 0, 92], { alt: [25, 70, 50], belly: [0, 0, 95], f: { pattern: 'patches' } }),
      v('persian', [40, 45, 80], { belly: [40, 40, 88] }), v('ragdoll', [0, 0, 92], { alt: [30, 25, 40], belly: [0, 0, 96], f: { pattern: 'points' } }),
      v('white', [0, 0, 94], { belly: [0, 0, 98] }), v('jellie', [0, 0, 30], { alt: [0, 0, 92], belly: [0, 0, 92], f: { pattern: 'patches' } }),
      v('black', [260, 10, 10], { belly: [260, 10, 16] }),
    ].map((x) => ({ ...x, eye: [[90, 70, 50], [50, 85, 55], [200, 70, 60]] as HSL[] })) },
  { id: 'ocelot', label: 'Ocelot', group: 'animals',
    f: { tex: 'fur', pattern: 'spots', eyes: 'slit', face: 'cat', head: 'pointyEars', limbs: 'paws' },
    variants: [v('ocelot', [45, 60, 60], { alt: [30, 45, 28], belly: [45, 50, 80], eye: [[100, 70, 45]] })] },
  { id: 'wolf', label: 'Wolf', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'wolf', head: 'pointyEars', collar: true, limbs: 'paws' },
    variants: [
      v('pale', [40, 10, 85], { belly: [40, 10, 92] }), v('woods', [30, 30, 35], { belly: [35, 25, 60] }),
      v('ashen', [0, 0, 55], { belly: [0, 0, 75] }), v('black', [0, 0, 14], { belly: [0, 0, 30] }),
      v('chestnut', [20, 45, 38], { belly: [30, 35, 65] }), v('rusty', [18, 60, 45], { belly: [25, 45, 70] }),
      v('snowy', [0, 0, 95], { belly: [0, 0, 98] }), v('spotted', [35, 40, 70], { alt: [25, 40, 35], belly: [35, 30, 85], f: { pattern: 'spots' } }),
      v('striped', [35, 35, 55], { alt: [30, 30, 30], belly: [35, 30, 75], f: { pattern: 'stripes' } }),
    ].map((x) => ({ ...x, cloth: [[0, 70, 45], [220, 60, 45], [130, 50, 35], [45, 85, 55], [300, 50, 50]] as HSL[] })) },
  { id: 'fox', label: 'Fox', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'fox', head: 'foxEars', limbs: 'socks' },
    variants: [v('red', [25, 80, 50], { belly: [0, 0, 95], alt: [0, 0, 14] }), v('snow', [0, 0, 94], { belly: [0, 0, 98], alt: [30, 15, 40] })] },
  { id: 'panda', label: 'Panda', group: 'animals',
    f: { tex: 'fur', eyes: 'patch', snout: 'muzzle', head: 'ears', limbs: 'dark' },
    variants: [v('normal', [0, 0, 94], { alt: [0, 0, 12], belly: [0, 0, 98], w: 6 }), v('brown', [0, 0, 94], { alt: [25, 40, 30], belly: [0, 0, 98] }),
      v('playful', [0, 0, 94], { alt: [0, 0, 12], belly: [0, 0, 98], f: { mouth: 'grin' } })] },
  { id: 'polar_bear', label: 'Polar bear', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', snout: 'muzzle', head: 'ears', limbs: 'paws' },
    variants: [v('polar', [45, 20, 92], { belly: [45, 20, 96], accent: [45, 20, 92] })] },
  { id: 'goat', label: 'Goat', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'goat', head: 'horns', limbs: 'hooves' },
    variants: [v('goat', [40, 10, 90], { belly: [40, 10, 95], accent: [35, 15, 65], eye: [45, 75, 50] })] },
  { id: 'bee', label: 'Bee', group: 'animals',
    f: { tex: 'fur', pattern: 'stripes', eyes: 'compound', head: 'antennae', back: 'wings', limbs: 'same' },
    variants: [v('bee', [45, 90, 55], { alt: [25, 45, 18], accent: [25, 40, 15] }), v('pollinated', [45, 90, 55], { alt: [25, 45, 18], accent: [25, 40, 15], f: { glowSpots: 0.05 }, glow: [50, 90, 75] })] },
  { id: 'parrot', label: 'Parrot', group: 'animals',
    f: { tex: 'feathers', eyes: 'white', snout: 'beak', back: 'wings', limbs: 'bird' },
    variants: [
      v('red', [0, 80, 50], { alt: [220, 70, 45], accent: [45, 90, 55] }), v('blue', [220, 80, 50], { alt: [45, 90, 55], accent: [0, 0, 30] }),
      v('green', [110, 70, 40], { alt: [0, 80, 50], accent: [45, 90, 55] }), v('cyan', [185, 70, 55], { alt: [50, 90, 60], accent: [0, 0, 30] }),
      v('gray', [0, 0, 65], { alt: [0, 0, 45], accent: [0, 0, 30] }),
    ].map((x) => ({ ...x, eye: [[0, 0, 10]] as HSL[] })) },
  { id: 'bat', label: 'Bat', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'bat', head: 'ears', back: 'wings', limbs: 'claws' },
    variants: [v('bat', [25, 30, 25], { alt: [25, 25, 16], accent: [25, 30, 25] })] },
  { id: 'armadillo', label: 'Armadillo', group: 'animals',
    f: { tex: 'scales', eyes: 'dot', face: 'armadillo', head: 'ears', back: 'shell', limbs: 'claws' },
    variants: [v('armadillo', [12, 35, 55], { alt: [10, 40, 42], belly: [15, 45, 72], accent: [12, 35, 55] })] },
  { id: 'sniffer', label: 'Sniffer', group: 'animals',
    f: { tex: 'fur', eyes: 'dot', face: 'sniffer', back: 'moss', limbs: 'claws' },
    variants: [v('sniffer', [8, 55, 38], { alt: [100, 40, 33], belly: [75, 45, 45] })] },

  // ----- Villagers & golems -----
  { id: 'villager', label: 'Villager', group: 'villagers',
    f: { tex: 'smooth', eyes: 'white', face: 'villager', outfit: 'apron', limbs: 'hands' },
    variants: [v('villager', [25, 40, 62], { cloth: ROBES, cloth2: PROFESSION, eye: [[120, 50, 30], [100, 40, 25]] })] },
  { id: 'wandering_trader', label: 'Wandering trader', group: 'villagers',
    f: { tex: 'smooth', eyes: 'white', face: 'trader', outfit: 'robe', limbs: 'hands' },
    variants: [v('trader', [25, 40, 62], { cloth: [[220, 55, 38]], cloth2: [[45, 85, 55]], accent: [45, 85, 55], eye: [[120, 50, 30]] })] },
  { id: 'iron_golem', label: 'Iron golem', group: 'villagers',
    f: { tex: 'stone', pattern: 'vines', eyes: 'glow', snout: 'nose', brow: true, limbs: 'same' },
    variants: [v('iron', [40, 8, 78], { alt: [110, 45, 35], glow: [0, 80, 45] }), v('cracked', [40, 8, 70], { alt: [40, 8, 42], glow: [0, 80, 45] })] },
  { id: 'snow_golem', label: 'Snow golem', group: 'villagers',
    f: { tex: 'smooth', eyes: 'dot', snout: 'pumpkin', limbs: 'sticks' },
    variants: [v('pumpkin', [200, 10, 95], { accent: [30, 90, 50], glow: [45, 100, 60] }), v('sheared', [200, 10, 95], { accent: [30, 90, 50], f: { snout: 'none', face: 'snowman' }, eye: [0, 0, 10] })] },
  { id: 'allay', label: 'Allay', group: 'villagers',
    f: { tex: 'smooth', eyes: 'dot', back: 'wings', glowSpots: 0.03, limbs: 'same' },
    variants: [v('allay', [195, 80, 72], { alt: [195, 60, 90], glow: [190, 90, 85], eye: [210, 50, 25] })] },

  // ----- Bosses -----
  { id: 'ender_dragon', label: 'Ender dragon', group: 'bosses',
    f: { tex: 'scales', eyes: 'glow', mouth: 'teeth', head: 'horns', back: 'wings', spine: true, limbs: 'claws' },
    variants: [v('dragon', [0, 0, 11], { alt: [0, 0, 20], accent: [0, 0, 55], glow: [290, 85, 62] })] },
  { id: 'wither', label: 'Wither', group: 'bosses',
    f: { tex: 'smooth', pattern: 'ribs', eyes: 'glow', mouth: 'teeth', head: 'crown', limbs: 'same' },
    variants: [v('wither', [0, 0, 15], { alt: [0, 0, 8], accent: [0, 0, 22], glow: [195, 40, 88] }), v('armored', [0, 0, 15], { alt: [0, 0, 8], accent: [200, 30, 55], glow: [195, 60, 80], f: { spikes: true } })] },
];

export const MOB_DEF_MAP: Record<string, MobDef> = Object.fromEntries(MOB_DEFS.map((d) => [d.id, d]));

// ---------------------------------------------------------------------------
// Spec + generation
// ---------------------------------------------------------------------------

export interface BeastSpec {
  id: string;
  variant: string;
  base: RGB;
  alt: RGB;
  belly: RGB;
  eye: RGB;
  cloth: RGB;
  cloth2: RGB;
  accent: RGB;
  glow: RGB;
  /** Small random layout choices (eye spacing, mouth on/off, spot seed). */
  shape: number;
}

const hslJ = (rng: Rng, c: HSL, wildHue: number | null, d = 1): RGB =>
  hsl((wildHue ?? c[0]) + randInt(rng, -6, 6) * d, Math.max(0, c[1] + randInt(rng, -6, 6) * d), Math.max(4, Math.min(97, c[2] + randInt(rng, -4, 4) * d)));
const one = (rng: Rng, c: HSL | HSL[] | undefined): HSL | undefined => (c === undefined ? undefined : typeof c[0] === 'number' ? (c as HSL) : pick(rng, c as HSL[]));

const variantOf = (def: MobDef, name: string) => def.variants.find((x) => x.name === name) ?? def.variants[0];

/** Fill in colors from the variant (with a little jitter so no two are identical). */
export function genBeastColors(rng: Rng, wild: boolean, b: BeastSpec) {
  const def = MOB_DEF_MAP[b.id];
  const vr = variantOf(def, b.variant);
  const wh = wild ? randInt(rng, 0, 359) : null;
  b.base = hslJ(rng, vr.base, wh);
  b.alt = vr.alt ? hslJ(rng, vr.alt, null) : scale(b.base, 0.7);
  b.belly = vr.belly ? hslJ(rng, vr.belly, null, 0.5) : mix(b.base, WHITE, 0.35);
  b.accent = vr.accent ? hslJ(rng, vr.accent, null, 0.5) : scale(b.base, 0.6);
  b.glow = vr.glow ? hsl(...vr.glow) : hsl(0, 0, 90);
  b.cloth = hslJ(rng, one(rng, vr.cloth) ?? [25, 30, 30], null, 0.6);
  b.cloth2 = hslJ(rng, one(rng, vr.cloth2) ?? [0, 0, 20], null, 0.6);
}

export function genBeastEyes(rng: Rng, b: BeastSpec) {
  const vr = variantOf(MOB_DEF_MAP[b.id], b.variant);
  b.eye = hsl(...(one(rng, vr.eye) ?? BLACK_EYE));
  b.shape = randInt(rng, 0, 999);
}

export function genBeastVariant(rng: Rng, b: BeastSpec) {
  const def = MOB_DEF_MAP[b.id];
  const table = Object.fromEntries(def.variants.map((x) => [x.name, x.w ?? 1]));
  b.variant = weighted(rng, table);
}

export function genBeast(rng: Rng, wild: boolean, id: string): BeastSpec {
  const black: RGB = [0, 0, 0];
  const b: BeastSpec = { id, variant: '', base: black, alt: black, belly: black, eye: black, cloth: black, cloth2: black, accent: black, glow: black, shape: 0 };
  genBeastVariant(rng, b);
  genBeastColors(rng, wild, b);
  genBeastEyes(rng, b);
  return b;
}

/** Which re-rolls visibly change a beast. */
export function beastRerolls(b: BeastSpec): ('face' | 'outfit' | 'colors')[] {
  const def = MOB_DEF_MAP[b.id];
  const out: ('face' | 'outfit' | 'colors')[] = [];
  const vr = variantOf(def, b.variant);
  const f = { ...def.f, ...vr.f };
  // face re-roll changes eye color (if there are several) or eye spacing/mouth
  const manyEyes = Array.isArray(vr.eye) && Array.isArray(vr.eye[0]) && vr.eye.length > 1;
  const layoutVaries = f.face ? FACES[f.face].some((r) => r.includes('B')) : ['dot', 'white', 'glow', 'slit'].includes(f.eyes);
  if (manyEyes || layoutVaries) out.push('face');
  if (def.variants.length > 1) out.push('outfit');
  out.push('colors');
  return out;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const atG = (b: Box, p: Px): [number, number] => {
  const [fx, fy] = faceRect(b, p.face);
  return [fx + p.x, fy + p.y];
};
const flat = (c: RGB): Paint => ({ c, m: 'flat' });
const isSide = (p: Px) => p.face !== 'top' && p.face !== 'bottom';
const mx = (x: number) => (x <= 3 ? x : 7 - x);

export function renderBeast(paint: BoxPainter, b: BeastSpec, seed: number) {
  const def = MOB_DEF_MAP[b.id];
  const f: Features = { ...def.f, ...variantOf(def, b.variant).f };
  const sd = (seed ^ b.shape * 7919) & 0xffff;
  const { base, alt, belly, eye, cloth, cloth2, accent, glow } = b;
  const limbs = [B.rightArm, B.leftArm, B.rightLeg, B.leftLeg];
  const arms = [B.rightArm, B.leftArm];
  const legs = [B.rightLeg, B.leftLeg];
  const shapeA = b.shape % 2 === 0; // small per-roll layout choices
  const ey = f.eyeRow ?? 4;

  /** Base material at a pixel: texture, then the secondary pattern. */
  const skin = (bx: Box, p: Px): Paint => {
    const [gx, gy] = atG(bx, p);
    const pat = f.pattern ?? 'none';
    let c = base;
    if (pat === 'spots' && hash(gx >> 1, gy >> 1, sd + 1) < 0.28) c = alt;
    else if (pat === 'patches' && hash((gx / 3) | 0, (gy / 3) | 0, sd + 2) < 0.38) c = alt;
    else if (pat === 'stripes' && isSide(p) && ((p.y >> 1) + (shapeA ? 0 : 1)) % 2 === 0 && bx !== B.head) c = alt;
    else if (pat === 'rings' && isSide(p) && p.y % 3 === 0) c = alt;
    else if (pat === 'ribs' && bx === B.body && isSide(p) && p.y >= 1 && p.y <= 8 && p.y % 2 === 1) c = alt;
    else if (pat === 'vines' && isSide(p) && bx !== B.head && hash(gx, 0, sd + 3) < 0.22 && hash(gx, gy >> 1, sd + 4) < 0.75) c = alt;
    else if (pat === 'points' && (bx === B.head || (bx !== B.body && isSide(p) && p.y >= 7))) c = bx === B.head && p.face === 'front' && p.y < 3 ? base : alt;
    switch (f.tex) {
      case 'smooth': return flat(mottle(c, gx, gy, sd, 0.035));
      case 'mottle': return flat(mottle(c, gx, gy, sd, 0.11));
      case 'fur': return flat(scale(mottle(c, gx, gy, sd, 0.06), 1 + (hash(gx, 0, sd) - 0.5) * 0.12));
      case 'scales': return flat(mottle(scale(c, (gx + (gy >> 1)) % 2 ? 0.9 : 1.03), gx, gy, sd, 0.03));
      case 'feathers': return flat(mottle(scale(c, gy % 2 ? 0.93 : 1.04), gx, gy, sd, 0.04));
      case 'stone': return flat(hash(gx, gy, sd + 5) < 0.07 ? scale(c, 0.7) : mottle(c, gx, gy, sd, 0.1));
      case 'slime': return flat(mottle(scale(c, p.face === 'front' || p.face === 'back' ? 1 : 0.95), gx, gy, sd, 0.05));
      case 'cracks': return flat(hash(gx, gy, sd + 6) < 0.14 ? glow : mottle(c, gx, gy, sd, 0.12));
    }
  };

  const glowAt = (bx: Box, p: Px) => {
    if (!f.glowSpots) return false;
    const [gx, gy] = atG(bx, p);
    return hash(gx, gy, sd + 9) < f.glowSpots;
  };

  // ----- head -----
  paint(B.head, (p) => {
    if (f.snout === 'pumpkin') {
      // carved pumpkin head
      if (p.face === 'front') {
        const m = mx(p.x);
        if ((p.y === 3 || p.y === 4) && (m === 1 || m === 2) && !(p.y === 3 && m === 1)) return flat(glow);
        if (p.y === 6 && p.x >= 1 && p.x <= 6 && (p.x + (shapeA ? 0 : 1)) % 2 === 0) return flat(glow);
        if (p.y === 5 && p.x >= 2 && p.x <= 5 && p.x % 2 === 1) return flat(glow);
      }
      const [gx, gy] = atG(B.head, p);
      if (p.face === 'top' && (p.x === 3 || p.x === 4) && (p.y === 3 || p.y === 4)) return flat(hsl(100, 40, 30)); // stem
      return flat(scale(mottle(accent, gx, gy, sd, 0.05), isSide(p) && p.x % 2 ? 0.88 : 1));
    }
    if (p.face !== 'front') {
      if (f.head === 'mane' && (p.face === 'back' || p.face === 'top') && (p.x === 3 || p.x === 4)) return flat(alt);
      if (glowAt(B.head, p)) return flat(glow);
      return skin(B.head, p);
    }
    const { x, y } = p;
    const m = mx(x);

    if (f.face) {
      const bright = base[0] + base[1] + base[2] > 420;
      switch (FACES[f.face][y][x]) {
        case 'd': return flat(scale(base, bright ? 0.82 : 0.7));
        case 'l': return flat(mottle(belly, x, y, sd, 0.04));
        case 'e': return flat(eye);
        case 'k': return flat(hsl(0, 0, 8));
        case 'w': return flat(WHITE);
        case 'p': return flat(hsl(350, 55, 72));
        case 'W': return flat(bright ? hsl(0, 0, 30) : hsl(0, 0, 88));
        case 'B': if (b.id === 'horse' && shapeA) return flat(mix(WHITE, base, 0.1)); break;
        case 'a': return flat(alt);
        case 'g': return flat(glow);
        case 'h': return flat(mottle(cloth, x, y, sd, 0.05));
        case 'n': return flat(scale(base, y >= 6 ? 0.8 : 0.88));
        case 'S': return flat(mottle(scale(base, 0.62), x, y, sd, 0.08));
        case 'c': return flat(accent);
      }
      if (glowAt(B.head, p)) return flat(glow);
      return skin(B.head, p);
    }

    // eyes
    switch (f.eyes) {
      case 'dot': if (y === ey && m === (shapeA ? 2 : 1)) return flat(eye); break;
      case 'white':
        if (y === ey && m === 1) return flat(WHITE);
        if (y === ey && m === 2) return flat(eye);
        break;
      case 'angry':
        if (y === ey && m === 1) return flat(WHITE);
        if (y === ey && m === 2) return flat(eye);
        if (y === ey - 1 && (m === 2 || m === 3)) return flat(scale(base, 0.45));
        break;
      case 'glow':
        if (y === ey && m === 2) return flat(glow);
        if (y === ey && m === 1) return flat(mix(glow, base, 0.45));
        break;
      case 'slit':
        if ((y === ey - 1 || y === ey) && m === 1) return flat(eye);
        if (y === ey - 1 && m === 2) return flat(eye);
        if (y === ey && m === 2) return flat(hsl(0, 0, 6));
        break;
      case 'big':
        if ((y === ey || y === ey + 1) && (m === 1 || m === 2)) return flat(y === ey && m === 1 ? mix(WHITE, eye, 0.2) : eye);
        break;
      case 'compound':
        if (y >= 2 && y <= 4 && (m === 0 || m === 1)) return flat(y === 2 && m === 1 ? scale(eye, 2.5) : eye);
        break;
      case 'hollow':
        if ((y === ey - 1 || y === ey) && (m === 1 || m === 2)) return flat(scale(base, 0.3));
        break;
      case 'closed':
        if (y === ey && (m === 1 || m === 2)) return flat(scale(base, 0.55));
        if (b.variant === 'crying' && y === ey + 1 && m === 2) return flat(glow);
        break;
      case 'single':
        if (y >= 3 && y <= 5 && x >= 2 && x <= 5) {
          if ((x === 3 || x === 4) && y === 4) return flat(eye);
          return flat(WHITE);
        }
        break;
      case 'patch':
        if (y === 4 && m === 2) return flat(WHITE);
        if (y >= 3 && y <= 5 && (m === 1 || m === 2)) return flat(alt);
        break;
    }
    if (f.brow && y === ey - 1 && m >= 1 && m <= 3 && f.eyes !== 'angry') return flat(scale(base, 0.5));

    // snouts
    switch (f.snout) {
      case 'pig': {
        const sn = f.eyes === 'white' && ey === 3 ? belly : scale(base, 0.88);
        if (y >= 4 && y <= 6 && x >= 2 && x <= 5) return flat(y === 5 && (x === 3 || x === 4) ? scale(sn, 0.55) : sn);
        break;
      }
      case 'muzzle':
        if (y >= 5 && y <= 7 && x >= 2 && x <= 5) {
          if (y === 5 && (x === 3 || x === 4)) return flat(hsl(0, 0, 10));
          return flat(belly);
        }
        break;
      case 'beak':
        if ((y === 4 || y === 5) && (x === 3 || x === 4)) return flat(y === 5 ? scale(accent, 0.85) : accent);
        if (f.chin === 'wattle' && y === 6 && (x === 3 || x === 4)) return flat(hsl(0, 80, 45));
        break;
      case 'nose':
        if (y >= ey && y <= ey + 2 && (x === 3 || x === 4)) return flat(scale(base, y === ey + 2 ? 0.78 : 0.86));
        break;
      case 'face':
        if (y >= 2 && x >= 1 && x <= 6) {
          if (y === 5 && (x === 3 || x === 4)) return flat(scale(belly, 0.7));
          return flat(mottle(belly, x, y, sd, 0.04));
        }
        break;
    }
    if (f.chin === 'wart' && y === 5 && x === (shapeA ? 5 : 2)) return flat(hsl(110, 45, 40));
    if (f.chin === 'beard' && y === 7 && (x === 3 || x === 4)) return flat(mix(base, WHITE, 0.5));

    // mouths (row 6, below the snout)
    switch (f.mouth) {
      case 'line': if (y === 6 && (x === 3 || x === 4)) return flat(scale(base, 0.45)); break;
      case 'teeth': if (y === 6 && x >= 1 && x <= 6) return flat(x % 2 ? WHITE : scale(base, 0.3)); break;
      case 'fangs': if (y === 6 && (x === 2 || x === 5)) return flat(WHITE); break;
      case 'tusks': if ((y === 6 || (y === 5 && shapeA)) && (x === 1 || x === 6)) return flat(hsl(45, 30, 85)); break;
      case 'grin': if (y === 6 && x >= 2 && x <= 5) return flat(scale(base, 0.35)); break;
    }
    if (glowAt(B.head, p)) return flat(glow);
    return skin(B.head, p);
  });

  // ----- body -----
  paint(B.body, (p) => {
    const { face: fc, x, y } = p;
    const o = f.outfit ?? 'none';
    if (o !== 'none' && isSide(p)) {
      if (o === 'loincloth') {
        if (y === 9) return flat(fc === 'front' && (x === 3 || x === 4) ? accent : cloth);
        if (y >= 10) return flat(cloth);
      } else if (o === 'tunic') {
        if (y === 9) return flat(cloth2);
        if (y >= 10) return flat(scale(cloth2, 0.8));
        return flat(mottle(cloth, x, y, sd, 0.05));
      } else {
        // robe / apron
        if (o === 'apron' && fc === 'front' && x >= 1 && x <= 6 && y >= 3) return flat(mottle(cloth2, x, y, sd, 0.04));
        if (o === 'robe' && fc === 'front' && (x === 3 || x === 4) && b.accent && f.outfit === 'robe' && def.variants[0].accent) return flat(accent);
        if (y === 8) return flat(scale(cloth, 0.75));
        return flat(mottle(cloth, x, y, sd, 0.05));
      }
    }
    if (o !== 'none' && !isSide(p)) return flat(o === 'loincloth' ? (fc === 'bottom' ? cloth : base) : fc === 'bottom' ? scale(cloth, 0.8) : cloth);

    if (fc === 'back' && f.back && f.back !== 'none') {
      if (f.back === 'wings' && (x <= 2 || x >= 5) && y >= 1 && y <= 9) return flat(y % 3 === 0 ? scale(alt, 0.85) : alt);
      if (f.back === 'shell' || f.back === 'moss') {
        const [gx, gy] = atG(B.body, p);
        return flat(f.back === 'moss' ? mottle(alt, gx, gy, sd, 0.15) : scale(alt, (x + y) % 3 === 0 ? 0.8 : 1));
      }
      if (f.back === 'saddle' && y <= 3) return flat(hsl(25, 45, 28));
      if (f.back === 'blanket' && y <= 4) return flat(y === 4 ? cloth2 : cloth);
    }
    if (fc === 'top' && (f.back === 'saddle' || f.back === 'shell' || f.back === 'moss' || f.back === 'blanket')) {
      return flat(f.back === 'saddle' ? hsl(25, 45, 28) : f.back === 'blanket' ? cloth : alt);
    }
    if ((fc === 'right' || fc === 'left') && f.back === 'blanket' && y <= 3) return flat(y === 3 ? cloth2 : cloth);
    if (f.collar && isSide(p) && y === 0) return flat(fc === 'front' && (x === 3 || x === 4) ? hsl(45, 15, 75) : cloth);
    if (fc === 'front' && f.belly && x >= 2 && x <= 5 && y >= 1 && y <= 10) return flat(mottle(belly, x, y, sd, 0.04));
    if (glowAt(B.body, p)) return flat(glow);
    return skin(B.body, p);
  });

  // ----- limbs -----
  for (const l of limbs) {
    const isArm = arms.includes(l);
    paint(l, (p) => {
      const { y } = p;
      const o = f.outfit ?? 'none';
      // clothes
      if (o !== 'none' && isArm) {
        const sleeve = o === 'tunic' ? 3 : o === 'loincloth' ? -1 : 9;
        if (o === 'loincloth' && y === 8 && isSide(p)) return flat(accent); // gold bracelet
        if (p.face === 'top' && sleeve >= 0) return flat(cloth);
        if (isSide(p) && y <= sleeve) return flat(y === sleeve ? scale(cloth, 0.8) : cloth);
      }
      if (o !== 'none' && !isArm) {
        if (o === 'loincloth') { if (y <= 2 && (p.face === 'front' || p.face === 'back' || p.face === 'top')) return flat(cloth); }
        else {
          if (p.face === 'bottom' || y >= 10) return flat(hsl(25, 30, 18));
          if (p.face === 'top') return flat(o === 'tunic' ? cloth2 : cloth);
          return flat(o === 'tunic' ? cloth2 : y === 9 ? scale(cloth, 0.8) : cloth);
        }
      }
      // limb endings
      switch (f.limbs) {
        case 'dark': return flat(mottle(alt, ...atG(l, p), sd, 0.06));
        case 'hooves': if (p.face === 'bottom' || y >= 10) return flat(scale(alt, 0.45)); break;
        case 'paws': if (p.face === 'bottom' || y >= 10) return flat(belly); break;
        case 'socks': if (p.face === 'bottom' || y >= 6) return flat(f.snout === 'face' ? belly : alt); break;
        case 'claws': if (y === 11 && isSide(p) && p.x % 2 === 0) return flat(hsl(40, 15, 80)); break;
        case 'bird':
          if (!isArm && (p.face === 'bottom' || y >= 6)) return flat(isSide(p) && (p.x === 0 || p.x === 3) && y < 10 ? scale(accent, 0.75) : accent);
          if (isArm && isSide(p)) return flat(y % 3 === 0 ? scale(base, 0.85) : base); // folded wings
          break;
        case 'fins': if (isArm && (p.face === 'bottom' || y >= 8)) return flat(alt); break;
        case 'hands': break;
        case 'sticks':
          if (isSide(p) && y >= 2) {
            if (p.x === 1 || p.x === 2) return flat(f.snout === 'pumpkin' ? hsl(25, 40, 28) : scale(alt, 0.9));
            return flat(f.snout === 'pumpkin' ? scale(base, 0.85) : scale(base, 0.55));
          }
          break;
        case 'tentacles': if (isSide(p) && y >= 4) return flat(y % 3 === 0 ? alt : scale(base, 0.92)); break;
      }
      if (glowAt(l, p)) return flat(glow);
      return skin(l, p);
    });
  }
  void legs;

  // ----- overlay: head extras -----
  const hx = f.head ?? 'none';
  if (hx !== 'none' && hx !== 'mane') {
    paint(O.hat, (p) => {
      const { face: fc, x, y } = p;
      const m = mx(x);
      switch (hx) {
        case 'horns':
          if (fc === 'top' && (m === 0) && y >= 5) return flat(accent);
          if (fc === 'front' && m === 0 && y <= 1) return flat(y === 0 ? scale(accent, 1.1) : accent);
          if ((fc === 'right' || fc === 'left') && p.fd <= 1 && y <= 1) return flat(scale(accent, 0.9));
          return null;
        case 'ears':
          if (fc === 'front' && m <= 1 && y <= 1) return flat(m === 1 && y === 1 ? mix(base, hsl(350, 60, 75), 0.5) : base);
          if (fc === 'top' && m <= 1 && y >= 6) return flat(base);
          if ((fc === 'right' || fc === 'left') && p.fd <= 1 && y <= 1) return flat(scale(base, 0.9));
          return null;
        case 'pointyEars':
        case 'foxEars': {
          const fox = hx === 'foxEars';
          const ear = scale(base, 0.85);
          if (fc === 'front') {
            if (y === 0 && m === 0) return flat(fox ? hsl(0, 0, 10) : ear);
            if (y === 1 && m === 0) return flat(ear);
            if (y === 1 && m === 1) return flat(hsl(350, 45, 70));
            if (fox && y === 2 && m <= 1) return flat(ear);
            return null;
          }
          if (fc === 'top' && m === 0 && y >= 6) return flat(fox && y === 7 ? hsl(0, 0, 10) : ear);
          if ((fc === 'right' || fc === 'left') && p.fd === 0 && y <= (fox ? 2 : 1)) return flat(ear);
          return null;
        }
        case 'longEars': {
          // tall, narrow ears set in from the corners: an outer fur column and a pink inner column
          const fur = scale(accent, 0.88);
          if (fc === 'front' && y <= 2) {
            if (m === 1) return flat(fur);
            if (m === 2 && y <= 1) return flat(b.id === 'rabbit' ? mix(accent, hsl(350, 55, 72), 0.6) : scale(accent, 0.75));
            return null;
          }
          if (fc === 'top' && (m === 1 || m === 2) && y >= 5) return flat(fur);
          return null;
        }
        case 'antennae':
          if (fc === 'front' && y === 0 && m === 2) return flat(accent);
          if (fc === 'top' && m === 2 && (y === 6 || y === 7)) return flat(accent);
          return null;
        case 'crown':
          if (fc === 'top' || fc === 'bottom') return null;
          if (y === 0 && x % 2 === 0) return flat(scale(accent, 1.2));
          if (y === 1) return flat(fc === 'front' && (x === 2 || x === 5) ? glow : accent);
          return null;
        case 'witchHat':
          if (fc === 'bottom') return null;
          if (fc === 'top') return flat(cloth);
          if (y <= 1) return flat(fc === 'front' && y === 1 && x === 3 ? accent : scale(cloth, 0.95));
          if (y === 2) return flat(accent);
          return null;
        case 'comb':
          if (fc === 'front' && y === 0 && (x === 3 || x === 4)) return flat(hsl(0, 80, 45));
          if (fc === 'top' && (x === 3 || x === 4) && y >= 4) return flat(hsl(0, 80, 45));
          return null;
        case 'gills':
          if ((fc === 'right' || fc === 'left') && p.fd >= 2 && p.fd <= 5 && y >= 1 && y <= 5 && (y + p.fd) % 2 === 0) return flat(accent);
          if (fc === 'top' && (x === 0 || x === 7) && y >= 2 && y <= 5) return flat(accent);
          return null;
        case 'fins':
          if (fc === 'top' && (x === 3 || x === 4)) return flat(accent);
          if (fc === 'back' && (x === 3 || x === 4) && y <= 2) return flat(accent);
          if ((fc === 'right' || fc === 'left') && p.fd >= 3 && p.fd <= 5 && y >= 4 && y <= 6) return flat(scale(accent, 0.9));
          return null;
        case 'mushrooms':
          if (fc === 'top' && ((x === 2 && y === 2) || (x === 5 && y === 5) || (x === 5 && y === 1))) return flat(accent);
          if (fc === 'top' && ((x === 3 && y === 2) || (x === 4 && y === 5))) return flat(WHITE);
          return null;
        case 'shell':
          if (fc === 'bottom') return null;
          if (fc === 'front' && y >= 3 && y <= 7 && x >= 1 && x <= 6) return null; // opening
          return flat(scale(alt, (x + y) % 4 === 0 ? 0.85 : 1));
        default:
          return null;
      }
    }, false);
  }

  // ----- overlay: spikes -----
  if (f.spikes) {
    for (const o of Object.values(O)) {
      paint(o, (p) => {
        if (p.face === 'bottom' || (o === O.hat && p.face === 'front' && p.y >= 2)) return null;
        const [gx, gy] = atG(o, p);
        return (gx * 3 + gy * 5 + (sd % 7)) % 11 === 0 && hash(gx, gy, sd) < 0.7 ? flat(accent) : null;
      }, false);
    }
  }
  if (f.spine) {
    const spine = (p: Px) => p.y % 2 === 0 && (p.x === 3 || p.x === 4) ? flat(p.x === 3 ? accent : scale(accent, 0.8)) : null;
    paint(O.hat, (p) => (p.face === 'top' && p.y >= 1) || p.face === 'back' ? spine(p) : null, false);
    paint(O.jacket, (p) => (p.face === 'back' ? spine(p) : null), false);
  }
  // shulker: shell on the body too
  if (f.back === 'shell' && f.head === 'shell') {
    paint(O.jacket, (p) => (p.face === 'bottom' || p.y > 5 ? null : flat(scale(alt, (p.x + p.y) % 4 === 0 ? 0.85 : 1))), false);
  }
}
