/**
 * The blocks a "block disguise" skin can be: every full-cube block, by dimension and kind. Plants,
 * slabs, stairs, fences and other non-cubes are left out (a slab looks like its block anyway).
 * Each block has a drawing style (`look`) and four colours: main, darker, lighter and an extra
 * (dirt under grass, the ore in stone, the rings of a log...). The textures themselves are our
 * own simple pixel patterns, painted in skinCamo.ts.
 */

export type BlockLook =
  | 'speckle' | 'smooth' | 'polished' | 'cobble' | 'bricks' | 'bigBricks' | 'tiles' | 'planks' | 'log' | 'pillar'
  | 'layers' | 'ore' | 'wool' | 'glass' | 'grass' | 'leaves' | 'cracks' | 'blobs' | 'metal' | 'chiseled' | 'ribs'
  | 'holes' | 'souls' | 'faintSouls' | 'books' | 'band' | 'glazed' | 'spots' | 'jelly' | 'gravel' | 'stripes' | 'crystal' | 'snow';

export type Dimension = 'overworld' | 'nether' | 'end';
export const DIMENSIONS: Record<Dimension, string> = { overworld: 'Overworld', nether: 'Nether', end: 'The End' };

export interface BlockDef {
  id: string;
  label: string;
  dim: Dimension;
  group: string;
  look: BlockLook;
  /** main, darker, lighter, extra (hex) */
  colors: [string, string, string, string];
  /** How often random disguises pick it, compared with other blocks. */
  weight: number;
}

// --- colour helpers (plain hex maths, so this file needs nothing else) ---
const toRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shade = (h: string, k: number) => toHex(toRgb(h).map((v) => v * k));
const blend = (a: string, b: string, t: number) => { const x = toRgb(a), y = toRgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
/** Four colours from one: as is, darker, lighter, and `extra` (or darker still). */
const four = (c: string, extra?: string): [string, string, string, string] => [c, shade(c, 0.8), blend(c, '#ffffff', 0.16), extra ?? shade(c, 0.64)];

type Row = [id: string, label: string, look: BlockLook, colors: string, weight?: number];
const list: BlockDef[] = [];
/** Adds a group of blocks. `colors` is one hex (shades are worked out) or four, space-separated. */
const add = (dim: Dimension, group: string, rows: Row[]) => {
  for (const [id, label, look, colors, weight = 1] of rows) {
    const parts = colors.split(' ');
    list.push({ id, label, dim, group, look, colors: parts.length === 4 ? (parts as BlockDef['colors']) : four(parts[0], parts[1]), weight });
  }
};

// The sixteen dye colours, for wool, concrete, terracotta, glass and the rest
const DYES: [string, string, string][] = [
  ['white', 'White', '#e9ecec'], ['orange', 'Orange', '#f07613'], ['magenta', 'Magenta', '#bd44b3'], ['light_blue', 'Light blue', '#3aafd9'],
  ['yellow', 'Yellow', '#f8c627'], ['lime', 'Lime', '#70b919'], ['pink', 'Pink', '#ed8dac'], ['gray', 'Gray', '#3e4447'],
  ['light_gray', 'Light gray', '#8e8e86'], ['cyan', 'Cyan', '#158991'], ['purple', 'Purple', '#792aac'], ['blue', 'Blue', '#35399d'],
  ['brown', 'Brown', '#724728'], ['green', 'Green', '#546d1b'], ['red', 'Red', '#a12722'], ['black', 'Black', '#141519'],
];

// ---------------------------------------------------------------- Overworld
add('overworld', 'Ground', [
  ['grass', 'Grass block', 'grass', '#5d9b3a #477a2a #7a5a3e #5e4430', 14],
  ['dirt', 'Dirt', 'speckle', '#866043 #6b4a30 #9c7656 #563c26', 7],
  ['coarse_dirt', 'Coarse dirt', 'gravel', '#77553b #5a3e2a #92704e #4a3222'],
  ['rooted_dirt', 'Rooted dirt', 'speckle', '#90684c #6e4e36 #b08a64 #c8a878'],
  ['podzol', 'Podzol', 'grass', '#7a5626 #5a3e1a #866043 #5e4430'],
  ['mycelium', 'Mycelium', 'grass', '#6f6265 #5a4e52 #866043 #8a7e86'],
  ['moss', 'Moss block', 'leaves', '#5a7a2e #45602a #6e9038 #3a5020', 2],
  ['mud', 'Mud', 'speckle', '#3c3a3a #2e2c2e #4a4646 #36343a'],
  ['clay', 'Clay', 'smooth', '#a0a6b4'],
  ['gravel', 'Gravel', 'gravel', '#857f7e #6a6464 #9e9898 #5a5050', 2],
  ['sand', 'Sand', 'speckle', '#dbcf9e #c6b884 #e8deb6 #b8a774', 9],
  ['red_sand', 'Red sand', 'speckle', '#bf6721 #a0561a #d0803a #8a4816'],
  ['snow', 'Snow', 'snow', '#f0f4f6 #d6e0e8 #ffffff #c4d0dc', 9],
  ['powder_snow', 'Powder snow', 'snow', '#f6fafc #e4ecf2 #ffffff #d8e4ec'],
  ['ice', 'Ice', 'glass', '#90b4f4 #a8c8fa #d8e8ff #7aa0e8'],
  ['packed_ice', 'Packed ice', 'crystal', '#8eb4ee #7aa0dc #b0ccf8 #a8c4f4'],
  ['blue_ice', 'Blue ice', 'crystal', '#74a8fc #5e90e8 #9cc4ff #8ab8fc'],
]);
add('overworld', 'Stone', [
  ['stone', 'Stone', 'speckle', '#7f7f7f #696969 #939393 #5c5c5c', 12],
  ['smooth_stone', 'Smooth stone', 'polished', '#9e9e9e #858585 #b0b0b0 #7a7a7a'],
  ['cobblestone', 'Cobblestone', 'cobble', '#7c7c7c #4a4a4a #929292 #636363', 9],
  ['mossy_cobblestone', 'Mossy cobblestone', 'cobble', '#6e7a5e #444a3a #5a8a36 #6a6a6a'],
  ['stone_bricks', 'Stone bricks', 'bigBricks', '#7a7a7a #555555 #8c8c8c #6c6c6c', 3],
  ['mossy_stone_bricks', 'Mossy stone bricks', 'bigBricks', '#737a68 #505548 #5a8a36 #6a6e62'],
  ['cracked_stone_bricks', 'Cracked stone bricks', 'bigBricks', '#767676 #4a4a4a #888888 #3a3a3a'],
  ['chiseled_stone_bricks', 'Chiseled stone bricks', 'chiseled', '#777777 #555555 #8c8c8c #5e5e5e'],
  ['granite', 'Granite', 'speckle', '#956755 #7a5244 #b0826e #a0705e'],
  ['polished_granite', 'Polished granite', 'polished', '#9a6a5a #7a5244 #b08070 #865a4a'],
  ['diorite', 'Diorite', 'speckle', '#bcbcbc #9a9a9a #e0e0e0 #7a7a7a'],
  ['polished_diorite', 'Polished diorite', 'polished', '#c0c0c2 #9a9a9c #dedee0 #a8a8aa'],
  ['andesite', 'Andesite', 'speckle', '#888888 #727272 #a0a0a0 #7a7a7c'],
  ['polished_andesite', 'Polished andesite', 'polished', '#848686 #6c6e6e #9a9c9c #767878'],
  ['deepslate', 'Deepslate', 'stripes', '#4d4d55 #38383e #606068 #2a2a2f', 5],
  ['cobbled_deepslate', 'Cobbled deepslate', 'cobble', '#4a4a50 #2c2c30 #5c5c62 #3c3c42'],
  ['polished_deepslate', 'Polished deepslate', 'polished', '#48484a #343436 #5a5a5e #3e3e40'],
  ['deepslate_bricks', 'Deepslate bricks', 'bricks', '#464648 #2a2a2c #56565a #3e3e42'],
  ['deepslate_tiles', 'Deepslate tiles', 'tiles', '#363638 #1e1e20 #464648 #2e2e30'],
  ['chiseled_deepslate', 'Chiseled deepslate', 'chiseled', '#3a3a3c #222224 #4c4c50 #2e2e30'],
  ['reinforced_deepslate', 'Reinforced deepslate', 'metal', '#50585a #2c3234 #7a8486 #c8d4c8'],
  ['tuff', 'Tuff', 'speckle', '#6c6d66 #585952 #80817a #4c4e48'],
  ['tuff_bricks', 'Tuff bricks', 'bricks', '#62645c #44463e #747670 #585a52'],
  ['polished_tuff', 'Polished tuff', 'polished', '#62665e #4a4e46 #767a72 #585c54'],
  ['calcite', 'Calcite', 'speckle', '#dfe0dc #c8c8c4 #f0f0ec #b8b8b4'],
  ['dripstone', 'Dripstone block', 'layers', '#866b5c #6a5446 #9a8070 #5a463a'],
  ['bedrock', 'Bedrock', 'gravel', '#555555 #2e2e2e #7a7a7a #1e1e1e'],
  ['obsidian', 'Obsidian', 'speckle', '#14121e #0c0a12 #24203a #3a2a5a', 2],
  ['crying_obsidian', 'Crying obsidian', 'blobs', '#1c1430 #0e0a18 #3a1e6a #8a3ae0'],
  ['sandstone', 'Sandstone', 'layers', '#d8cb9b #c4b582 #e6dcb2 #b8a874', 2],
  ['smooth_sandstone', 'Smooth sandstone', 'smooth', '#dccf9e'],
  ['cut_sandstone', 'Cut sandstone', 'bigBricks', '#d8cb9b #b8a874 #e6dcb2 #ccbe8c'],
  ['chiseled_sandstone', 'Chiseled sandstone', 'chiseled', '#d8cb9b #b09c64 #e6dcb2 #c4b582'],
  ['red_sandstone', 'Red sandstone', 'layers', '#ba6420 #9a501a #cc7a36 #883e12'],
  ['smooth_red_sandstone', 'Smooth red sandstone', 'smooth', '#b5621f'],
  ['cut_red_sandstone', 'Cut red sandstone', 'bigBricks', '#ba6420 #883e12 #cc7a36 #a8581c'],
  ['chiseled_red_sandstone', 'Chiseled red sandstone', 'chiseled', '#ba6420 #7a3a12 #cc7a36 #a0521a'],
  ['bricks', 'Bricks', 'bricks', '#966454 #a0988c #7c4c3e #a8705c', 7],
  ['mud_bricks', 'Mud bricks', 'bricks', '#89684f #6a503c #9c7c62 #7c5c44'],
  ['packed_mud', 'Packed mud', 'speckle', '#8e6b50 #74563e #a08060 #6a4c36'],
  ['prismarine', 'Prismarine', 'speckle', '#63a294 #4a8a7c #7cbcae #5a8aa0'],
  ['prismarine_bricks', 'Prismarine bricks', 'bricks', '#63aa9a #3e7a6c #7cc4b2 #5aa090'],
  ['dark_prismarine', 'Dark prismarine', 'tiles', '#335b4b #1e3a30 #48705e #2a4e40'],
]);
add('overworld', 'Ores', [
  ['coal_ore', 'Coal ore', 'ore', '#7f7f7f #696969 #939393 #2a2a2a', 2],
  ['iron_ore', 'Iron ore', 'ore', '#7f7f7f #696969 #939393 #d8af93', 2],
  ['copper_ore', 'Copper ore', 'ore', '#7f7f7f #696969 #939393 #c8784a', 2],
  ['gold_ore', 'Gold ore', 'ore', '#7f7f7f #696969 #939393 #fcee4b', 2],
  ['redstone_ore', 'Redstone ore', 'ore', '#7f7f7f #696969 #939393 #d01010', 2],
  ['lapis_ore', 'Lapis lazuli ore', 'ore', '#7f7f7f #696969 #939393 #2a4fb8', 2],
  ['diamond_ore', 'Diamond ore', 'ore', '#7f7f7f #696969 #939393 #5decf5', 2],
  ['emerald_ore', 'Emerald ore', 'ore', '#7f7f7f #696969 #939393 #17dd62', 2],
  ['deepslate_coal_ore', 'Deepslate coal ore', 'ore', '#4d4d55 #38383e #606068 #1a1a1a'],
  ['deepslate_iron_ore', 'Deepslate iron ore', 'ore', '#4d4d55 #38383e #606068 #d8af93'],
  ['deepslate_copper_ore', 'Deepslate copper ore', 'ore', '#4d4d55 #38383e #606068 #c8784a'],
  ['deepslate_gold_ore', 'Deepslate gold ore', 'ore', '#4d4d55 #38383e #606068 #fcee4b'],
  ['deepslate_redstone_ore', 'Deepslate redstone ore', 'ore', '#4d4d55 #38383e #606068 #d01010'],
  ['deepslate_lapis_ore', 'Deepslate lapis lazuli ore', 'ore', '#4d4d55 #38383e #606068 #2a4fb8'],
  ['deepslate_diamond_ore', 'Deepslate diamond ore', 'ore', '#4d4d55 #38383e #606068 #5decf5'],
  ['deepslate_emerald_ore', 'Deepslate emerald ore', 'ore', '#4d4d55 #38383e #606068 #17dd62'],
]);
add('overworld', 'Mineral blocks', [
  ['coal_block', 'Block of coal', 'speckle', '#1c1c1c #101010 #2e2e2e #383838'],
  ['iron_block', 'Block of iron', 'metal', '#dcdcdc #b4b4b4 #f6f6f6 #a0a0a0', 2],
  ['gold_block', 'Block of gold', 'metal', '#f6d03c #d0a420 #fff38a #b88a18', 2],
  ['diamond_block', 'Block of diamond', 'metal', '#62ede4 #3cc4bc #b4fff8 #2aa8a0', 2],
  ['emerald_block', 'Block of emerald', 'metal', '#2ad460 #18a844 #7af49a #108a36'],
  ['lapis_block', 'Block of lapis lazuli', 'speckle', '#1f43a0 #183680 #3a62c4 #6a8ade'],
  ['redstone_block', 'Block of redstone', 'speckle', '#af1a05 #8a1404 #d02a10 #e85030'],
  ['copper_block', 'Block of copper', 'metal', '#c06c50 #a05a42 #e0906c #8a4a36'],
  ['exposed_copper', 'Exposed copper', 'metal', '#a07e68 #846654 #b89884 #6a9a7a'],
  ['weathered_copper', 'Weathered copper', 'metal', '#6c9a72 #568060 #88b48c #a0785c'],
  ['oxidized_copper', 'Oxidized copper', 'metal', '#52a284 #3e8a6e #6ec0a0 #4a9a80'],
  ['cut_copper', 'Cut copper', 'tiles', '#bf6b51 #8a4a36 #d8866a #a85c44'],
  ['raw_iron_block', 'Block of raw iron', 'gravel', '#a68a6c #846c52 #c4a888 #6c5640'],
  ['raw_gold_block', 'Block of raw gold', 'gravel', '#dca62e #b08020 #f0c850 #8a6018'],
  ['raw_copper_block', 'Block of raw copper', 'gravel', '#9a6a4e #7a523a #b8846a #5e9a7a'],
  ['amethyst_block', 'Block of amethyst', 'crystal', '#8662bf #6a48a0 #b08ee0 #c8a8f4'],
]);
add('overworld', 'Wood', [
  ['planks', 'Oak planks', 'planks', '#a2824e #6a5030 #b8955c #8c6c40', 9],
  ['oak_log', 'Oak log', 'log', '#6b5030 #4e3a22 #b8945f #a07c48', 3],
  ['spruce_planks', 'Spruce planks', 'planks', '#735531 #4a361e #86643a #644828'],
  ['spruce_log', 'Spruce log', 'log', '#3b2712 #2a1c0c #8a6a3e #745630'],
  ['birch_planks', 'Birch planks', 'planks', '#c8b77a #9c8c5a #d8ca90 #b4a46c'],
  ['birch_log', 'Birch log', 'log', '#e8e8e0 #3a3a30 #d6c98e #c0b27a'],
  ['jungle_planks', 'Jungle planks', 'planks', '#a07350 #74523a #b4865e #8c6444'],
  ['jungle_log', 'Jungle log', 'log', '#55441b #3e3212 #b88a5a #a07648'],
  ['acacia_planks', 'Acacia planks', 'planks', '#a8592f #7a3e1e #bc6a3a #944c26'],
  ['acacia_log', 'Acacia log', 'log', '#676157 #4a4640 #b86a38 #a0582c'],
  ['dark_oak_planks', 'Dark oak planks', 'planks', '#432b14 #2c1c0c #54361a #3a2410'],
  ['dark_oak_log', 'Dark oak log', 'log', '#3c2e1a #281e10 #5a3c1e #4a3018'],
  ['mangrove_planks', 'Mangrove planks', 'planks', '#763631 #522220 #8a423c #66302a'],
  ['mangrove_log', 'Mangrove log', 'log', '#5a4a30 #403420 #8a3e38 #763430'],
  ['cherry_planks', 'Cherry planks', 'planks', '#e2b2ac #b88a86 #f0c8c2 #d0a09a'],
  ['cherry_log', 'Cherry log', 'log', '#35202a #24141c #e8c0b8 #d4a8a0'],
  ['pale_oak_planks', 'Pale oak planks', 'planks', '#e4dad8 #b8aeac #f2eae8 #d4c8c6'],
  ['pale_oak_log', 'Pale oak log', 'log', '#57504c #3e3834 #ece4e0 #d8cec8'],
  ['bamboo_planks', 'Bamboo planks', 'planks', '#c2af4e #94842e #d4c464 #ae9a3e'],
  ['bamboo_block', 'Block of bamboo', 'ribs', '#7a9a2c #5a7a1c #9ab83e #c2af4e'],
  ['bookshelf', 'Bookshelf', 'books', '#a2824e #6a5030 #b8955c #3a2a1a'],
  ['crafting_table', 'Crafting table', 'chiseled', '#9a6c3e #5e3e1e #b8955c #7a5430'],
  ['barrel', 'Barrel', 'pillar', '#866440 #5a4024 #9c7850 #3a3a3a'],
  ['note_block', 'Note block', 'chiseled', '#6a4632 #3e2618 #865a40 #4a2e1c'],
]);
add('overworld', 'Plants and nature', [
  ['leaves', 'Oak leaves', 'leaves', '#3f7a26 #2b5a1a #58962f #1a3410', 9],
  ['spruce_leaves', 'Spruce leaves', 'leaves', '#3a5a3a #284028 #4e7050 #1a2a1a'],
  ['birch_leaves', 'Birch leaves', 'leaves', '#5e8a3a #44682a #78a64a #2e4a1a'],
  ['jungle_leaves', 'Jungle leaves', 'leaves', '#2f8a1a #1e6810 #48a42a #144a0a'],
  ['acacia_leaves', 'Acacia leaves', 'leaves', '#5a8a1e #426a14 #74a42a #2e4a0c'],
  ['dark_oak_leaves', 'Dark oak leaves', 'leaves', '#2e6a1a #1e4e10 #42842a #12300a'],
  ['mangrove_leaves', 'Mangrove leaves', 'leaves', '#4a8a2a #34681c #62a43a #20440e'],
  ['cherry_leaves', 'Cherry leaves', 'leaves', '#e8a4c4 #c884a4 #f8c4dc #b06a8a'],
  ['azalea_leaves', 'Azalea leaves', 'leaves', '#5a7a2a #44601e #e070b0 #2e4414'],
  ['pale_oak_leaves', 'Pale oak leaves', 'leaves', '#a0a898 #80887a #bcc4b4 #646c60'],
  ['hay_bale', 'Hay bale', 'band', '#c8a424 #9c7e18 #dcbc3a #7a4a20'],
  ['pumpkin', 'Pumpkin', 'ribs', '#e3901d #b86e12 #f4aa3a #5a7a1c'],
  ['melon', 'Melon', 'ribs', '#7a9e22 #5a7a16 #98b838 #c8c840'],
  ['dried_kelp_block', 'Dried kelp block', 'band', '#323b26 #222a1a #46523a #2a3020'],
  ['red_mushroom_block', 'Red mushroom block', 'spots', '#c22a24 #9a1e1a #d84a40 #f0e8dc'],
  ['brown_mushroom_block', 'Brown mushroom block', 'speckle', '#957050 #76583e #aa8462 #84603e'],
  ['mushroom_stem', 'Mushroom stem', 'stripes', '#cbc4b9 #aaa49a #ddd8ce #bcb4a8'],
  ['sponge', 'Sponge', 'holes', '#c8c046 #a09a30 #dcd664 #8a8420'],
  ['wet_sponge', 'Wet sponge', 'holes', '#aca84a #848032 #c4c062 #6e6a26'],
  ['slime_block', 'Slime block', 'jelly', '#6fc05a #509a3e #96dc80 #3e7a30'],
  ['honey_block', 'Honey block', 'jelly', '#f8b524 #d08a12 #ffd060 #b87010'],
  ['honeycomb_block', 'Honeycomb block', 'tiles', '#e5941c #b87010 #f8b440 #c47a14'],
  ['bee_nest', 'Bee nest', 'layers', '#c8a050 #a07a34 #dcb868 #f8c040'],
  ['bone_block', 'Bone block', 'pillar', '#e4dfc8 #c0baa0 #f2eedc #d0caae'],
  ['sculk', 'Sculk', 'blobs', '#0c1e24 #081418 #10343a #2ad8d8'],
  ['sculk_catalyst', 'Sculk catalyst', 'chiseled', '#0e2228 #06121a #e4dfc8 #2ad8d8'],
  ['tube_coral_block', 'Tube coral block', 'holes', '#3156d6 #2442aa #4a72ee #1e3688'],
  ['brain_coral_block', 'Brain coral block', 'holes', '#cf5ba0 #a8447e #e478b8 #8a3466'],
  ['bubble_coral_block', 'Bubble coral block', 'holes', '#a618a2 #82107e #c032bc #680c64'],
  ['fire_coral_block', 'Fire coral block', 'holes', '#a32b26 #82201c #c0443e #681814'],
  ['horn_coral_block', 'Horn coral block', 'holes', '#d8c838 #b0a228 #ecdc54 #8e8220'],
  ['dead_coral_block', 'Dead coral block', 'holes', '#847c78 #686260 #9a9490 #545050'],
  ['pale_moss_block', 'Pale moss block', 'leaves', '#8a9284 #6c7468 #a4ac9c #545a50'],
]);
add('overworld', 'Lights and gadgets', [
  ['sea_lantern', 'Sea lantern', 'blobs', '#acc8be #8aa89e #e4f4ee #f4fffc'],
  ['redstone_lamp', 'Redstone lamp', 'chiseled', '#6a3a1e #3e200e #f0b060 #a85a24'],
  ['froglight', 'Froglight', 'blobs', '#f0e8a8 #d0c880 #fffad0 #f8f4c0'],
  ['tnt', 'TNT', 'band', '#d8382a #a82418 #f0f0e8 #3a3a3a'],
  ['target', 'Target', 'chiseled', '#e4d0c0 #c42a24 #f4e8de #d03a30'],
  ['jukebox', 'Jukebox', 'chiseled', '#6a4632 #3a2416 #2a2a2a #865a40'],
  ['observer', 'Observer', 'chiseled', '#6a6a6a #3a3a3a #8a8a8a #c02020'],
  ['furnace', 'Furnace', 'chiseled', '#7a7a7a #2a2a2a #8e8e8e #4a4a4a'],
  ['dispenser', 'Dispenser', 'chiseled', '#7a7a7a #2e2e2e #8e8e8e #5a5a5a'],
  ['lodestone', 'Lodestone', 'chiseled', '#a0a2a6 #5a5c60 #b8bac0 #7a7c80'],
  ['beehive', 'Beehive', 'planks', '#b48a50 #7c5a30 #caa266 #f0c040'],
]);
for (const [id, label, c] of DYES) {
  add('overworld', 'Wool', [[`${id}_wool`, `${label} wool`, 'wool', c, 0.4]]);
}
for (const [id, label, c] of DYES) {
  add('overworld', 'Concrete', [[`${id}_concrete`, `${label} concrete`, 'smooth', blend(c, '#000000', 0.05), 0.3]]);
}
for (const [id, label, c] of DYES) {
  add('overworld', 'Concrete powder', [[`${id}_concrete_powder`, `${label} concrete powder`, 'speckle', blend(c, '#ffffff', 0.15), 0.2]]);
}
add('overworld', 'Terracotta', [['terracotta', 'Terracotta', 'speckle', '#985e43', 0.5]]);
for (const [id, label, c] of DYES) {
  add('overworld', 'Terracotta', [[`${id}_terracotta`, `${label} terracotta`, 'speckle', shade(blend(c, '#9a5a42', 0.5), 0.85), 0.2]]);
}
for (const [id, label, c] of DYES) {
  const t = shade(blend(c, '#9a5a42', 0.25), 0.95);
  add('overworld', 'Glazed terracotta', [[`${id}_glazed_terracotta`, `${label} glazed terracotta`, 'glazed', `${blend(c, '#ffffff', 0.1)} ${shade(c, 0.7)} ${blend(c, '#ffffff', 0.45)} ${t}`, 0.2]]);
}
add('overworld', 'Glass', [['glass', 'Glass', 'glass', '#c6e2ec #eef8fb #ffffff #a8c8d4', 5]]);
for (const [id, label, c] of DYES) {
  add('overworld', 'Glass', [[`${id}_stained_glass`, `${label} stained glass`, 'glass', `${blend(c, '#ffffff', 0.25)} ${blend(c, '#ffffff', 0.05)} ${blend(c, '#ffffff', 0.7)} ${shade(c, 0.85)}`, 0.2]]);
}
for (const [id, label, c] of DYES) {
  add('overworld', 'Shulker boxes', [[`${id}_shulker_box`, `${label} shulker box`, 'band', `${c} ${shade(c, 0.75)} ${blend(c, '#ffffff', 0.2)} ${shade(c, 0.55)}`, 0.15]]);
}

// ---------------------------------------------------------------- Nether
add('nether', 'Ground', [
  ['netherrack', 'Netherrack', 'speckle', '#7a2e2e #5a1e1e #944242 #481414', 5],
  ['crimson_nylium', 'Crimson nylium', 'grass', '#8a1a1e #6a1014 #7a2e2e #5a1e1e', 2],
  ['warped_nylium', 'Warped nylium', 'grass', '#2b8a74 #1e6a58 #7a2e2e #5a1e1e', 2],
  ['soul_sand', 'Soul sand', 'souls', '#513e32 #3a2c22 #6a5242 #2a1e16', 2],
  ['soul_soil', 'Soul soil', 'faintSouls', '#4c3a2e #382a20 #5e4a3c #2c2018'],
  ['magma', 'Magma block', 'cracks', '#4a1a0e #2e0e08 #f0801e #ffc040', 2],
  ['glowstone', 'Glowstone', 'blobs', '#a8823e #7a5a28 #f8d478 #fff0b0', 2],
  ['shroomlight', 'Shroomlight', 'blobs', '#e8902e #c06c1e #fcc060 #fff0a0'],
  ['nether_wart_block', 'Nether wart block', 'leaves', '#741010 #540a0a #8e1c1c #3a0606'],
  ['warped_wart_block', 'Warped wart block', 'leaves', '#167a76 #0e5a56 #22948e #0a3e3c'],
  ['ancient_debris', 'Ancient debris', 'layers', '#5e4038 #3e2a24 #7a5a50 #9a8a80'],
]);
add('nether', 'Stone', [
  ['blackstone', 'Blackstone', 'speckle', '#2a2428 #1c181c #3a3236 #4a2e30', 2],
  ['polished_blackstone', 'Polished blackstone', 'polished', '#363036 #221e22 #48404a #2c262c'],
  ['polished_blackstone_bricks', 'Polished blackstone bricks', 'bigBricks', '#302a30 #181418 #403a42 #2a242a'],
  ['cracked_blackstone_bricks', 'Cracked blackstone bricks', 'bigBricks', '#2e282e #100c10 #3e3840 #1a161a'],
  ['chiseled_polished_blackstone', 'Chiseled polished blackstone', 'chiseled', '#363036 #1a161a #48404a #2a242a'],
  ['gilded_blackstone', 'Gilded blackstone', 'ore', '#2a2428 #1c181c #3a3236 #f0b828'],
  ['basalt', 'Basalt', 'stripes', '#4a4a50 #343438 #5e5e64 #2a2a2e', 2],
  ['polished_basalt', 'Polished basalt', 'pillar', '#56565c #3a3a40 #6a6a70 #46464c'],
  ['smooth_basalt', 'Smooth basalt', 'smooth', '#48484e'],
  ['nether_bricks', 'Nether bricks', 'bricks', '#2c1418 #180a0c #3e1c22 #1e0e10', 2],
  ['cracked_nether_bricks', 'Cracked nether bricks', 'bricks', '#2a1216 #0e0606 #3a1a1e #1a0a0c'],
  ['chiseled_nether_bricks', 'Chiseled nether bricks', 'chiseled', '#2c1418 #140808 #42202a #20100e'],
  ['red_nether_bricks', 'Red nether bricks', 'bricks', '#460a0a #2a0606 #5a1212 #380808'],
  ['nether_gold_ore', 'Nether gold ore', 'ore', '#7a2e2e #5a1e1e #944242 #fcd040'],
  ['nether_quartz_ore', 'Nether quartz ore', 'ore', '#7a2e2e #5a1e1e #944242 #ece6df'],
  ['quartz_block', 'Block of quartz', 'smooth', '#ece6df #d8d0c6 #f8f4f0 #c8c0b6'],
  ['quartz_bricks', 'Quartz bricks', 'bigBricks', '#ebe5de #c8c0b6 #f8f4f0 #dcd4ca'],
  ['quartz_pillar', 'Quartz pillar', 'pillar', '#ebe5de #ccc4ba #f8f4f0 #dcd4ca'],
  ['chiseled_quartz_block', 'Chiseled quartz block', 'chiseled', '#e8e2da #bcb4a8 #f8f4f0 #d4ccc2'],
  ['netherite_block', 'Block of netherite', 'metal', '#433d40 #2a2628 #5e5658 #1e1a1c', 2],
  ['respawn_anchor', 'Respawn anchor', 'chiseled', '#1e1428 #0c0812 #3a1e6a #8a3ae0'],
]);
add('nether', 'Wood', [
  ['crimson_planks', 'Crimson planks', 'planks', '#6a344b #4a2234 #7e4058 #5a2a3e', 2],
  ['crimson_stem', 'Crimson stem', 'log', '#5c1d1e #3e1214 #8a3a50 #6a2c40', 2],
  ['warped_planks', 'Warped planks', 'planks', '#2b6863 #1c4a46 #3a7e78 #235650', 2],
  ['warped_stem', 'Warped stem', 'log', '#3a3048 #241e30 #3a8a84 #2c6c68', 2],
]);

// ---------------------------------------------------------------- The End
add('end', 'Stone', [
  ['end_stone', 'End stone', 'speckle', '#dbde9e #c6c886 #e8eab8 #b4b678', 4],
  ['end_stone_bricks', 'End stone bricks', 'bricks', '#dadfa3 #b8bc82 #e8ecbe #c8cc92', 3],
  ['purpur_block', 'Purpur block', 'tiles', '#a97ca9 #7e5a7e #bc92bc #946894', 3],
  ['purpur_pillar', 'Purpur pillar', 'pillar', '#ab80ab #7e5a7e #c098c0 #966c96', 2],
]);
add('end', 'Plants and things', [
  ['chorus_plant', 'Chorus plant', 'blobs', '#5e3a5e #3e243e #8a5a8a #b48ab4', 2],
  ['chorus_flower', 'Chorus flower', 'chiseled', '#9a7a9a #5e3a5e #c8a8c8 #7a587a', 1],
  ['dragon_egg_block', 'Dragon egg', 'speckle', '#0c0912 #06040a #1e1428 #5a2a7a', 1],
]);

export const BLOCKS: BlockDef[] = list;
export const BLOCK_MAP: Record<string, BlockDef> = Object.fromEntries(list.map((b) => [b.id, b]));
/** Weights for picking a random block disguise. */
export const BLOCK_WEIGHTS: Record<string, number> = Object.fromEntries(list.map((b) => [b.id, b.weight]));
