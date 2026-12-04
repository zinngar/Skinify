/** Helpers for loading Minecraft skins (from files or the web) into a 64x64 canvas. */

const USERNAME_RE = /^[A-Za-z0-9_]{1,16}$/;
const UUID_RE = /^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$/;

export const isValidQuery = (q: string) => USERNAME_RE.test(q) || UUID_RE.test(q);

/**
 * Public skin services that serve PNGs with CORS headers, tried in order.
 * (Mojang's own API has no CORS headers, so browsers can't call it directly.)
 */
const PROVIDERS = [
  (q: string) => `https://mc-heads.net/skin/${encodeURIComponent(q)}`,
  (q: string) => `https://minotar.net/skin/${encodeURIComponent(q)}`,
];

export const loadImage = (src: string, crossOrigin = true) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });

/** Copy a 4-face limb strip mirrored, as Minecraft does for legacy 64x32 skins. */
const mirrorLimb = (ctx: CanvasRenderingContext2D, sx: number, sy: number, dx: number, dy: number) => {
  // [srcX, srcY, w, h, dstX, dstY] relative to the 16x16 limb block
  const faces: [number, number, number, number, number, number][] = [
    [4, 0, 4, 4, 4, 0],   // top
    [8, 0, 4, 4, 8, 0],   // bottom
    [0, 4, 4, 12, 8, 4],  // right -> left
    [4, 4, 4, 12, 4, 4],  // front
    [8, 4, 4, 12, 0, 4],  // left -> right
    [12, 4, 4, 12, 12, 4] // back
  ];
  for (const [fx, fy, w, h, tx, ty] of faces) {
    ctx.save();
    ctx.translate(dx + tx + w, dy + ty);
    ctx.scale(-1, 1);
    ctx.drawImage(ctx.canvas, sx + fx, sy + fy, w, h, 0, 0, w, h);
    ctx.restore();
  }
};

/**
 * Draw a skin image into a fresh 64x64 canvas. Legacy 64x32 skins get their
 * left arm/leg generated from the right ones instead of being stretched.
 */
export const normalizeSkin = (img: HTMLImageElement): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (img.width === img.height * 2) {
    ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, 64, 32);
    mirrorLimb(ctx, 0, 16, 16, 48);  // right leg -> left leg
    mirrorLimb(ctx, 40, 16, 32, 48); // right arm -> left arm
    // like the game: an old skin's hat area with no see-through pixels is a background, not a hat
    const hat = ctx.getImageData(32, 0, 32, 16);
    if (!hat.data.some((v, i) => i % 4 === 3 && v < 128)) ctx.clearRect(32, 0, 32, 16);
  } else {
    ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, 64, 64);
  }
  return canvas;
};

export interface SkinResult {
  query: string;
  dataUrl: string;
  source: string;
}

/** Look up a player's skin by username or UUID. Returns a normalized 64x64 PNG data URL. */
export async function searchSkin(rawQuery: string): Promise<SkinResult> {
  const query = rawQuery.trim();
  if (!isValidQuery(query)) {
    throw new Error('Enter a Minecraft username (up to 16 letters, numbers or _) or a UUID.');
  }
  let lastError: unknown;
  for (const provider of PROVIDERS) {
    const url = provider(query);
    try {
      const img = await loadImage(url);
      const canvas = normalizeSkin(img);
      return { query, dataUrl: canvas.toDataURL(), source: new URL(url).host };
    } catch (err) {
      lastError = err;
    }
  }
  console.warn('Skin search failed', lastError);
  throw new Error(`Couldn't load a skin for "${query}". Check the name and your connection.`);
}
