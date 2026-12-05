import React, { useMemo, useState } from 'react';
import { ChevronDown, FolderOpen, Search } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { prettyName, textureSkin, textureThumb } from '../lib/gameTextures';
import { useGameAssets } from '../lib/useGameAssets';
import GameFilePicker from './GameFilePicker';

const SHOW = 120;

/**
 * Dress as a block using the game's real textures, read from the user's own copy of the game
 * (or a resource pack). The file is opened in the browser and never leaves the device.
 */
const GameTextures: React.FC = () => {
  const { openPixels } = useSkin();
  const [open, setOpen] = useState(false);
  const loaded = useGameAssets();
  const [query, setQuery] = useState('');
  const [eyes, setEyes] = useState(true);
  const [current, setCurrent] = useState<string | null>(null);

  const matches = useMemo(() => {
    if (!loaded) return [];
    const q = query.trim().toLowerCase().replace(/\s+/g, '_');
    return loaded.names.filter((n) => !q || n.includes(q));
  }, [loaded, query]);
  const thumbs = useMemo(
    () => (loaded ? Object.fromEntries(matches.slice(0, SHOW).map((n) => [n, textureThumb(loaded.blocks, n)])) : {}),
    [loaded, matches],
  );

  const use = (name: string, withEyes = eyes) => {
    if (!loaded) return;
    setCurrent(name);
    openPixels(textureSkin(loaded.blocks, name, { eyes: withEyes }));
  };

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/40">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Use the game's own textures" className="w-full flex items-center gap-2 px-2.5 py-2 text-[11px] font-bold text-zinc-300 hover:text-white">
        <FolderOpen size={14} className="text-amber-400" />
        Game textures
        {loaded && <span className="text-zinc-500 font-semibold">· {loaded.names.length} blocks</span>}
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-2.5 pb-2.5 space-y-2">
          <GameFilePicker />
          {loaded && (
            <>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-1.5 px-2 py-1 rounded-md bg-zinc-800 border border-zinc-700">
                  <Search size={12} className="text-zinc-500" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find a block (e.g. soul sand)"
                    aria-label="Find a block"
                    className="flex-1 min-w-0 bg-transparent outline-none text-base lg:text-[11px] text-zinc-200 placeholder:text-zinc-500"
                  />
                </div>
                <label className="flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
                  <input type="checkbox" checked={eyes} onChange={(e) => { setEyes(e.target.checked); if (current) use(current, e.target.checked); }} className="accent-amber-500" />
                  Eyes
                </label>
              </div>
              <div className="grid grid-cols-8 gap-1 max-h-48 overflow-y-auto" role="list" aria-label="Game blocks">
                {matches.slice(0, SHOW).map((n) => (
                  <button
                    key={n}
                    role="listitem"
                    onClick={() => use(n)}
                    title={prettyName(n)}
                    aria-label={prettyName(n)}
                    className={`aspect-square rounded border-2 overflow-hidden ${current === n ? 'border-amber-400' : 'border-transparent hover:border-zinc-500'}`}
                  >
                    <img src={thumbs[n]} alt="" className="w-full h-full" style={{ imageRendering: 'pixelated' }} />
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-zinc-500">
                {current ? <>Wearing <span className="text-zinc-300">{prettyName(current)}</span>. </> : null}
                {matches.length > SHOW ? `Showing ${SHOW} of ${matches.length}: search to find more.` : `${matches.length} found.`}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default GameTextures;
