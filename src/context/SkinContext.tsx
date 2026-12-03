import { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import type { FC, ReactNode, RefObject } from 'react';
import { createRandomSkin, kindOf, rerollsFor, themeIncludes, type GenderChoice, type RerollPart, type SkinSpec, type Theme } from '../lib/randomSkin';
import { MIX_PARTS, mixParts, type MixPart } from '../lib/mixSkin';

export interface ReferenceItem {
  id: string;
  url: string;
  opacity: number;
  visible: boolean;
  name: string;
  x: number;
  y: number;
  scale: number;
}

interface SkinContextType {
  skinData: string;
  setSkinData: (data: string) => void;
  brushColor: string;
  setBrushColor: (color: string) => void;
  tool: 'brush' | 'eraser' | 'picker' | 'fill';
  setTool: (tool: 'brush' | 'eraser' | 'picker' | 'fill') => void;
  brushSize: number;
  setBrushSize: (size: number) => void;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  undo: () => void;
  redo: () => void;
  saveHistory: () => void;
  clearCanvas: () => void;
  loadSkin: (source: CanvasImageSource) => void;
  randomSpec: SkinSpec | null;
  wildColors: boolean;
  setWildColors: (wild: boolean) => void;
  gender: GenderChoice;
  setGender: (gender: GenderChoice) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  locks: RerollPart[];
  toggleLock: (part: RerollPart) => void;
  randomize: (part?: RerollPart) => void;
  randomMode: 'whole' | 'mix';
  setRandomMode: (mode: 'whole' | 'mix') => void;
  mixThemes: Record<MixPart, Theme>;
  setMixTheme: (part: MixPart, theme: Theme) => void;
  mixLocks: MixPart[];
  toggleMixLock: (part: MixPart) => void;
  mixKinds: Record<MixPart, string | null>;
  mix: (part?: MixPart) => void;
  resetCameraCount: number;
  resetCamera: () => void;
  references: ReferenceItem[];
  setReferences: React.Dispatch<React.SetStateAction<ReferenceItem[]>>;
  templateVisible: boolean;
  setTemplateVisible: (visible: boolean) => void;
  templateOpacity: number;
  setTemplateOpacity: (opacity: number) => void;
}

const SkinContext = createContext<SkinContextType | undefined>(undefined);

export const SkinProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [skinData, setSkinData] = useState<string>('');
  const [brushColor, setBrushColor] = useState<string>('#ffffff');
  const [tool, setTool] = useState<'brush' | 'eraser' | 'picker' | 'fill'>('brush');
  const [brushSize, setBrushSize] = useState<number>(1);
  const [resetCameraCount, setResetCameraCount] = useState(0);
  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const [templateVisible, setTemplateVisible] = useState(false);
  const [templateOpacity, setTemplateOpacity] = useState(0.5);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);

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
        historyRef.current = [initialData];
      }
    }
  }, [skinData]);

  const saveHistory = useCallback(() => {
    if (canvasRef.current) {
      const newData = canvasRef.current.toDataURL();
      if (newData !== historyRef.current[historyRef.current.length - 1]) {
        historyRef.current.push(newData);
        if (historyRef.current.length > 50) historyRef.current.shift();
        redoRef.current = [];
        setSkinData(newData);
      }
    }
  }, []);

  const undo = useCallback(() => {
    if (historyRef.current.length > 1) {
      const current = historyRef.current.pop()!;
      redoRef.current.push(current);
      const previous = historyRef.current[historyRef.current.length - 1];
      const img = new Image();
      img.onload = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, 64, 64);
          ctx.drawImage(img, 0, 0);
        }
        setSkinData(previous);
      };
      img.src = previous;
    }
  }, []);

  const redo = useCallback(() => {
    if (redoRef.current.length > 0) {
      const next = redoRef.current.pop()!;
      historyRef.current.push(next);
      const img = new Image();
      img.onload = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, 64, 64);
          ctx.drawImage(img, 0, 0);
        }
        setSkinData(next);
      };
      img.src = next;
    }
  }, []);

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
  const loadSkin = useCallback((source: CanvasImageSource) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 64, 64);
    ctx.drawImage(source, 0, 0, 64, 64);
    saveHistory();
  }, [saveHistory]);

  const [randomSpec, setRandomSpec] = useState<SkinSpec | null>(null);
  const [wildColors, setWildColors] = useState(false);
  const [gender, setGender] = useState<GenderChoice>('any');
  const [theme, setThemeState] = useState<Theme>('human');
  const [locks, setLocks] = useState<RerollPart[]>([]);
  const [randomMode, setRandomMode] = useState<'whole' | 'mix'>('whole');
  const [mixThemes, setMixThemes] = useState<Record<MixPart, Theme>>({ head: 'any', body: 'any', arms: 'any', legs: 'any' });
  const [mixLocks, setMixLocks] = useState<MixPart[]>([]);
  const [mixKinds, setMixKinds] = useState<Record<MixPart, string | null>>({ head: null, body: null, arms: null, legs: null });

  const toggleLock = useCallback((part: RerollPart) => {
    setLocks((l) => (l.includes(part) ? l.filter((p) => p !== part) : [...l, part]));
  }, []);

  /** Switching to a theme that can't keep the current kind clears the locks. */
  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    setLocks((l) => (l.length && randomSpec && !themeIncludes(t, randomSpec) ? [] : l));
  }, [randomSpec]);

  /** Generate a new random skin, or re-roll one part of the last one. */
  const randomize = useCallback((part: RerollPart = 'all') => {
    const { spec, pixels } = createRandomSkin({ wild: wildColors, base: randomSpec, part, theme, locks, gender });
    const tmp = document.createElement('canvas');
    tmp.width = 64;
    tmp.height = 64;
    tmp.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels), 64, 64), 0, 0);
    loadSkin(tmp);
    setRandomSpec(spec);
    const k = kindOf(spec);
    setMixKinds({ head: k, body: k, arms: k, legs: k });
    // drop locks on parts the new skin doesn't have (e.g. 'hair' on a robot)
    const available = rerollsFor(spec);
    setLocks((l) => l.filter((p) => available.includes(p)));
  }, [wildColors, randomSpec, loadSkin, theme, locks, gender]);


  const setMixTheme = useCallback((part: MixPart, t: Theme) => setMixThemes((m) => ({ ...m, [part]: t })), []);
  const toggleMixLock = useCallback((part: MixPart) => {
    setMixLocks((l) => (l.includes(part) ? l.filter((p) => p !== part) : [...l, part]));
  }, []);

  /** Re-roll one part, or every unlocked part, keeping the rest of the canvas as it is. */
  const mix = useCallback((part?: MixPart) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const parts = part ? [part] : MIX_PARTS.filter((p) => !mixLocks.includes(p));
    if (!parts.length) return;
    const current = ctx.getImageData(0, 0, 64, 64).data;
    const { pixels, kinds } = mixParts({ current, kinds: mixKinds, themes: mixThemes, parts, locked: mixLocks, wild: wildColors, gender });
    const tmp = document.createElement('canvas');
    tmp.width = 64;
    tmp.height = 64;
    tmp.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels), 64, 64), 0, 0);
    loadSkin(tmp);
    setMixKinds(kinds);
    // the canvas is no longer one generated skin, so whole-skin re-rolls start fresh
    setRandomSpec(null);
    setLocks([]);
  }, [mixLocks, mixKinds, mixThemes, wildColors, gender, loadSkin]);

  const resetCamera = useCallback(() => {
    setResetCameraCount(c => c + 1);
  }, []);

  return (
    <SkinContext.Provider value={{
      skinData, setSkinData,
      brushColor, setBrushColor,
      tool, setTool,
      brushSize, setBrushSize,
      canvasRef,
      undo, redo, saveHistory,
      clearCanvas, loadSkin,
      randomSpec, wildColors, setWildColors, gender, setGender, theme, setTheme, locks, toggleLock, randomize,
      randomMode, setRandomMode, mixThemes, setMixTheme, mixLocks, toggleMixLock, mixKinds, mix,
      resetCameraCount, resetCamera,
      references, setReferences,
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
