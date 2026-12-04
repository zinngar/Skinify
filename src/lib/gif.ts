/**
 * A small animated-GIF encoder: frames of RGBA pixels in, a looping GIF out.
 * All frames share one 256-colour palette built from the most common colours.
 */

/** Builds a palette (at most 256 colours) and an index for every pixel of every frame. */
const quantize = (frames: Uint8ClampedArray[]) => {
  // Count colours at 5 bits a channel
  const counts = new Map<number, number>();
  for (const f of frames) {
    for (let i = 0; i < f.length; i += 4) {
      const k = ((f[i] >> 3) << 10) | ((f[i + 1] >> 3) << 5) | (f[i + 2] >> 3);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  const keys = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 256).map(([k]) => k);
  const palette = keys.map((k) => [((k >> 10) & 31) * 8 + 4, ((k >> 5) & 31) * 8 + 4, (k & 31) * 8 + 4]);
  const exact = new Map(keys.map((k, i) => [k, i]));
  const nearest = new Map<number, number>();
  const lookup = (k: number) => {
    const hit = exact.get(k) ?? nearest.get(k);
    if (hit !== undefined) return hit;
    const r = ((k >> 10) & 31) * 8 + 4, g = ((k >> 5) & 31) * 8 + 4, b = (k & 31) * 8 + 4;
    let best = 0, bestD = Infinity;
    palette.forEach(([pr, pg, pb], i) => {
      const d = (pr - r) ** 2 * 2 + (pg - g) ** 2 * 4 + (pb - b) ** 2 * 3;
      if (d < bestD) { bestD = d; best = i; }
    });
    nearest.set(k, best);
    return best;
  };
  const indexed = frames.map((f) => {
    const out = new Uint8Array(f.length / 4);
    for (let i = 0, j = 0; i < f.length; i += 4, j++) out[j] = lookup(((f[i] >> 3) << 10) | ((f[i + 1] >> 3) << 5) | (f[i + 2] >> 3));
    return out;
  });
  while (palette.length < 256) palette.push([0, 0, 0]);
  return { palette, indexed };
};

/** GIF-flavoured LZW compression of one frame's indices (8-bit codes). */
const lzw = (pixels: Uint8Array): number[] => {
  const out: number[] = [];
  let cur = 0, bits = 0;
  const put = (code: number, size: number) => {
    cur |= code << bits;
    bits += size;
    while (bits >= 8) { out.push(cur & 255); cur >>>= 8; bits -= 8; }
  };
  const CLEAR = 256, END = 257;
  let size = 9, next = 258;
  let dict = new Map<number, number>();
  put(CLEAR, size);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const c = pixels[i];
    const key = (prefix << 8) | c;
    const found = dict.get(key);
    if (found !== undefined) { prefix = found; continue; }
    put(prefix, size);
    if (next < 4096) {
      dict.set(key, next++);
      if (next > 1 << size && size < 12) size++;
    } else {
      put(CLEAR, size);
      dict = new Map();
      size = 9;
      next = 258;
    }
    prefix = c;
  }
  put(prefix, size);
  put(END, size);
  if (bits > 0) out.push(cur & 255);
  return out;
};

/** Encodes frames (RGBA, width × height each) as a looping GIF; `delay` is per frame in 1/100 s. */
export const encodeGif = (frames: Uint8ClampedArray[], width: number, height: number, delay = 5): Blob => {
  const { palette, indexed } = quantize(frames);
  const bytes: number[] = [];
  const word = (n: number) => bytes.push(n & 255, (n >> 8) & 255);
  const text = (s: string) => { for (const ch of s) bytes.push(ch.charCodeAt(0)); };

  text('GIF89a');
  word(width); word(height);
  bytes.push(0xf7, 0, 0); // global colour table, 256 colours
  for (const [r, g, b] of palette) bytes.push(r, g, b);
  // Loop forever
  bytes.push(0x21, 0xff, 11); text('NETSCAPE2.0'); bytes.push(3, 1, 0, 0, 0);

  for (const px of indexed) {
    bytes.push(0x21, 0xf9, 4, 0x04); word(delay); bytes.push(0, 0); // graphic control: keep frame
    bytes.push(0x2c); word(0); word(0); word(width); word(height); bytes.push(0);
    bytes.push(8); // minimum code size
    const data = lzw(px);
    for (let i = 0; i < data.length; i += 255) {
      const chunk = data.slice(i, i + 255);
      bytes.push(chunk.length, ...chunk);
    }
    bytes.push(0);
  }
  bytes.push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
};
