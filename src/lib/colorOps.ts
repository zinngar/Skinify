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

// ---------------------------------------------------------------------------
// Palettes from pictures, and recolouring a skin to a palette
// ---------------------------------------------------------------------------

const lum = ([r, g, b]: RGB) => 0.299 * r + 0.587 * g + 0.114 * b;
const dist2 = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** k-means on weighted colours: `k` centres, seeded spread out (each next seed is the colour farthest from the ones chosen). */
function kmeans(colors: { c: RGB; n: number }[], k: number, rounds = 12): { c: RGB; n: number }[] {
  if (!colors.length) return [];
  const sorted = [...colors].sort((a, b) => b.n - a.n);
  const centres: RGB[] = [sorted[0].c];
  while (centres.length < Math.min(k, colors.length)) {
    let best = sorted[0].c, bestD = -1;
    for (const { c, n } of sorted) {
      const d = Math.min(...centres.map((m) => dist2(m, c))) * Math.sqrt(n);
      if (d > bestD) { bestD = d; best = c; }
    }
    if (bestD <= 0) break;
    centres.push(best);
  }
  let groups = centres.map(() => ({ s: [0, 0, 0], n: 0 }));
  for (let r = 0; r < rounds; r++) {
    groups = centres.map(() => ({ s: [0, 0, 0], n: 0 }));
    for (const { c, n } of colors) {
      let bi = 0, bd = Infinity;
      centres.forEach((m, i) => { const d = dist2(m, c); if (d < bd) { bd = d; bi = i; } });
      const g = groups[bi];
      g.s[0] += c[0] * n; g.s[1] += c[1] * n; g.s[2] += c[2] * n; g.n += n;
    }
    groups.forEach((g, i) => { if (g.n) centres[i] = [g.s[0] / g.n, g.s[1] / g.n, g.s[2] / g.n]; });
  }
  return centres.map((c, i) => ({ c: c.map(Math.round) as RGB, n: groups[i].n })).filter((g) => g.n > 0);
}

/** The main colours of a picture (RGBA pixels), darkest first. */
export function paletteFromPixels(px: Uint8ClampedArray, count = 10): string[] {
  const counts = new Map<number, { c: RGB; n: number }>();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const key = ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3);
    const e = counts.get(key);
    if (e) e.n++;
    else counts.set(key, { c: [px[i], px[i + 1], px[i + 2]], n: 1 });
  }
  const groups = kmeans([...counts.values()], count);
  const total = groups.reduce((a, g) => a + g.n, 0);
  // leave out colours that hardly appear (blends along edges), unless that leaves too few
  const big = groups.filter((g) => g.n >= total * 0.02);
  return (big.length >= 3 ? big : groups).sort((a, b) => lum(a.c) - lum(b.c)).map((g) => toHex(g.c));
}

/**
 * Recolour a skin to a palette, keeping its shading: the skin's colours are grouped into as many
 * groups as the palette has colours, groups and palette colours are matched dark to dark and light
 * to light, and every pixel takes its group's new colour at its own brightness. With `keep`, pixels
 * near that colour (e.g. the skin tone) stay as they are.
 */
export function recolorToPalette(px: Uint8ClampedArray, palette: string[], keep?: RGB | null, mask?: Uint8Array | null): number {
  const pal = palette.map(fromHex).sort((a, b) => lum(a) - lum(b));
  if (!pal.length) return 0;
  const near = (c: RGB) => !!keep && Math.abs(c[0] - keep[0]) + Math.abs(c[1] - keep[1]) + Math.abs(c[2] - keep[2]) < 60;
  const counts = new Map<string, { c: RGB; n: number }>();
  for (let i = 0; i < px.length / 4; i++) {
    if (px[i * 4 + 3] === 0 || (mask && !mask[i])) continue;
    const c: RGB = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
    if (near(c)) continue;
    const key = c.join();
    const e = counts.get(key);
    if (e) e.n++;
    else counts.set(key, { c, n: 1 });
  }
  // Group the skin's colours into "real" colours: shades of one colour (same hue and strength,
  // lighter or darker) form one group, so shading and texture survive the recolour
  const chroma = (c: RGB) => { const l = lum(c); return [c[0] - l, c[1] - l, c[2] - l]; };
  const reps: { c: RGB; s: number[]; n: number }[] = [];
  for (const e of [...counts.values()].sort((a, b) => b.n - a.n)) {
    const ch = chroma(e.c);
    const r = reps.find((q) => {
      const qc = chroma(q.c);
      return Math.abs(qc[0] - ch[0]) + Math.abs(qc[1] - ch[1]) + Math.abs(qc[2] - ch[2]) < 45 && Math.abs(lum(q.c) - lum(e.c)) < 120;
    });
    if (r) { r.n += e.n; for (let k = 0; k < 3; k++) r.s[k] += e.c[k] * e.n; }
    else reps.push({ c: e.c, s: [e.c[0] * e.n, e.c[1] * e.n, e.c[2] * e.n], n: e.n });
  }
  const groups = reps
    .filter((r) => r.n >= 4)
    .map((r) => ({ c: [r.s[0] / r.n, r.s[1] / r.n, r.s[2] / r.n] as RGB, n: r.n }))
    .sort((a, b) => lum(a.c) - lum(b.c));
  if (!groups.length) return 0;
  // spread the groups over the palette by rank
  const target = groups.map((_, i) => pal[groups.length === 1 ? Math.floor(pal.length / 2) : Math.round((i * (pal.length - 1)) / (groups.length - 1))]);
  let changed = 0;
  for (let i = 0; i < px.length / 4; i++) {
    if (px[i * 4 + 3] === 0 || (mask && !mask[i])) continue;
    const c: RGB = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
    if (near(c)) continue;
    let gi = 0, bd = Infinity;
    groups.forEach((g, j) => { const d = dist2(g.c, c); if (d < bd) { bd = d; gi = j; } });
    const f = (lum(c) + 8) / (lum(groups[gi].c) + 8);
    const t = target[gi];
    for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.max(0, Math.min(255, Math.round(t[k] * f)));
    changed++;
  }
  return changed;
}
