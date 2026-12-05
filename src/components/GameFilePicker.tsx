import React, { useState } from 'react';
import { FolderOpen } from 'lucide-react';
import { gameAssetStore, loadGameAssets } from '../lib/gameTextures';
import { useGameAssets } from '../lib/useGameAssets';

/** Pick the game .jar or a resource pack; shared by every panel that uses the game's textures. */
const GameFilePicker: React.FC = () => {
  const loaded = useGameAssets();
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setProgress('Opening…');
    try {
      gameAssetStore.set(await loadGameAssets(file, (d, t) => setProgress(`Reading textures… ${d} / ${t}`)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that file.');
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="space-y-1.5">
      {!loaded && (
        <p className="text-[10px] leading-snug text-zinc-500">
          Pick your Minecraft Java <span className="text-zinc-400">.jar</span> (in <span className="text-zinc-400">.minecraft/versions/&lt;version&gt;/</span>) or a resource pack <span className="text-zinc-400">.zip</span>.
          It's read here on your device and isn't uploaded anywhere.
        </p>
      )}
      <label className="flex items-center justify-center gap-2 w-full py-2 border border-dashed border-zinc-700 hover:border-zinc-500 rounded-md cursor-pointer text-[11px] text-zinc-300">
        <FolderOpen size={14} />
        {loaded ? `Loaded ${loaded.file} · choose another` : 'Choose the game .jar or a pack'}
        <input type="file" accept=".jar,.zip" className="hidden" onChange={pickFile} aria-label="Game .jar or resource pack" />
      </label>
      {progress && <p className="text-[11px] text-zinc-400" role="status">{progress}</p>}
      {error && <p className="text-[11px] text-red-400" role="alert">{error}</p>}
    </div>
  );
};

export default GameFilePicker;
