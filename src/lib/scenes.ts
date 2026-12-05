import { hash, hex, mix, scale, type RGB } from './skinCore';

/** Backdrops for the 3D preview (and the GIF): small pixel-art pictures, drawn here. */
export const SCENES = {
  none: 'Plain',
  grass: 'Meadow',
  sunset: 'Sunset',
  night: 'Night',
  snow: 'Snow',
  desert: 'Desert',
  nether: 'Nether',
  end: 'The End',
  studio: 'Studio',
  green: 'Green screen',
} as const;
export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as SceneId[];

const W = 48, H = 60;

/** A picture of the scene, W × H pixels, as RGBA. */
export function paintScene(id: SceneId): Uint8ClampedArray<ArrayBuffer> {
  const px = new Uint8ClampedArray(W * H * 4);
  const set = (x: number, y: number, c: RGB) => {
    const i = (y * W + x) * 4;
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  };
  const sky = (top: RGB, bottom: RGB, y: number, until: number) => mix(top, bottom, Math.min(1, y / until));
  /** A blocky ground band: a top layer of `top` (with some notches), then `fill` below. */
  const ground = (x: number, y: number, line: number, top: RGB, fill: RGB, seed: number): RGB | null => {
    const h = line + (hash(x >> 2, seed) < 0.3 ? -1 : 0);
    if (y < h) return null;
    const v = 1 + (hash(x, y, seed) - 0.5) * 0.16;
    if (y - h < 2 + (hash(x, seed + 1) < 0.4 ? 1 : 0)) return scale(top, v);
    return scale(fill, v);
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let c: RGB;
      switch (id) {
        case 'grass': {
          const cloud = y >= 8 && y <= 10 && hash(x >> 3, (y >> 1) + 3) < 0.35 && (x >> 3) % 2 === 0;
          c = ground(x, y, 46, hex('#5fa83a'), hex('#866043'), 1) ?? (cloud ? hex('#f4f8ff') : sky(hex('#78a7ff'), hex('#c4dcff'), y, 46));
          break;
        }
        case 'sunset': {
          const sun = Math.hypot(x - 34, y - 38) < 6;
          const hill = ground(x, y, 44 + Math.round(Math.sin(x / 6) * 2), hex('#3a2a4a'), hex('#2a1e36'), 2);
          c = hill ?? (sun ? hex('#ffd27a') : sky(hex('#3a2a6a'), hex('#ff8a4a'), y, 44));
          break;
        }
        case 'night': {
          const star = hash(x, y, 5) < 0.025 && y < 40;
          const moon = Math.hypot(x - 12, y - 10) < 4;
          c = ground(x, y, 47, hex('#2a4a2a'), hex('#3a2e26'), 3) ?? (moon ? hex('#e8ecf4') : star ? hex('#ffffff') : sky(hex('#060a1e'), hex('#1e2a50'), y, 47));
          break;
        }
        case 'snow': {
          const flake = hash(x, y, 9) < 0.03;
          c = ground(x, y, 46, hex('#f4f8ff'), hex('#8a7a6a'), 4) ?? (flake ? hex('#ffffff') : sky(hex('#a8b8d0'), hex('#dfe6f0'), y, 46));
          break;
        }
        case 'desert': {
          const dune = ground(x, y, 44 + Math.round(Math.sin(x / 5 + 1) * 1.5), hex('#e8d49a'), hex('#d8c088'), 6);
          c = dune ?? sky(hex('#6aa0e8'), hex('#f0e0c0'), y, 44);
          break;
        }
        case 'nether': {
          const lava = y >= 52 ? (hash(x >> 1, y >> 1, 7) < 0.5 ? hex('#ff8a1a') : hex('#e85a10')) : null;
          const rock = ground(x, y, 46, hex('#7a2a2a'), hex('#5a1a1e'), 7);
          const glow = mix(hex('#1e0606'), hex('#5a1410'), y / H);
          c = lava ?? rock ?? (hash(x, y, 11) < 0.02 ? hex('#ffb040') : glow);
          break;
        }
        case 'end': {
          const star = hash(x, y, 13) < 0.03 && y < 44;
          c = ground(x, y, 46, hex('#e8e4a8'), hex('#cfca90'), 8) ?? (star ? hex('#e0c8ff') : sky(hex('#0a0614'), hex('#2a1a3a'), y, 46));
          break;
        }
        case 'studio':
          c = y > 44 ? scale(hex('#d8d8dc'), 1 - (y - 44) * 0.01) : sky(hex('#f4f4f6'), hex('#dcdce0'), y, 44);
          break;
        case 'green':
          c = hex('#00b140');
          break;
        default:
          c = hex('#18181b');
      }
      set(x, y, c);
    }
  }
  return px;
}

/** A canvas with the scene drawn on it (for a texture or a preview swatch). */
export const sceneCanvas = (id: SceneId): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  c.getContext('2d')!.putImageData(new ImageData(paintScene(id), W, H), 0, 0);
  return c;
};
