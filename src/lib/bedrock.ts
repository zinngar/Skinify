/** Bedrock Edition skin packs (.mcpack): a zip with a manifest, a skins list, names and the PNGs. */
import { makeZip, type ZipEntry } from './zip.ts';

export interface PackSkin { name: string; png: Uint8Array; slim: boolean }

const uuid = () => crypto.randomUUID();
/** Keys in the language file can't contain spaces or dots. */
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'skin';

export function makeSkinPack(skins: PackSkin[], packName = 'Skin Studio skins'): Blob {
  const id = 'skinstudio_' + key(packName);
  const manifest = {
    format_version: 1,
    header: { name: packName, uuid: uuid(), version: [1, 0, 0] },
    modules: [{ type: 'skin_pack', uuid: uuid(), version: [1, 0, 0] }],
  };
  const entries: ZipEntry[] = [];
  const names: string[] = [];
  const list = skins.map((s, i) => {
    const loc = `${key(s.name)}_${i + 1}`;
    names.push(`skin.${id}.${loc}=${s.name.replace(/[\r\n]/g, ' ')}`);
    entries.push({ name: `skin_${i + 1}.png`, data: s.png });
    return { localization_name: loc, geometry: s.slim ? 'geometry.humanoid.customSlim' : 'geometry.humanoid.custom', texture: `skin_${i + 1}.png`, type: 'free' };
  });
  entries.unshift(
    { name: 'manifest.json', data: JSON.stringify(manifest, null, 2) },
    { name: 'skins.json', data: JSON.stringify({ skins: list, serialize_name: id, localization_name: id }, null, 2) },
    { name: 'texts/en_US.lang', data: [`skinpack.${id}=${packName}`, ...names].join('\n') + '\n' },
  );
  return makeZip(entries);
}
