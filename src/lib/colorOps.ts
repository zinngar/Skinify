/**
 * Whole-skin colour operations: the colours a skin uses, swapping one colour for another
 * (keeping its shading), and shifting hue, saturation and brightness. Each takes an optional
 * mask (see paintOps.editMask) so only the editable pixels change.
 */

export type RGB = [number, number, number];

export const toHex = ([r, g, b]: RGB) => '#' + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
export const fromHex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

export interface UsedColor { hex: string; rgb: RGB; count: number }

/**
 * The colours on a skin, most used first. Near-identical shades (within `merge` per channel,
 * e.g. the noise on a shaded shirt) count as one colour, shown as the most common of them.
 */
export function usedColors(px: Uint8ClampedArray, mask?: Uint8Array | null, merge = 0): UsedColor[] {
  const counts = new Map<number, number>();
  for (let i = 0; i < 64 * 64; i++) {
    if (px[i * 4 + 3] === 0 || (mask && !mask[i])) continue;
    const key = (px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const all: UsedColor[] = [...counts].map(([k, count]) => ({ rgb: [k >> 16, (k >> 8) & 255, k & 255] as RGB, hex: '', count }))
    .sort((a, b) => b.count - a.count);
  const out: UsedColor[] = [];
  for (const c of all) {
    const near = merge > 0 && out.find((o) => Math.max(...o.rgb.map((v, j) => Math.abs(v - c.rgb[j]))) <= merge);
    if (near) near.count += c.count;
    else out.push({ ...c, hex: toHex(c.rgb) });
  }
  return out.sort((a, b) => b.count - a.count);
}

/**
 * Swap `from` for `to` on every pixel within `tolerance` (largest channel difference) of it.
 * Shades of `from` become the same shades of `to`, so shading survives the swap.
 * Returns the number of pixels changed.
 */
export function replaceColor(px: Uint8ClampedArray, from: RGB, to: RGB, tolerance: number, mask?: Uint8Array | null): number {
  let n = 0;
  for (let i = 0; i < 64 * 64; i++) {
    const j = i * 4;
    if (px[j + 3] === 0 || (mask && !mask[i])) continue;
    const d = [px[j] - from[0], px[j + 1] - from[1], px[j + 2] - from[2]];
    if (Math.max(...d.map(Math.abs)) > tolerance) continue;
    for (let c = 0; c < 3; c++) px[j + c] = clamp(to[c] + d[c]);
    n++;
  }
  return n;
}

const rgbToHsl = ([r, g, b]: RGB): [number, number, number] => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};
const hslToRgb = (h: number, s: number, l: number): RGB => {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [clamp(f(0) * 255), clamp(f(8) * 255), clamp(f(4) * 255)];
};

/**
 * Shift hue (degrees), and saturation and brightness (-100..100, percent toward none/full)
 * of every editable pixel.
 */
export function adjustColors(px: Uint8ClampedArray, hue: number, sat: number, light: number, mask?: Uint8Array | null) {
  for (let i = 0; i < 64 * 64; i++) {
    const j = i * 4;
    if (px[j + 3] === 0 || (mask && !mask[i])) continue;
    let [h, s, l] = rgbToHsl([px[j], px[j + 1], px[j + 2]]);
    h = (h + hue + 360) % 360;
    // greys have no hue to strengthen, so more saturation leaves them grey
    if (s > 0.03 || sat < 0) s = sat >= 0 ? s + (1 - s) * (sat / 100) : s * (1 + sat / 100);
    l = light >= 0 ? l + (1 - l) * (light / 100) : l * (1 + light / 100);
    const [r, g, b] = hslToRgb(h, s, l);
    px[j] = r; px[j + 1] = g; px[j + 2] = b;
  }
}
