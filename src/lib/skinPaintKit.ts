/** Small painting helpers shared by the costume modules (pop culture, holidays, sports). */
import {
  OVERLAY_BOXES as O, faceRect, hex, hsl, mottle, pick, pickDistinct, randInt, scale,
  type Box, type BoxPainter, type Paint, type Px, type RGB, type Rng,
} from './skinCore.ts';

export const H = (...c: string[]) => c.map(hex);
export const BRIGHT = H('#c8202a', '#2050c0', '#1f8a3a', '#6a2aa8', '#e07020', '#1aa0a0', '#d0b020', '#1d1d22');
export const DARK = H('#1d1d22', '#2a1f3a', '#1f2e22', '#3a1418', '#22252c', '#2a2440');
export const randomHue = (rng: Rng, s: number, l: number) => hsl(randInt(rng, 0, 359), s, l);
export const distinct = (rng: Rng, list: RGB[], avoid: RGB[], min = 100) => pickDistinct(() => pick(rng, list), avoid, min);

/** Texture coordinates of a pixel of a box face. */
export const at = (b: Box, p: Px): [number, number] => {
  const [fx, fy] = faceRect(b, p.face);
  return [fx + p.x, fy + p.y];
};
export const cloth = (c: RGB): Paint => ({ c, m: 'cloth' });
export const metal = (c: RGB): Paint => ({ c, m: 'metal' });
export const leather = (c: RGB): Paint => ({ c, m: 'leather' });
export const flat = (c: RGB): Paint => ({ c, m: 'flat' });
export const isSide = (p: Px) => p.face !== 'top' && p.face !== 'bottom';
/** Mirror an 8-wide x so 0..3 reads the same on both halves. */
export const mx = (x: number) => (x <= 3 ? x : 7 - x);
export const LEATHER = hex('#5a3a22');
export const BOOT = hex('#1d1a18');

/** 3x5 digits for jersey numbers. */
const DIGITS = ['###,#.#,#.#,#.#,###', '.#.,##.,.#.,.#.,###', '###,..#,###,#..,###', '###,..#,.##,..#,###', '#.#,#.#,###,..#,..#',
  '###,#..,###,..#,###', '###,#..,###,#.#,###', '###,..#,.#.,.#.,.#.', '###,#.#,###,#.#,###', '###,#.#,###,..#,###'].map((d) => d.split(','));
/** Whether (x, y) on an 8-wide face is part of the number `n` drawn from row `top`. */
export const numberAt = (n: number, x: number, y: number, top: number) => {
  const s = String(n);
  const left = s.length === 1 ? 2 : 1;
  const r = y - top;
  if (r < 0 || r > 4) return false;
  const dx = x - left;
  if (s.length === 1) return dx >= 0 && dx <= 2 && DIGITS[+s][r][dx] === '#';
  // two digits squeezed into 6 columns
  if (dx >= 0 && dx <= 2) return DIGITS[+s[0]][r][dx] === '#';
  if (dx >= 3 && dx <= 5) return DIGITS[+s[1]][r][dx - 3] === '#';
  return false;
};

/** Helpers that need the painter and the skin's seed. */
export function paintKit(paint: BoxPainter, sd: number) {
  const mot = (b: Box, p: Px, col: RGB, spread = 0.06): Paint => {
    const [x, y] = at(b, p);
    return cloth(mottle(col, x, y, sd, spread));
  };
  const plaid = (b: Box, p: Px, col: RGB): Paint => {
    const [x, y] = at(b, p);
    return cloth((x & 3) === 0 || (y & 3) === 0 ? scale(col, 0.62) : col);
  };
  /** A hat painted on the overlay: crown rows 0..crown on every side face, a brim row below it. */
  const hat = (col: RGB, crown: number, brim: RGB | null, front?: (p: Px) => Paint | null) =>
    paint(O.hat, (p) => {
      if (p.face === 'bottom') return null;
      if (p.face === 'top') return cloth(col);
      if (p.face === 'front' && front) { const f = front(p); if (f) return f; }
      if (p.y <= crown) return cloth(col);
      if (brim && p.y === crown + 1) return cloth(brim);
      return null;
    }, false);
  const coatTails = (col: RGB, rows: number) => {
    for (const o of [O.rightPants, O.leftPants]) paint(o, (p) => (isSide(p) && p.y <= rows ? cloth(col) : null), false);
  };
  return { mot, plaid, hat, coatTails };
}
