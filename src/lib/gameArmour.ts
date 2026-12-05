/**
 * Armour from the game's own textures (loaded by the user from their copy of the game), for the
 * 3D preview. Armour pictures use the layout of the top half of a skin, so each piece is copied
 * onto the matching outer-layer box of a copy of the skin. The game draws the left arm and leg
 * as mirror images of the right ones, so those are mirrored here too.
 */
import { BASE_BOXES as B, FACES, OVERLAY_BOXES as O, faceRect, type Box, type Face } from './skinCore';
import { convertArms, type ArmModel } from './armModel';
import type { ArmourMaterial, ArmourSet } from './armour';
import type { Texture } from './gameTextures';

/** The game's name for each material's textures. */
const GAME_NAME: Record<ArmourMaterial, string> = {
  leather: 'leather', chain: 'chainmail', iron: 'iron', gold: 'gold', diamond: 'diamond', netherite: 'netherite',
};

/** True if the loaded textures include this material. */
export const hasGameArmour = (tex: Map<string, Texture> | undefined, m: ArmourMaterial) =>
  !!tex && (tex.has(`${GAME_NAME[m]}_layer_1`) || tex.has(`${GAME_NAME[m]}_layer_2`));

const MIRROR: Record<Face, Face> = { top: 'top', bottom: 'bottom', front: 'front', back: 'back', left: 'right', right: 'left' };
const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Paints the chosen armour, from the game's textures, over the outer layer of a copy of `skin`. */
export function wearGameArmour(skin: Uint8ClampedArray, set: ArmourSet, model: ArmModel, tex: Map<string, Texture>): Uint8ClampedArray {
  // drawn on an empty classic-arm layer first, then fitted to slim arms if needed
  const layer = new Uint8ClampedArray(64 * 64 * 4);
  const name = GAME_NAME[set.material];
  const dye = set.material === 'leather' ? hexRgb(set.dye) : null;

  /** Copies box `src` of armour picture `t` onto box `dst` of the layer (mirrored for the left side). */
  const copy = (t: Texture | undefined, src: Box, dst: Box, mirror: boolean, tint: number[] | null) => {
    if (!t) return;
    const s = t.w / 64; // resource packs can be higher resolution
    for (const f of FACES) {
      const [sx, sy, w, h] = faceRect(src, f);
      const [dx, dy] = faceRect(dst, mirror ? MIRROR[f] : f);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = sx + (mirror ? w - 1 - x : x);
          const i = (Math.floor((sy + y) * s) * t.w + Math.floor(u * s)) * 4;
          if (t.data[i + 3] < 128) continue;
          const o = ((dy + y) * 64 + dx + x) * 4;
          layer[o] = tint ? (t.data[i] * tint[0]) / 255 : t.data[i];
          layer[o + 1] = tint ? (t.data[i + 1] * tint[1]) / 255 : t.data[i + 1];
          layer[o + 2] = tint ? (t.data[i + 2] * tint[2]) / 255 : t.data[i + 2];
          layer[o + 3] = 255;
        }
      }
    }
  };
  /** A piece: the (dyed) picture, then the undyed overlay on top for leather. */
  const piece = (n: 1 | 2, src: Box, dst: Box, mirror = false) => {
    copy(tex.get(`${name}_layer_${n}`), src, dst, mirror, dye);
    if (dye) copy(tex.get(`${name}_layer_${n}_overlay`), src, dst, mirror, null);
  };
  const has = (p: ArmourSet['pieces'][number]) => set.pieces.includes(p);

  // leggings under the chestplate, boots over the leggings, as the game layers them
  if (has('legs')) {
    piece(2, B.body, O.jacket);
    piece(2, B.rightLeg, O.rightPants);
    piece(2, B.rightLeg, O.leftPants, true);
  }
  if (has('chest')) {
    piece(1, B.body, O.jacket);
    piece(1, B.rightArm, O.rightSleeve);
    piece(1, B.rightArm, O.leftSleeve, true);
  }
  if (has('boots')) {
    piece(1, B.rightLeg, O.rightPants);
    piece(1, B.rightLeg, O.leftPants, true);
  }
  if (has('helmet')) piece(1, B.head, O.hat);

  const fitted = model === 'slim' ? convertArms(layer, 'classic', 'slim') : layer;
  const out = new Uint8ClampedArray(skin);
  for (let i = 0; i < out.length; i += 4) {
    if (fitted[i + 3] === 0) continue;
    out[i] = fitted[i]; out[i + 1] = fitted[i + 1]; out[i + 2] = fitted[i + 2]; out[i + 3] = 255;
  }
  return out;
}
