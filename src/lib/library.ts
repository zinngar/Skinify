/** Recently generated and favorite skins (kept in the browser's localStorage) and share links. */
import type { ArmModel } from './armModel.ts';

export interface SavedSkin {
  id: string;
  /** PNG data URL of the 64x64 texture. */
  data: string;
  model: ArmModel;
  /** What the randomizer made ('knight', 'cow', ...), if it came from the randomizer. */
  kind?: string | null;
  /** A name the user gave it in the gallery. */
  name?: string;
}

export const RECENT_MAX = 12;
export const FAVORITES_MAX = 48;
const KEYS = { recent: 'skinify.recent', favorites: 'skinify.favorites' } as const;

export function loadSaved(list: keyof typeof KEYS): SavedSkin[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS[list]) ?? '[]');
    return Array.isArray(raw) ? raw.filter((s) => typeof s?.data === 'string' && s.data.startsWith('data:image/png')) : [];
  } catch {
    return [];
  }
}

export function storeSaved(list: keyof typeof KEYS, skins: SavedSkin[]) {
  try {
    localStorage.setItem(KEYS[list], JSON.stringify(skins));
  } catch {
    // storage full or blocked (private mode): the lists still work for this visit
  }
}

/** Put `skin` first, dropping an older copy of the same texture, and keep at most `max`. */
export const addTo = (list: SavedSkin[], skin: SavedSkin, max: number) =>
  [skin, ...list.filter((s) => s.data !== skin.data)].slice(0, max);

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// ---------------------------------------------------------------------------
// Share links: the PNG itself goes in the URL fragment, so nothing is uploaded anywhere.
// ---------------------------------------------------------------------------

const PNG_PREFIX = 'data:image/png;base64,';

export function shareUrl(data: string, model: ArmModel, base = window.location.href) {
  const url = new URL(base);
  const b64 = data.slice(PNG_PREFIX.length).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  url.hash = `skin=${b64}${model === 'slim' ? '&arms=slim' : ''}`;
  return url.toString();
}

/** The skin in a share link's fragment (`#skin=...&arms=slim`), if there is one. */
export function readShareHash(hash = window.location.hash): { data: string; model: ArmModel } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const b64 = params.get('skin');
  if (!b64 || !/^[A-Za-z0-9_-]+$/.test(b64)) return null;
  const std = b64.replace(/-/g, '+').replace(/_/g, '/');
  return { data: PNG_PREFIX + std + '='.repeat((4 - (std.length % 4)) % 4), model: params.get('arms') === 'slim' ? 'slim' : 'classic' };
}
