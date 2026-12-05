/**
 * Armour for the 3D preview only: helmet, chestplate, leggings and boots drawn onto the outer
 * layer of a copy of the skin, so you can see how a skin looks with armour on. The designs are
 * our own simple plate shapes in the usual armour materials.
 */
import { OVERLAY_BOXES as O, box, createPainter, hash, hex, makeRng, mix, scale, type Box, type Paint, type Px, type RGB } from './skinCore';
import type { ArmModel } from './armModel';

export const ARMOUR_MATERIALS = {
  leather: 'Leather',
  chain: 'Chain',
  iron: 'Iron',
  gold: 'Gold',
  diamond: 'Diamond',
  netherite: 'Netherite',
} as const;
export type ArmourMaterial = keyof typeof ARMOUR_MATERIALS;
export const ARMOUR_MATERIAL_IDS = Object.keys(ARMOUR_MATERIALS) as ArmourMaterial[];

export const ARMOUR_PIECES = { helmet: 'Helmet', chest: 'Chest', legs: 'Legs', boots: 'Boots' } as const;
export type ArmourPiece = keyof typeof ARMOUR_PIECES;
export const ARMOUR_PIECE_IDS = Object.keys(ARMOUR_PIECES) as ArmourPiece[];

export interface ArmourSet {
  material: ArmourMaterial;
  pieces: ArmourPiece[];
  /** Dye for leather armour. */
  dye: string;
  /** Use the game's own armour textures (loaded from the user's game file) when they're there. */
  game?: boolean;
}

/** The main colour of each material, used for swatches too. */
export const MATERIAL_COLORS: Record<ArmourMaterial, string> = {
  leather: '#8a5a32', chain: '#8c9096', iron: '#d4d8dc', gold: '#e8c040', diamond: '#4ad8d0', netherite: '#4a4044',
};

/** Paints the chosen armour over the outer layer of `skin` (64 × 64 RGBA) and returns the new texture. */
export function wearArmour(skin: Uint8ClampedArray, set: ArmourSet, model: ArmModel): Uint8ClampedArray {
  const px = new Uint8ClampedArray(skin);
  const paint = createPainter(px, makeRng(7));
  const base: RGB = set.material === 'leather' ? hex(set.dye) : hex(MATERIAL_COLORS[set.material]);
  const trim: RGB = set.material === 'netherite' ? hex('#2a2428') : set.material === 'gold' ? hex('#c89a20') : scale(base, 0.75);
  const arm = model === 'slim' ? 3 : 4;
  const sleeves: Box[] = [box(40, 32, arm, 12, 4), box(48, 48, arm, 12, 4)];
  const pants = [O.rightPants, O.leftPants];
  const has = (p: ArmourPiece) => set.pieces.includes(p);

  /** One armour pixel: plate metal, rings of chain, or stitched leather. */
  const mat = (b: Box, p: Px, c: RGB = base): Paint => {
    if (set.material === 'leather') return { c, m: 'leather' };
    if (set.material === 'chain') {
      const r = (p.x + (p.y >> 1)) % 2;
      return { c: r ? scale(c, 0.62) : c, m: 'metal' };
    }
    const glint = (set.material === 'diamond' || set.material === 'gold') && hash(p.x, p.y, b.u * 3 + b.v) < 0.06;
    return { c: glint ? mix(c, hex('#ffffff'), 0.5) : c, m: 'metal' };
  };
  const side = (p: Px) => p.face !== 'top' && p.face !== 'bottom';

  if (has('helmet')) {
    paint(O.hat, (p) => {
      if (p.face === 'bottom') return null;
      if (p.face === 'top') return mat(O.hat, p, p.x === 0 || p.x === 7 || p.y === 0 || p.y === 7 ? trim : base);
      if (p.face === 'front') {
        if (p.y <= 1) return mat(O.hat, p, p.y === 1 ? trim : base); // brow
        if ((p.x === 0 || p.x === 7) && p.y <= 5) return mat(O.hat, p); // cheek guards
        return null;
      }
      return p.y <= 5 ? mat(O.hat, p, p.y === 5 ? trim : base) : null;
    }, false);
  }
  if (has('chest')) {
    paint(O.jacket, (p) => {
      if (p.face === 'bottom') return null;
      if (p.face === 'top') return mat(O.jacket, p);
      if (p.y > 9) return null;
      if (p.face === 'front' && p.y === 0 && p.x >= 2 && p.x <= 5) return null; // neck opening
      if (p.face === 'front' && (p.x === 3 || p.x === 4) && p.y >= 2 && p.y <= 8) return mat(O.jacket, p, scale(base, 1.08)); // raised centre ridge
      return mat(O.jacket, p, p.y === 9 ? trim : base);
    }, false);
    for (const s of sleeves) paint(s, (p) => {
      if (p.face === 'bottom') return null;
      if (p.face === 'top') return mat(s, p);
      return p.y <= 3 ? mat(s, p, p.y === 3 ? trim : base) : null; // shoulder plates
    }, false);
  }
  if (has('legs')) {
    paint(O.jacket, (p) => (side(p) && p.y >= 10 ? mat(O.jacket, p, p.y === 10 ? trim : base) : null), false); // belt
    for (const l of pants) paint(l, (p) => {
      if (!side(p)) return p.face === 'top' ? mat(l, p) : null;
      if (has('boots') && p.y >= 9) return null;
      if (p.y <= 8) return mat(l, p, p.y === 5 && p.face === 'front' ? trim : base); // knee line
      return null;
    }, false);
  }
  if (has('boots')) {
    for (const l of pants) paint(l, (p) => {
      if (p.face === 'bottom') return mat(l, p, scale(trim, 0.8));
      if (!side(p)) return null;
      return p.y >= 9 ? mat(l, p, p.y === 9 ? trim : base) : null;
    }, false);
  }
  return px;
}
