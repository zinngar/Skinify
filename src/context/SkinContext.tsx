import { createContext, useContext, useState, useRef, useCallback, useEffect, useMemo } from 'react';
import type { FC, ReactNode, RefObject } from 'react';
import type { GenderChoice, RerollPart, SkinSpec, Theme } from '../lib/randomSkin';
import type { MixPart } from '../lib/mixSkin';
import type { AddonId } from '../lib/addons';
import { editMask, type BodyPart, type LayerTarget, type PatternId, type Rect, type StampId, type ToolId } from '../lib/paintOps';
import { convertArms, detectArmModel, type ArmModel } from '../lib/armModel';
import { FAVORITES_MAX, RECENT_MAX, addTo, loadSaved, newId, readShareHash, storeSaved, type SavedSkin } from '../lib/library';
import { loadImage } from '../lib/skin';
import type { ArmourSet } from '../lib/armour';

/** The skin generators are big, so they load on first use (and in the background after start-up). */
type Generator = typeof import('../lib/generator');
let generator: Promise<Generator> | null = null;
const loadGenerator = () => (generator ??= import('../lib/generator'));

/** One undo step: the texture and the arm model it was made for. */
type Snapshot = { d: string; m: ArmModel };

export interface ReferenceItem {
  id: string;
  url: string;
  opacity: number;
  visible: boolean;
  name: string;
  x: number;
  y: number;
  scale: number;
  /** Drawn over the skin (for tracing) rather than behind it. */
  onTop?: boolean;
}

interface SkinContextType {
  skinData: string;
  setSkinData: (data: string) => void;
  brushColor: string;
  setBrushColor: (color: string) => void;
  tool: ToolId;
  setTool: (tool: ToolId) => void;
  /** Paint the matching pixel on the other side of the body too. */
  mirror: boolean;
  setMirror: (mirror: boolean) => void;
  /** Show the skin check (opened after an import). */
  checkOpen: boolean;
  setCheckOpen: (open: boolean) => void;
  /** The gradient tool's end colour (also the pattern fill's second colour). */
  brushColor2: string;
  setBrushColor2: (color: string) => void;
  /** The stamp tool's shape and the pattern fill's pattern. */
  /** Select tool: the selected area, and whether dragging it copies instead of moving. */
  selection: Rect | null;
  setSelection: (r: Rect | null) => void;
  selectCopy: boolean;
  setSelectCopy: (c: boolean) => void;
  /** Text tool: what it writes. */
  text: string;
  setText: (t: string) => void;
  stamp: StampId;
  setStamp: (id: StampId) => void;
  pattern: PatternId;
  setPattern: (id: PatternId) => void;
  /** Which layer the brush paints, and body parts it must not touch. */
  layer: LayerTarget;
  setLayer: (layer: LayerTarget) => void;
  protectedParts: BodyPart[];
  toggleProtected: (part: BodyPart) => void;
  /** Pixels the brush may change, or null for all (from layer and protectedParts). */
  paintMask: Uint8Array | null;
  brushSize: number;
  setBrushSize: (size: number) => void;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  undo: () => void;
  /** Every saved step, oldest first (undone steps after `at`), as PNG data URLs. */
  timeline: { steps: string[]; at: number };
  /** Go straight to step `i` of the timeline (the steps after it can still be redone). */
  jumpTo: (i: number) => void;
  redo: () => void;
  saveHistory: () => void;
  clearCanvas: () => void;
  /** Replace the skin (undoable). Without `model`, slim arms are detected from the image. */
  loadSkin: (source: CanvasImageSource, model?: ArmModel) => void;
  armModel: ArmModel;
  /** Switch between classic and slim arms, converting the current texture to fit. */
  setArmModel: (model: ArmModel) => void;
  recent: SavedSkin[];
  favorites: SavedSkin[];
  isFavorite: boolean;
  /** The cape shown on the 3D preview (a 64 × 32 PNG data URL), or null for none. */
  cape: string | null;
  setCape: (cape: string | null) => void;
  /** What the cape image is worn as on the 3D preview. */
  /** A skin set aside to compare the current one with. */
  pinned: { data: string; model: ArmModel } | null;
  setPinned: (p: { data: string; model: ArmModel } | null) => void;
  /** Armour shown on the 3D preview only (never saved into the skin), or null. */
  armour: ArmourSet | null;
  setArmour: (a: ArmourSet | null) => void;
  capeWear: 'cape' | 'elytra';
  setCapeWear: (w: 'cape' | 'elytra') => void;
  toggleFavorite: () => void;
  removeFavorite: (id: string) => void;
  renameFavorite: (id: string, name: string) => void;
  openSaved: (skin: SavedSkin) => void;
  randomSpec: SkinSpec | null;
  wildColors: boolean;
  setWildColors: (wild: boolean) => void;
  gender: GenderChoice;
  setGender: (gender: GenderChoice) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  locks: RerollPart[];
  toggleLock: (part: RerollPart) => void;
  randomize: (part?: RerollPart) => Promise<void>;
  /** "Match my build": a block disguise in one colour (hex). */
  camoFromColor: (color: string) => Promise<void>;
  /** A block disguise of the block with this id (see blockList.ts). */
  camoBlock: (id: string) => Promise<void>;
  /** Open a skin made outside the generator (classic arms), e.g. from the game's textures. */
  openPixels: (pixels: Uint8ClampedArray) => void;
  randomMode: RandomMode;
  setRandomMode: (mode: RandomMode) => void;
  /** Paint an accessory onto the current skin, in `color` (hex) or a fitting random color. */
  addAddon: (id: AddonId, color?: string) => Promise<void>;
  /** Add-ons painted so far, with the pixels each one changed (see addonsOnSkin). */
  addonHistory: AddonEntry[];
  /** Take an add-on off again: its pixels go back to what was under them, unless painted over since. */
  removeAddon: (key: number) => void;
  mixThemes: Record<MixPart, Theme>;
  setMixTheme: (part: MixPart, theme: Theme) => void;
  mixLocks: MixPart[];
  toggleMixLock: (part: MixPart) => void;
  mixKinds: Record<MixPart, string | null>;
  mix: (part?: MixPart) => Promise<void>;
  /** Give new people in a mix the skin tone of the kept parts. */
  matchTone: boolean;
  setMatchTone: (match: boolean) => void;
  /** Keep the head on the canvas and roll a new body, arms and legs. */
  keepHeadRollRest: () => Promise<void>;
  /** Open the skin of the day for `day` ("YYYY-MM-DD"). */
  openDaily: (day: string) => Promise<void>;
  resetCameraCount: number;
  resetCamera: () => void;
  references: ReferenceItem[];
  setReferences: React.Dispatch<React.SetStateAction<ReferenceItem[]>>;
  /** The reference being dragged into place on the canvas (dragging moves it instead of painting). */
  movingRef: string | null;
  setMovingRef: (id: string | null) => void;
  templateVisible: boolean;
  setTemplateVisible: (visible: boolean) => void;
  templateOpacity: number;
  setTemplateOpacity: (opacity: number) => void;
}

export type RandomMode = 'whole' | 'mix' | 'addons';

export interface AddonEntry { key: number; id: AddonId; before: Uint8ClampedArray; after: Uint8ClampedArray }

const SkinContext = createContext<SkinContextType | undefined>(undefined);

export const SkinProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [skinData, setSkinData] = useState<string>('');
  const [brushColor, setBrushColor] = useState<string>('#ffffff');
  const [tool, setTool] = useState<ToolId>('brush');
  const [mirror, setMirror] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const [addonHistory, setAddonHistory] = useState<AddonEntry[]>([]);
  const [brushColor2, setBrushColor2] = useState('#1d1d22');
  const [selection, setSelection] = useState<Rect | null>(null);
  const [selectCopy, setSelectCopy] = useState(false);
  const [text, setText] = useState('HELLO');
  const [stamp, setStamp] = useState<StampId>('star');
  const [pattern, setPattern] = useState<PatternId>('stripes');
  const [layer, setLayer] = useState<LayerTarget>('both');
  const [protectedParts, setProtectedParts] = useState<BodyPart[]>([]);
  const toggleProtected = useCallback((part: BodyPart) => {
    setProtectedParts((l) => (l.includes(part) ? l.filter((p) => p !== part) : [...l, part]));
  }, []);
  const paintMask = useMemo(() => editMask(layer, protectedParts), [layer, protectedParts]);
  const [brushSize, setBrushSize] = useState<number>(1);
  const [resetCameraCount, setResetCameraCount] = useState(0);
  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const [movingRef, setMovingRef] = useState<string | null>(null);
  const [templateVisible, setTemplateVisible] = useState(false);
  const [templateOpacity, setTemplateOpacity] = useState(0.5);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<Snapshot[]>([]);
  const redoRef = useRef<Snapshot[]>([]);
  const [timeline, setTimeline] = useState<{ steps: string[]; at: number }>({ steps: [], at: -1 });
  const syncTimeline = useCallback(() => {
    const steps = [...historyRef.current, ...[...redoRef.current].reverse()].map((s) => s.d);
    setTimeline({ steps, at: historyRef.current.length - 1 });
  }, []);
  const [armModel, setArmModelState] = useState<ArmModel>('classic');
  const armModelRef = useRef<ArmModel>('classic');
  const applyModel = (m: ArmModel) => { armModelRef.current = m; setArmModelState(m); };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas && !skinData) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = 64;
        canvas.height = 64;
        ctx.clearRect(0, 0, 64, 64);
        const initialData = canvas.toDataURL();
        setSkinData(initialData);
        historyRef.current = [{ d: initialData, m: armModelRef.current }];
        syncTimeline();
      }
    }
  }, [skinData, syncTimeline]);

  const saveHistory = useCallback(() => {
    if (canvasRef.current) {
      const d = canvasRef.current.toDataURL();
      const m = armModelRef.current;
      const last = historyRef.current[historyRef.current.length - 1];
      if (!last || d !== last.d || m !== last.m) {
        historyRef.current.push({ d, m });
        if (historyRef.current.length > 50) historyRef.current.shift();
        redoRef.current = [];
        setSkinData(d);
        syncTimeline();
      }
    }
  }, [syncTimeline]);

  const restore = useCallback((snap: Snapshot) => {
    applyModel(snap.m);
    const img = new Image();
    img.onload = () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, 64, 64);
        ctx.drawImage(img, 0, 0);
      }
      setSkinData(snap.d);
    };
    img.src = snap.d;
  }, []);

  const undo = useCallback(() => {
    if (historyRef.current.length > 1) {
      redoRef.current.push(historyRef.current.pop()!);
      restore(historyRef.current[historyRef.current.length - 1]);
      syncTimeline();
    }
  }, [restore, syncTimeline]);

  const redo = useCallback(() => {
    if (redoRef.current.length > 0) {
      const next = redoRef.current.pop()!;
      historyRef.current.push(next);
      restore(next);
      syncTimeline();
    }
  }, [restore, syncTimeline]);

  const jumpTo = useCallback((i: number) => {
    const all = [...historyRef.current, ...[...redoRef.current].reverse()];
    if (i < 0 || i >= all.length || i === historyRef.current.length - 1) return;
    historyRef.current = all.slice(0, i + 1);
    redoRef.current = all.slice(i + 1).reverse();
    restore(all[i]);
    syncTimeline();
  }, [restore, syncTimeline]);

  // Ctrl/⌘ + Z undoes, Ctrl/⌘ + Shift + Z or Ctrl + Y redoes (not while typing in a field)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, 64, 64);
        saveHistory();
      }
    }
  }, [saveHistory]);

  /** Replace the whole skin with a 64x64 image (undoable). */
  const loadSkin = useCallback((source: CanvasImageSource, model?: ArmModel) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 64, 64);
    ctx.drawImage(source, 0, 0, 64, 64);
    applyModel(model ?? detectArmModel(ctx.getImageData(0, 0, 64, 64).data));
    saveHistory();
  }, [saveHistory]);

  /** Put generated RGBA pixels on the canvas (undoable). */
  const loadPixels = useCallback((pixels: Uint8ClampedArray, model: ArmModel) => {
    const tmp = document.createElement('canvas');
    tmp.width = 64;
    tmp.height = 64;
    tmp.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels), 64, 64), 0, 0);
    loadSkin(tmp, model);
  }, [loadSkin]);

  const setArmModel = useCallback((model: ArmModel) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || model === armModelRef.current) return;
    const px = convertArms(ctx.getImageData(0, 0, 64, 64).data, armModelRef.current, model);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(px), 64, 64), 0, 0);
    applyModel(model);
    saveHistory();
  }, [saveHistory]);

  // Recent random skins and favorites, kept in the browser
  const [recent, setRecent] = useState<SavedSkin[]>(() => loadSaved('recent'));
  const [favorites, setFavorites] = useState<SavedSkin[]>(() => loadSaved('favorites'));
  useEffect(() => storeSaved('recent', recent), [recent]);
  useEffect(() => storeSaved('favorites', favorites), [favorites]);
  const kindRef = useRef<string | null>(null);
  const remember = useCallback((kind: string | null) => {
    kindRef.current = kind;
    const data = canvasRef.current?.toDataURL();
    if (data) setRecent((r) => addTo(r, { id: newId(), data, model: armModelRef.current, kind }, RECENT_MAX));
  }, []);
  const isFavorite = favorites.some((f) => f.data === skinData);
  const [cape, setCape] = useState<string | null>(null);
  const [capeWear, setCapeWear] = useState<'cape' | 'elytra'>('cape');
  const [armour, setArmour] = useState<ArmourSet | null>(null);
  const [pinned, setPinned] = useState<{ data: string; model: ArmModel } | null>(null);
  const toggleFavorite = useCallback(() => {
    const data = canvasRef.current?.toDataURL();
    if (!data) return;
    setFavorites((f) => (f.some((s) => s.data === data)
      ? f.filter((s) => s.data !== data)
      : addTo(f, { id: newId(), data, model: armModelRef.current, kind: kindRef.current }, FAVORITES_MAX)));
  }, []);
  const removeFavorite = useCallback((id: string) => setFavorites((f) => f.filter((s) => s.id !== id)), []);
  const renameFavorite = useCallback((id: string, name: string) =>
    setFavorites((f) => f.map((s) => (s.id === id ? { ...s, name: name.trim().slice(0, 40) || undefined } : s))), []);

  const [randomSpec, setRandomSpec] = useState<SkinSpec | null>(null);
  const [wildColors, setWildColors] = useState(false);
  const [gender, setGender] = useState<GenderChoice>('any');
  const [theme, setThemeState] = useState<Theme>('human');
  const [locks, setLocks] = useState<RerollPart[]>([]);
  const [randomMode, setRandomMode] = useState<RandomMode>('whole');
  const [mixThemes, setMixThemes] = useState<Record<MixPart, Theme>>({ head: 'any', body: 'any', arms: 'any', legs: 'any', feet: 'any' });
  const [mixLocks, setMixLocks] = useState<MixPart[]>([]);
  const [mixKinds, setMixKinds] = useState<Record<MixPart, string | null>>({ head: null, body: null, arms: null, legs: null, feet: null });
  const [matchTone, setMatchTone] = useState(true);

  const toggleLock = useCallback((part: RerollPart) => {
    setLocks((l) => (l.includes(part) ? l.filter((p) => p !== part) : [...l, part]));
  }, []);

  /** Switching to a theme that can't keep the current kind clears the locks. */
  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    // a spec only exists once the generator has loaded, so it is ready here
    loadGenerator().then((gen) => setLocks((l) => (l.length && randomSpec && !gen.themeIncludes(t, randomSpec) ? [] : l)));
  }, [randomSpec]);

  /** Generate a new random skin, or re-roll one part of the last one. */
  const randomize = useCallback(async (part: RerollPart = 'all') => {
    const gen = await loadGenerator();
    const { spec, pixels } = gen.createRandomSkin({ wild: wildColors, base: randomSpec, part, theme, locks, gender });
    const model = armModelRef.current;
    loadPixels(gen.convertArms(pixels, 'classic', model), model);
    setRandomSpec(spec);
    const k = gen.kindOf(spec);
    remember(k);
    setMixKinds({ head: k, body: k, arms: k, legs: k, feet: k });
    // drop locks on parts the new skin doesn't have (e.g. 'hair' on a robot)
    const available = gen.rerollsFor(spec);
    setLocks((l) => l.filter((p) => available.includes(p)));
  }, [wildColors, randomSpec, loadPixels, remember, theme, locks, gender]);

  const openDaily = useCallback(async (day: string) => {
    const gen = await loadGenerator();
    const { spec, pixels } = gen.dailySkin(day);
    const model = armModelRef.current;
    loadPixels(gen.convertArms(pixels, 'classic', model), model);
    setRandomSpec(spec);
    const k = gen.kindOf(spec);
    remember(k);
    setMixKinds({ head: k, body: k, arms: k, legs: k, feet: k });
    setLocks([]);
  }, [loadPixels, remember]);

  const openPixels = useCallback((pixels: Uint8ClampedArray) => {
    const model = armModelRef.current;
    loadPixels(convertArms(pixels, 'classic', model), model);
    kindRef.current = null;
    setRandomSpec(null);
    setLocks([]);
  }, [loadPixels]);

  const camoBlock = useCallback(async (id: string) => {
    const gen = await loadGenerator();
    const { spec, pixels } = gen.blockCamoSkin(id);
    const model = armModelRef.current;
    loadPixels(gen.convertArms(pixels, 'classic', model), model);
    setRandomSpec(spec);
    remember('blockCamo');
    setMixKinds({ head: 'blockCamo', body: 'blockCamo', arms: 'blockCamo', legs: 'blockCamo', feet: 'blockCamo' });
    setLocks([]);
  }, [loadPixels, remember]);

  const camoFromColor = useCallback(async (color: string) => {
    const gen = await loadGenerator();
    const { spec, pixels } = gen.customCamo(color);
    const model = armModelRef.current;
    loadPixels(gen.convertArms(pixels, 'classic', model), model);
    setRandomSpec(spec);
    remember('blockCamo');
    setMixKinds({ head: 'blockCamo', body: 'blockCamo', arms: 'blockCamo', legs: 'blockCamo', feet: 'blockCamo' });
    setLocks([]);
  }, [loadPixels, remember]);

  /** Open a recent or favorite skin. It is no longer the randomizer's skin, so re-rolls start fresh. */
  const openSaved = useCallback(async (skin: SavedSkin) => {
    loadSkin(await loadImage(skin.data, false), skin.model);
    kindRef.current = skin.kind ?? null;
    setRandomSpec(null);
    setLocks([]);
  }, [loadSkin]);

  // Open a shared skin from the link (#skin=...), and fetch the generator in the background
  useEffect(() => {
    const shared = readShareHash();
    if (shared) {
      loadImage(shared.data, false)
        .then((img) => loadSkin(img, shared.model))
        .catch(() => console.error('Could not open the shared skin'))
        .finally(() => history.replaceState(null, '', window.location.pathname + window.location.search));
    }
    const t = setTimeout(() => { loadGenerator().catch(() => { generator = null; }); }, 1500);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const setMixTheme = useCallback((part: MixPart, t: Theme) => setMixThemes((m) => ({ ...m, [part]: t })), []);
  const toggleMixLock = useCallback((part: MixPart) => {
    setMixLocks((l) => (l.includes(part) ? l.filter((p) => p !== part) : [...l, part]));
  }, []);

  /** Re-roll `parts`, keeping the rest of the canvas as it is (`locked` parts stay even when empty). */
  const runMix = useCallback(async (parts: MixPart[], locked: MixPart[], themes = mixThemes, together = false) => {
    const gen = await loadGenerator();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || !parts.length) return;
    // the generators paint classic arms, so mix in classic and convert back
    const model = armModelRef.current;
    const current = gen.convertArms(ctx.getImageData(0, 0, 64, 64).data, model, 'classic');
    // parts that come from a saved skin ("saved:<id>"): load those skins, in classic arms
    const sources: Record<string, Uint8ClampedArray> = {};
    for (const t of new Set(parts.map((p) => themes[p]).filter((t) => t.startsWith('saved:')))) {
      const fav = favorites.find((f) => `saved:${f.id}` === t);
      if (!fav) continue;
      const img = await loadImage(fav.data, false);
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const cx = c.getContext('2d')!;
      cx.drawImage(img, 0, 0);
      sources[t] = gen.convertArms(cx.getImageData(0, 0, 64, 64).data, fav.model, 'classic');
    }
    const { pixels, kinds } = gen.mixParts({ current, kinds: mixKinds, themes, parts, locked, wild: wildColors, gender, matchTone, together, sources });
    loadPixels(gen.convertArms(pixels, 'classic', model), model);
    remember(null);
    setMixKinds(kinds);
    // the canvas is no longer one generated skin, so whole-skin re-rolls start fresh
    setRandomSpec(null);
    setLocks([]);
  }, [mixKinds, mixThemes, wildColors, gender, matchTone, loadPixels, remember, favorites]);

  /** Re-roll one part, or every unlocked part. */
  const mix = useCallback(async (part?: MixPart) => {
    const parts = part ? [part] : (['head', 'body', 'arms', 'legs', 'feet'] as MixPart[]).filter((p) => !mixLocks.includes(p));
    await runMix(parts, mixLocks);
  }, [mixLocks, runMix]);

  const keepHeadRollRest = useCallback(async () => {
    setRandomMode('mix');
    setMixLocks(['head']);
    // one new outfit from the whole-skin theme, so body, arms and legs belong together
    const themes = { head: mixThemes.head, body: theme, arms: theme, legs: theme, feet: theme };
    setMixThemes(themes);
    await runMix(['body', 'arms', 'legs', 'feet'], ['head'], themes, true);
  }, [runMix, mixThemes, theme]);

  const addAddon = useCallback(async (id: AddonId, color?: string) => {
    const gen = await loadGenerator();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const seed = Math.floor(Math.random() * 2 ** 32);
    const rgb = color
      ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number]
      : gen.addonColor(id, seed);
    const model = armModelRef.current;
    const before = ctx.getImageData(0, 0, 64, 64).data;
    const after = gen.applyAddon(before, id, rgb, seed);
    loadPixels(after, model);
    setAddonHistory((h) => [...h.slice(-29), { key: Date.now() + Math.random(), id, before: new Uint8ClampedArray(before), after: new Uint8ClampedArray(after) }]);
    // re-rolling a part would repaint the skin and lose the add-on, so re-rolls start fresh
    setRandomSpec(null);
    setLocks([]);
  }, [loadPixels]);

  const removeAddon = useCallback((key: number) => {
    const ctx = canvasRef.current?.getContext('2d');
    const entry = addonHistory.find((e) => e.key === key);
    if (!ctx || !entry) return;
    const img = ctx.getImageData(0, 0, 64, 64);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const changed = entry.before[i] !== entry.after[i] || entry.before[i + 1] !== entry.after[i + 1] || entry.before[i + 2] !== entry.after[i + 2] || entry.before[i + 3] !== entry.after[i + 3];
      const untouched = d[i] === entry.after[i] && d[i + 1] === entry.after[i + 1] && d[i + 2] === entry.after[i + 2] && d[i + 3] === entry.after[i + 3];
      if (changed && untouched) d.set(entry.before.subarray(i, i + 4), i);
    }
    ctx.putImageData(img, 0, 0);
    // the entry stays: undo can bring the add-on back, and then it can be removed again
    saveHistory();
  }, [addonHistory, saveHistory]);

  const resetCamera = useCallback(() => {
    setResetCameraCount(c => c + 1);
  }, []);

  return (
    <SkinContext.Provider value={{
      skinData, setSkinData,
      brushColor, setBrushColor,
      tool, setTool, mirror, setMirror, checkOpen, setCheckOpen, brushColor2, setBrushColor2, text, setText, selection, setSelection, selectCopy, setSelectCopy, stamp, setStamp, pattern, setPattern, layer, setLayer, protectedParts, toggleProtected, paintMask,
      brushSize, setBrushSize,
      canvasRef,
      undo, redo, saveHistory, timeline, jumpTo,
      clearCanvas, loadSkin, armModel, setArmModel,
      recent, favorites, isFavorite, cape, setCape, capeWear, setCapeWear, pinned, setPinned, armour, setArmour, toggleFavorite, removeFavorite, renameFavorite, openSaved,
      randomSpec, wildColors, setWildColors, gender, setGender, theme, setTheme, locks, toggleLock, randomize, camoFromColor, camoBlock, openPixels,
      randomMode, setRandomMode, addAddon, addonHistory, removeAddon, mixThemes, setMixTheme, mixLocks, toggleMixLock, mixKinds, mix,
      matchTone, setMatchTone, keepHeadRollRest, openDaily,
      resetCameraCount, resetCamera,
      references, setReferences, movingRef, setMovingRef,
      templateVisible, setTemplateVisible,
      templateOpacity, setTemplateOpacity
    }}>
      {children}
      <canvas ref={canvasRef} style={{ display: 'none' }} width={64} height={64} />
    </SkinContext.Provider>
  );
};

export function useSkin() {
  const context = useContext(SkinContext);
  if (!context) throw new Error('useSkin must be used within a SkinProvider');
  return context;
}
