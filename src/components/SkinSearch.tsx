import React, { useState } from 'react';
import { Search, Loader2, PencilLine, ImagePlus, X } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { loadImage, searchSkin, type SkinResult } from '../lib/skin';

const RECENT_KEY = 'skinify:recentSearches';
const MAX_RECENT = 8;

const readRecent = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
};

/** The player's face (base layer + hat layer) cropped from the skin sheet. */
const Face: React.FC<{ src: string; size: number }> = ({ src, size }) => (
  <div
    className="pixel-canvas shrink-0 rounded-md"
    style={{
      width: size,
      height: size,
      backgroundImage: `url(${src}), url(${src})`,
      backgroundSize: `${size * 8}px ${size * 8}px`,
      backgroundPosition: `-${size * 5}px -${size}px, -${size}px -${size}px`,
      imageRendering: 'pixelated',
    }}
  />
);

const SkinSearch: React.FC = () => {
  const { loadSkin, setReferences, setCheckOpen } = useSkin();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<SkinResult | null>(null);
  const [recent, setRecent] = useState<string[]>(readRecent);
  const [notice, setNotice] = useState('');

  const remember = (q: string) => {
    const next = [q, ...recent.filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, MAX_RECENT);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };

  const forget = (q: string) => {
    const next = recent.filter((r) => r !== q);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };

  const run = async (q: string) => {
    setQuery(q);
    setStatus('loading');
    setNotice('');
    setError('');
    try {
      const r = await searchSkin(q);
      setResult(r);
      setStatus('idle');
      remember(r.query);
    } catch (err) {
      setResult(null);
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Search failed.');
    }
  };

  const useInEditor = async () => {
    if (!result) return;
    loadSkin(await loadImage(result.dataUrl, false));
    setCheckOpen(true);
    setNotice(`Loaded ${result.query}'s skin into the editor. Undo to go back.`);
  };

  const addAsReference = () => {
    if (!result) return;
    setReferences((prev) => [...prev, {
      id: Math.random().toString(36).slice(2, 11),
      url: result.dataUrl,
      opacity: 0.5,
      visible: true,
      name: `${result.query} (skin)`,
      x: 0,
      y: 0,
      scale: 1,
      onTop: true,
    }]);
    setNotice(`Added ${result.query}'s skin as a reference overlay.`);
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <h3 className="hidden lg:flex text-sm font-semibold text-zinc-400 uppercase tracking-wider items-center gap-2">
        <Search size={16} /> Skin Search
      </h3>

      <form
        className="flex gap-2"
        onSubmit={(e) => { e.preventDefault(); if (query.trim()) run(query); }}
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Player name or UUID"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          aria-label="Minecraft player name or UUID"
          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 focus:border-blue-500 outline-none rounded-lg px-3 py-2 text-base lg:text-sm"
        />
        <button
          type="submit"
          disabled={status === 'loading' || !query.trim()}
          className="flex items-center justify-center w-11 lg:w-10 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white"
          aria-label="Search"
        >
          {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
        </button>
      </form>

      {status === 'error' && <p className="text-xs text-red-400">{error}</p>}

      {result && (
        <div className="bg-zinc-800/80 border border-zinc-700 rounded-lg p-3 space-y-3">
          <div className="flex items-center gap-3">
            <Face src={result.dataUrl} size={40} />
            <div className="min-w-0">
              <p className="font-semibold truncate">{result.query}</p>
              <p className="text-[10px] text-zinc-500">via {result.source}</p>
            </div>
          </div>
          <img
            src={result.dataUrl}
            alt={`${result.query}'s skin`}
            className="w-full max-w-[256px] mx-auto aspect-square rounded bg-zinc-950 border border-zinc-700"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={useInEditor} className="flex items-center justify-center gap-1.5 px-2 py-2.5 lg:py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
              <PencilLine size={14} /> Edit this skin
            </button>
            <button onClick={addAsReference} className="flex items-center justify-center gap-1.5 px-2 py-2.5 lg:py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-200 text-xs font-bold">
              <ImagePlus size={14} /> Use as reference
            </button>
          </div>
          {notice && <p className="text-[11px] text-emerald-400">{notice}</p>}
        </div>
      )}

      {recent.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] text-zinc-500 uppercase font-bold">Recent</p>
          <div className="flex flex-wrap gap-1.5">
            {recent.map((r) => (
              <span key={r} className="flex items-center bg-zinc-800 border border-zinc-700 rounded-full text-xs">
                <button onClick={() => run(r)} className="pl-3 pr-1 py-1.5 hover:text-white text-zinc-300">{r}</button>
                <button onClick={() => forget(r)} aria-label={`Remove ${r}`} className="pr-2 pl-1 py-1.5 text-zinc-500 hover:text-red-400">
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SkinSearch;
