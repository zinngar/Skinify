/**
 * Skins made from the game's own block textures, which the user loads from their copy of the
 * game (the client .jar) or a resource pack. Everything happens on the user's device: the
 * textures are read in the browser, kept in memory, and never uploaded or bundled with the app.
 */
import { BASE_BOXES as B, faceRect, type Box, type Face } from './skinCore';
import { listZip, readZipEntry } from './unzip';

export interface Texture { w: number; h: number; data: Uint8ClampedArray }

const BLOCK_DIR = 'assets/minecraft/textures/block/';
const OLD_ARMOUR_DIR = 'assets/minecraft/textures/models/armor/';
const NEW_ARMOUR_DIRS: [string, string][] = [
  ['assets/minecraft/textures/entity/equipment/humanoid/', 'layer_1'],
  ['assets/minecraft/textures/entity/equipment/humanoid_leggings/', 'layer_2'],
];

/** What was read from the game file: block textures and armour textures (by "iron_layer_1" etc.). */
export interface GameAssets { file: string; blocks: Map<string, Texture>; names: string[]; armour: Map<string, Texture> }

/** Which texture a zip entry is, if it's one we use: [kind, key, keep full size]. */
const classify = (name: string): ['block' | 'armour', string] | null => {
  if (!name.endsWith('.png')) return null;
  const leaf = (dir: string) => (name.startsWith(dir) && !name.slice(dir.length).includes('/') ? name.slice(dir.length, -4) : null);
  const b = leaf(BLOCK_DIR);
  if (b) return ['block', b];
  const old = leaf(OLD_ARMOUR_DIR);
  if (old) return ['armour', old.replace(/^turtle_layer/, 'turtle_scute_layer')];
  // 1.21.2 and later: one picture per material and kind, e.g. humanoid/iron.png, humanoid/leather_overlay.png
  for (const [dir, layer] of NEW_ARMOUR_DIRS) {
    const n = leaf(dir);
    if (n) return ['armour', n.endsWith('_overlay') ? `${n.slice(0, -8)}_${layer}_overlay` : `${n}_${layer}`];
  }
  return null;
};

/** Reads the block textures (first animation frame) and armour textures from a .jar or resource pack. */
export async function loadGameAssets(file: File, onProgress?: (done: number, total: number) => void): Promise<GameAssets> {
  const buf = await file.arrayBuffer();
  const wanted = listZip(buf).flatMap((e) => { const c = classify(e.name); return c ? [{ e, kind: c[0], key: c[1] }] : []; });
  if (!wanted.length) throw new Error('No block or armour textures found. Pick the game .jar (from .minecraft/versions/<version>/) or a resource pack .zip.');
  const blocks = new Map<string, Texture>();
  const armour = new Map<string, Texture>();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  let done = 0;
  // a few at a time keeps memory down without being slow
  const queue = [...wanted];
  const work = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      try {
        const bytes = await readZipEntry(buf, item.e);
        const bmp = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/png' }));
        // animated block textures are a strip of square frames: take the first; armour is 2:1
        const w = bmp.width, h = item.kind === 'block' ? bmp.width : bmp.height;
        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(bmp, 0, 0);
        bmp.close();
        (item.kind === 'block' ? blocks : armour).set(item.key, { w, h, data: ctx.getImageData(0, 0, w, h).data });
      } catch { /* skip a texture that won't decode */ }
      onProgress?.(++done, wanted.length);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  return { file: file.name, blocks, armour, names: blockNames(blocks) };
}

// The loaded game file, shared by every panel that uses it, for the rest of the visit
let assets: GameAssets | null = null;
const listeners = new Set<() => void>();
export const gameAssetStore = {
  get: () => assets,
  set: (a: GameAssets) => { assets = a; listeners.forEach((l) => l()); },
  subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
};

// Grey textures the game colours by biome: tinted here with plains colours
const GRASS = [145, 189, 89];
const FOLIAGE = [119, 171, 47];
const TINT: Record<string, number[]> = {
  grass_block_top: GRASS, grass_block_side_overlay: GRASS,
  oak_leaves: FOLIAGE, jungle_leaves: FOLIAGE, acacia_leaves: FOLIAGE, dark_oak_leaves: FOLIAGE, mangrove_leaves: [146, 198, 72],
  spruce_leaves: [97, 153, 97], birch_leaves: [128, 167, 85], vine: FOLIAGE, moss_block: [255, 255, 255],
};

const SUFFIXES = ['_side_overlay', '_overlay', '_top', '_bottom', '_side', '_front', '_back', '_end', '_inner', '_open', '_on', '_lit'];

/** The block names to choose from: one per block, whatever faces it has (e.g. oak_log + oak_log_top). */
export function blockNames(tex: Map<string, Texture>): string[] {
  const names = new Set<string>();
  for (const n of tex.keys()) {
    if (n.startsWith('destroy_stage')) continue;
    // furnace_front_on → furnace_front → furnace
    let base = n;
    for (let suf = SUFFIXES.find((s) => base.endsWith(s) && base.length > s.length); suf; suf = SUFFIXES.find((s) => base.endsWith(s) && base.length > s.length)) {
      base = base.slice(0, -suf.length);
    }
    names.add(base);
  }
  return [...names].filter((n) => faceTexture(tex, n, 'front')).sort();
}

/** "oak_log" → "Oak log" */
export const prettyName = (n: string) => n.charAt(0).toUpperCase() + n.slice(1).replace(/_/g, ' ');

/** The texture name for one face of a block, or undefined if there is none. */
export function faceTexture(tex: Map<string, Texture>, name: string, face: Face): string | undefined {
  const first = (...c: string[]) => c.find((n) => tex.has(n));
  const side = first(`${name}_side`, name, `${name}_front`, `${name}_top`);
  if (face === 'top') return first(`${name}_top`, `${name}_end`, name, side ?? '');
  if (face === 'bottom') {
    if (['grass_block', 'podzol', 'mycelium', 'dirt_path'].includes(name)) return first('dirt');
    if (['crimson_nylium', 'warped_nylium'].includes(name)) return first('netherrack');
    return first(`${name}_bottom`, `${name}_top`, `${name}_end`, name, side ?? '');
  }
  if (face === 'front') return first(`${name}_front`, side ?? '');
  return side;
}

/** One pixel (RGBA) of a texture at (u, v) in 0..1, tinted and with its overlay if it has them. */
const sample = (tex: Map<string, Texture>, name: string, u: number, v: number): number[] => {
  const read = (n: string) => {
    const t = tex.get(n)!;
    const x = Math.min(t.w - 1, Math.floor(u * t.w)), y = Math.min(t.h - 1, Math.floor(v * t.h));
    const i = (y * t.w + x) * 4;
    const tint = TINT[n];
    const c = [t.data[i], t.data[i + 1], t.data[i + 2], t.data[i + 3]];
    return tint ? [c[0] * tint[0] / 255, c[1] * tint[1] / 255, c[2] * tint[2] / 255, c[3]] : c;
  };
  let c = read(name);
  const over = `${name}_overlay`;
  if (tex.has(over)) {
    const o = read(over);
    const a = o[3] / 255;
    c = [c[0] + (o[0] - c[0]) * a, c[1] + (o[1] - c[1]) * a, c[2] + (o[2] - c[2]) * a, Math.max(c[3], o[3])];
  }
  return c;
};

/** The average colour of a texture's solid pixels (to fill see-through parts of glass, leaves...). */
const average = (t: Texture): number[] => {
  const s = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < t.data.length; i += 4) {
    if (t.data[i + 3] < 128) continue;
    s[0] += t.data[i]; s[1] += t.data[i + 1]; s[2] += t.data[i + 2]; n++;
  }
  return n ? s.map((v) => v / n) : [40, 40, 40];
};

const FACES: Face[] = ['top', 'bottom', 'right', 'front', 'left', 'back'];

/**
 * A classic-arm skin (64 × 64 RGBA) dressed as `name`: each body part is a little block with the
 * block's side, top, bottom and front textures on the matching faces. See-through pixels are
 * filled with a dark shade, since the base layer of a skin must be solid.
 */
export function textureSkin(tex: Map<string, Texture>, name: string, opts: { eyes?: boolean } = {}): Uint8ClampedArray {
  const px = new Uint8ClampedArray(64 * 64 * 4);
  const boxes: Box[] = [B.head, B.body, B.rightArm, B.leftArm, B.rightLeg, B.leftLeg];
  for (const b of boxes) {
    for (const f of FACES) {
      const tn = faceTexture(tex, name, f);
      if (!tn) continue;
      const fill = average(tex.get(tn)!).map((v) => v * 0.45);
      const [fx, fy, w, h] = faceRect(b, f);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const c = sample(tex, tn, (x + 0.5) / w, (y + 0.5) / h);
          const a = c[3] / 255;
          const i = ((fy + y) * 64 + fx + x) * 4;
          px[i] = c[0] * a + fill[0] * (1 - a);
          px[i + 1] = c[1] * a + fill[1] * (1 - a);
          px[i + 2] = c[2] * a + fill[2] * (1 - a);
          px[i + 3] = 255;
        }
      }
    }
  }
  if (opts.eyes) {
    // peeking eyes on the face: white with the pupils looking in, in a dark gap
    const [fx, fy] = faceRect(B.head, 'front');
    const set = (x: number, y: number, c: number[]) => { const i = ((fy + y) * 64 + fx + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
    for (const x of [1, 2, 5, 6]) { set(x, 3, [20, 18, 22]); set(x, 5, [20, 18, 22]); }
    set(1, 4, [240, 240, 240]); set(2, 4, [24, 24, 28]); set(5, 4, [24, 24, 28]); set(6, 4, [240, 240, 240]);
  }
  return px;
}

/** The front texture of a block as a small data URL, for the picker. */
export function textureThumb(tex: Map<string, Texture>, name: string): string {
  const tn = faceTexture(tex, name, 'front');
  const t = tn ? tex.get(tn) : undefined;
  if (!t) return '';
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const s = sample(tex, tn!, (x + 0.5) / 16, (y + 0.5) / 16);
    img.data.set([s[0], s[1], s[2], s[3]], (y * 16 + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}
