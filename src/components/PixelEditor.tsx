import React, { useRef, useEffect, useLayoutEffect, useState, useCallback, useMemo } from 'react';
import { Minus, Plus, Grid3x3, Maximize } from 'lucide-react';

const MIN_ZOOM = 1;
const MAX_ZOOM = 40;
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z)));

import { useSkin } from '../context/SkinContext';
import {
  brushPoints, fillRegion, inRect, linePoints, mirrorPoint, moveRect, OUTLINE_TOLERANCE, outlineRegion, paintGradient, paintPattern, paintPoints, rectBetween, rectPoints, stampPoints, textPoints,
  type Point, type Rect,
} from '../lib/paintOps';

const PixelEditor: React.FC = () => {
  const {
    brushColor, brushColor2, tool, brushSize, mirror, armModel, paintMask, stamp, pattern, text, selection, setSelection, selectCopy,
    canvasRef: hiddenCanvasRef, skinData,
    saveHistory, setBrushColor,
    references, setReferences, movingRef, setMovingRef, templateVisible, templateOpacity
  } = useSkin();
  const moving = references.find((r) => r.id === movingRef && r.visible) ?? null;
  /** Dragging a reference: where the pointer started and where the picture was then. */
  const refDrag = useRef<{ id: number; cx: number; cy: number; x: number; y: number } | null>(null);

  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(8);
  const [showGrid, setShowGrid] = useState(true);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const backingSize = Math.min(4096, Math.round(64 * zoom * dpr));

  // Pointer / gesture state (refs: they change on every move and must not re-render)
  const pointers = useRef<Map<number, Point>>(new Map());
  const stroke = useRef<{ id: number; start: Point; last: Point; snapshot: ImageData | null; touched: Set<number>; region?: number[]; select?: { move: Rect | null } } | null>(null);
  const pinch = useRef<{ dist: number; zoom: number; mid: Point; scroll: Point } | null>(null);
  const pendingScroll = useRef<Point | null>(null);

  // Cache for loaded images
  const imageCache = useRef<Map<string, HTMLImageElement>>(new Map());
  // bumped when a picture finishes loading, so the canvas redraws with it
  const [imagesLoaded, setImagesLoaded] = useState(0);

  // Template image
  const templateImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}skin-template.png`;
    img.onload = () => {
      templateImgRef.current = img;
      setImagesLoaded((n) => n + 1);
    };
    img.onerror = () => {
        // Fallback or just log
        console.error('Failed to load skin template');
    };
  }, []);

  // Pre-load reference images
  useEffect(() => {
    references.forEach(ref => {
      if (!imageCache.current.has(ref.url)) {
        const img = new Image();
        img.src = ref.url;
        img.onload = () => {
          imageCache.current.set(ref.url, img);
          setImagesLoaded((n) => n + 1);
        };
      }
    });
  }, [references]);

  // a dark veil over the pixels the brush can't change (other layer, protected parts)
  const veil = useMemo(() => {
    if (!paintMask) return null;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const vctx = c.getContext('2d');
    if (!vctx) return null;
    const img = vctx.createImageData(64, 64);
    for (let i = 0; i < 64 * 64; i++) if (!paintMask[i]) img.data[i * 4 + 3] = 150;
    vctx.putImageData(img, 0, 0);
    return c;
  }, [paintMask]);

  const updateDisplay = useCallback(() => {
    const displayCanvas = displayCanvasRef.current;
    const hiddenCanvas = hiddenCanvasRef.current;
    if (!displayCanvas || !hiddenCanvas) return;

    const ctx = displayCanvas.getContext('2d');
    if (!ctx) return;

    const size = displayCanvas.width;
    const px = size / 64;

    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;

    // Draw Template if visible
    if (templateVisible && templateImgRef.current) {
      ctx.globalAlpha = templateOpacity;
      ctx.drawImage(templateImgRef.current, 0, 0, 64, 64, 0, 0, size, size);
      ctx.globalAlpha = 1.0;
    }

    const drawRefs = (onTop: boolean) => references.forEach(ref => {
      if (!ref.visible || (ref.onTop ?? true) !== onTop) return;
      const img = imageCache.current.get(ref.url);
      if (img && img.complete && img.width > 0) {
        ctx.globalAlpha = ref.opacity;
        const drawW = size * ref.scale;
        const drawH = (img.height / img.width) * drawW;
        ctx.drawImage(img, ref.x * px, ref.y * px, drawW, drawH);
        ctx.globalAlpha = 1.0;
      }
    });

    // References behind the skin show through its empty pixels only
    drawRefs(false);

    // Draw actual skin
    ctx.drawImage(hiddenCanvas, 0, 0, 64, 64, 0, 0, size, size);
    if (veil) ctx.drawImage(veil, 0, 0, 64, 64, 0, 0, size, size);

    // References on top, see-through, for tracing over
    drawRefs(true);

    if (showGrid && px >= 3) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = Math.max(0.5, dpr * 0.5);
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const p = Math.round(i * px) + 0.5;
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
      }
      ctx.stroke();
    }

    // The selected area: a light and a dark dashed line so it shows on any colour
    if (tool === 'select' && selection && selection.w > 0 && selection.h > 0) {
      const lw = Math.max(1, dpr * 1.5);
      ctx.lineWidth = lw;
      const r = [selection.x * px + lw / 2, selection.y * px + lw / 2, selection.w * px - lw, selection.h * px - lw] as const;
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.strokeRect(...r);
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(...r);
      ctx.setLineDash([]);
    }
  }, [hiddenCanvasRef, showGrid, references, templateVisible, templateOpacity, dpr, veil, tool, selection]);

  // Redraw whenever anything visible changes (incl. undo/redo/import via skinData)
  useEffect(() => {
    updateDisplay();
  }, [updateDisplay, backingSize, skinData, imagesLoaded]);

  // Fit the skin to the available space on first layout
  const fitToScreen = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const avail = Math.min(el.clientWidth, el.clientHeight) - 24;
    if (avail > 0) setZoom(clampZoom(Math.floor(avail / 64)));
  }, []);

  useLayoutEffect(() => {
    fitToScreen();
  }, [fitToScreen]);

  // Keep the pinch focal point in place after a zoom change
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && pendingScroll.current) {
      el.scrollLeft = pendingScroll.current.x;
      el.scrollTop = pendingScroll.current.y;
      pendingScroll.current = null;
    }
  }, [zoom]);

  // Ctrl/Cmd + wheel (and trackpad pinch) zoom. Needs a non-passive listener.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom(z => clampZoom(z + (e.deltaY < 0 ? 1 : -1)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const toPixel = (clientX: number, clientY: number): Point | null => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.floor(((clientX - rect.left) / rect.width) * 64),
      y: Math.floor(((clientY - rect.top) / rect.height) * 64),
    };
  };

  const getCtx = () =>
    hiddenCanvasRef.current?.getContext('2d', { willReadFrequently: true }) ?? null;

  const isShape = tool === 'line' || tool === 'rect';
  const paintMode = tool === 'eraser' ? 'eraser' : tool === 'darken' || tool === 'lighten' || tool === 'noise' ? tool : 'brush';

  /** Paint the given pixels with the current tool, brush size and mirror setting. */
  const paintAll = (ctx: CanvasRenderingContext2D, points: Point[], touched?: Set<number>) => {
    const pts = brushSize > 1 ? points.flatMap((p) => brushPoints(p, brushSize)) : points;
    paintPoints(ctx, pts, { mode: paintMode, color: brushColor, mirror, model: armModel, touched, mask: paintMask });
  };

  const paintAt = (ctx: CanvasRenderingContext2D, x: number, y: number, touched?: Set<number>) => {
    if (x < 0 || x >= 64 || y < 0 || y >= 64) return;
    if (tool === 'picker') {
      const data = ctx.getImageData(x, y, 1, 1).data;
      if (data[3] > 0) {
        const hex = '#' + Array.from(data.slice(0, 3)).map(b => b.toString(16).padStart(2, '0')).join('');
        setBrushColor(hex);
      }
      return;
    }
    paintAll(ctx, [{ x, y }], touched);
  };

  /** Line and box tools: redraw the shape from the stroke's start to `p` over the snapshot. */
  const drawShape = (ctx: CanvasRenderingContext2D, start: Point, p: Point, snapshot: ImageData | null) => {
    if (snapshot) ctx.putImageData(snapshot, 0, 0);
    paintAll(ctx, (tool === 'line' ? linePoints : rectPoints)(start, p));
  };

  /** Gradient tool: refill the area from the stroke's start towards `p`, over the snapshot. */
  const drawGradient = (ctx: CanvasRenderingContext2D, s: { start: Point; snapshot: ImageData | null; region?: number[] }, p: Point) => {
    if (!s.snapshot || !s.region?.length) return;
    const img = new ImageData(new Uint8ClampedArray(s.snapshot.data), 64, 64);
    paintGradient(img.data, s.region, s.start, p, brushColor, brushColor2);
    ctx.putImageData(img, 0, 0);
  };

  const startPinch = () => {
    const el = scrollRef.current;
    const [p1, p2] = [...pointers.current.values()];
    if (!el || !p1 || !p2) return;
    pinch.current = {
      dist: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1,
      zoom,
      mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
      scroll: { x: el.scrollLeft, y: el.scrollTop },
    };
  };

  const cancelStroke = () => {
    // A second finger landed: undo the dot the first finger made and switch to pinch/pan
    const s = stroke.current;
    if (s?.snapshot) {
      getCtx()?.putImageData(s.snapshot, 0, 0);
      updateDisplay();
    }
    stroke.current = null;
  };

  const endStroke = () => {
    if (stroke.current) {
      stroke.current = null;
      saveHistory();
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && e.pointerType === 'touch') {
      cancelStroke();
      startPinch();
      return;
    }
    if (pointers.current.size > 1 || e.target !== displayCanvasRef.current) return;

    if (moving) {
      (e.target as Element).setPointerCapture?.(e.pointerId);
      refDrag.current = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: moving.x, y: moving.y };
      return;
    }

    const ctx = getCtx();
    const p = toPixel(e.clientX, e.clientY);
    if (!ctx || !p) return;

    (e.target as Element).setPointerCapture?.(e.pointerId);

    if (tool === 'stamp' || tool === 'pattern') {
      if (p.x >= 0 && p.x < 64 && p.y >= 0 && p.y < 64) {
        if (tool === 'stamp') paintPoints(ctx, stampPoints(p, stamp), { mode: 'brush', color: brushColor, mirror, model: armModel, mask: paintMask });
        else {
          const img = ctx.getImageData(0, 0, 64, 64);
          const region = fillRegion(img.data, p, paintMask);
          const m = mirror ? mirrorPoint(p.x, p.y, armModel) : null;
          if (m) region.push(...fillRegion(img.data, m, paintMask));
          paintPattern(img.data, region, pattern, brushColor, brushColor2);
          ctx.putImageData(img, 0, 0);
        }
        updateDisplay();
        saveHistory();
      }
      return;
    }

    if (tool === 'text') {
      if (p.x >= 0 && p.x < 64 && p.y >= 0 && p.y < 64 && text.trim()) {
        paintPoints(ctx, textPoints(p, text), { mode: 'brush', color: brushColor, mirror: false, model: armModel, mask: paintMask });
        updateDisplay();
        saveHistory();
      }
      return;
    }

    if (tool === 'outline') {
      if (p.x >= 0 && p.x < 64 && p.y >= 0 && p.y < 64) {
        const img = ctx.getImageData(0, 0, 64, 64);
        const region = fillRegion(img.data, p, paintMask, OUTLINE_TOLERANCE);
        const m = mirror ? mirrorPoint(p.x, p.y, armModel) : null;
        const other = m ? fillRegion(img.data, m, paintMask, OUTLINE_TOLERANCE) : [];
        const n = outlineRegion(img.data, region) + (other.some((i) => !region.includes(i)) ? outlineRegion(img.data, other) : 0);
        if (n) {
          ctx.putImageData(img, 0, 0);
          updateDisplay();
          saveHistory();
        }
      }
      return;
    }

    if (tool === 'select') {
      const snapshot = ctx.getImageData(0, 0, 64, 64);
      const move = selection && inRect(selection, p) ? selection : null;
      stroke.current = { id: e.pointerId, start: p, last: p, snapshot, touched: new Set(), select: { move } };
      if (!move) setSelection(rectBetween(p, p));
      return;
    }

    if (tool === 'fill') {
      if (p.x >= 0 && p.x < 64 && p.y >= 0 && p.y < 64) {
        floodFill(ctx, p.x, p.y, brushColor);
        const m = mirror ? mirrorPoint(p.x, p.y, armModel) : null;
        if (m) floodFill(ctx, m.x, m.y, brushColor);
        updateDisplay();
        saveHistory();
      }
      return;
    }

    const snapshot = ctx.getImageData(0, 0, 64, 64);
    const inside = p.x >= 0 && p.x < 64 && p.y >= 0 && p.y < 64;
    const region = tool === 'gradient' && inside ? fillRegion(snapshot.data, p, paintMask) : undefined;
    const s = { id: e.pointerId, start: p, last: p, snapshot, touched: new Set<number>(), region };
    stroke.current = s;
    if (tool === 'gradient') drawGradient(ctx, s, p);
    else if (isShape) drawShape(ctx, p, p, null);
    else paintAt(ctx, p.x, p.y, s.touched);
    updateDisplay();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pz = pinch.current;
    const el = scrollRef.current;
    if (pz && el && pointers.current.size >= 2) {
      const [p1, p2] = [...pointers.current.values()];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const newZoom = clampZoom(pz.zoom * (dist / pz.dist));
      const rect = el.getBoundingClientRect();
      // Content point under the original midpoint, in "skin pixel" units
      const cx = (pz.scroll.x + pz.mid.x - rect.left) / pz.zoom;
      const cy = (pz.scroll.y + pz.mid.y - rect.top) / pz.zoom;
      const target = {
        x: cx * newZoom - (mid.x - rect.left),
        y: cy * newZoom - (mid.y - rect.top),
      };
      if (newZoom !== zoom) {
        pendingScroll.current = target;
        setZoom(newZoom);
      } else {
        el.scrollLeft = target.x;
        el.scrollTop = target.y;
      }
      return;
    }

    const d = refDrag.current;
    if (d && d.id === e.pointerId && moving) {
      // whole skin pixels, so the X and Y boxes stay tidy
      const x = d.x + Math.round((e.clientX - d.cx) / zoom);
      const y = d.y + Math.round((e.clientY - d.cy) / zoom);
      if (x !== moving.x || y !== moving.y) setReferences((refs) => refs.map((r) => (r.id === moving.id ? { ...r, x, y } : r)));
      return;
    }

    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    const ctx = getCtx();
    const p = toPixel(e.clientX, e.clientY);
    if (!ctx || !p || (p.x === s.last.x && p.y === s.last.y)) return;
    if (s.select) {
      const r = s.select.move;
      if (r && s.snapshot) {
        // drag the selected pixels: redraw them at the new place over the snapshot
        const dx = p.x - s.start.x, dy = p.y - s.start.y;
        ctx.putImageData(new ImageData(moveRect(s.snapshot.data, r, dx, dy, selectCopy, paintMask) as Uint8ClampedArray<ArrayBuffer>, 64, 64), 0, 0);
        setSelection({ ...r, x: r.x + dx, y: r.y + dy });
      } else setSelection(rectBetween(s.start, p));
      s.last = p;
      updateDisplay();
      return;
    }
    if (tool === 'gradient') drawGradient(ctx, s, p);
    else if (isShape) drawShape(ctx, s.start, p, s.snapshot);
    // a line between move events so fast strokes don't leave gaps
    else for (const q of linePoints(s.last, p)) paintAt(ctx, q.x, q.y, s.touched);
    s.last = p;
    updateDisplay();
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (refDrag.current?.id === e.pointerId) {
      refDrag.current = null;
      return;
    }
    if (pinch.current) {
      if (pointers.current.size < 2) pinch.current = null;
      return;
    }
    const s = stroke.current;
    if (s?.id === e.pointerId && s.select) {
      stroke.current = null;
      const moved = s.last.x !== s.start.x || s.last.y !== s.start.y;
      if (s.select.move) {
        if (moved) {
          // keep the part of the moved selection that is still on the texture
          const r = s.select.move;
          const dx = s.last.x - s.start.x, dy = s.last.y - s.start.y;
          const clipped = rectBetween({ x: r.x + dx, y: r.y + dy }, { x: r.x + dx + r.w - 1, y: r.y + dy + r.h - 1 });
          setSelection(clipped.w && clipped.h ? clipped : null);
          saveHistory();
        }
      } else if (!moved) setSelection(null); // a tap outside the selection clears it
      return;
    }
    if (s?.id === e.pointerId) endStroke();
  };

  const floodFill = (ctx: CanvasRenderingContext2D, x: number, y: number, fillColor: string) => {
    const imageData = ctx.getImageData(0, 0, 64, 64);
    const data = imageData.data;
    const targetColor = getPixelColor(data, x, y);
    const fillRGBA = hexToRgba(fillColor);

    if (colorsMatch(targetColor, fillRGBA)) return;

    const stack: [number, number][] = [[x, y]];
    while (stack.length > 0) {
      const [curX, curY] = stack.pop()!;
      if (curX < 0 || curX >= 64 || curY < 0 || curY >= 64) continue;
      if (paintMask && !paintMask[curY * 64 + curX]) continue;

      const currentColor = getPixelColor(data, curX, curY);
      if (colorsMatch(currentColor, targetColor)) {
        setPixelColor(data, curX, curY, fillRGBA);
        stack.push([curX - 1, curY]);
        stack.push([curX + 1, curY]);
        stack.push([curX, curY - 1]);
        stack.push([curX, curY + 1]);
      }
    }
    ctx.putImageData(imageData, 0, 0);
  };

  const getPixelColor = (data: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * 64 + x) * 4;
    return [data[i], data[i+1], data[i+2], data[i+3]];
  };

  const setPixelColor = (data: Uint8ClampedArray, x: number, y: number, color: number[]) => {
    const i = (y * 64 + x) * 4;
    data[i] = color[0];
    data[i+1] = color[1];
    data[i+2] = color[2];
    data[i+3] = color[3];
  };

  const colorsMatch = (c1: number[], c2: number[]) => {
    return c1[0] === c2[0] && c1[1] === c2[1] && c1[2] === c2[2] && c1[3] === c2[3];
  };

  const hexToRgba = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b, 255];
  };

  const btn = 'w-9 h-9 lg:w-8 lg:h-8 flex items-center justify-center bg-zinc-700 rounded hover:bg-zinc-600 active:bg-zinc-500 transition-colors';

  return (
    <div className="flex flex-col items-center gap-2 lg:gap-4 w-full flex-1 min-h-0">
      <div className="flex items-center gap-2 lg:gap-4 p-1.5 lg:p-2 bg-zinc-800/50 rounded-xl border border-zinc-700 shadow-inner">
        <div className="flex items-center gap-1.5 lg:gap-2 pr-2 border-r border-zinc-700">
          <span className="hidden sm:inline text-xs font-bold text-zinc-500 uppercase px-1">View</span>
          <button onClick={() => setZoom(z => clampZoom(z - 1))} className={btn} aria-label="Zoom out">
            <Minus size={14} />
          </button>
          <span className="text-xs font-mono w-8 text-center">{zoom}x</span>
          <button onClick={() => setZoom(z => clampZoom(z + 1))} className={btn} aria-label="Zoom in">
            <Plus size={14} />
          </button>
          <button onClick={fitToScreen} className={btn} aria-label="Fit to screen" title="Fit to screen">
            <Maximize size={14} />
          </button>
        </div>

        <button
          onClick={() => setShowGrid(!showGrid)}
          className={`flex items-center gap-1.5 px-3 h-9 lg:h-8 rounded-lg text-sm font-medium transition-all ${
            showGrid ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'bg-zinc-700 text-zinc-300 hover:bg-zinc-600'
          }`}
        >
          <Grid3x3 size={14} />
          <span>{showGrid ? 'Grid On' : 'Grid Off'}</span>
        </button>
      </div>

      {moving && (
        <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-600/90 text-white text-xs">
          <span className="truncate">Drag on the canvas to move <b>{moving.name}</b>. Painting is paused.</span>
          <button onClick={() => setMovingRef(null)} className="ml-auto shrink-0 px-2.5 py-1 rounded-md bg-white text-blue-700 font-bold">Done</button>
        </div>
      )}
      <div
        ref={scrollRef}
        className="flex flex-1 min-h-0 w-full overflow-auto touch-none select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className="m-auto shrink-0 box-content border-2 lg:border-8 border-zinc-800 rounded-lg bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAAXNSR0IArs4c6QAAACpJREFUGFdjZEACJycnh/9AAsSByYByYByYByYByYByYByYByYByYByYADvEwkL8X4pXAAAAABJRU5ErkJggg==')] bg-repeat shadow-2xl overflow-hidden"
          style={{ width: 64 * zoom, height: 64 * zoom }}
        >
          <canvas
            ref={displayCanvasRef}
            width={backingSize}
            height={backingSize}
            className={`pixel-canvas block touch-none ${moving ? 'cursor-move' : 'cursor-crosshair'}`}
            style={{ width: 64 * zoom, height: 64 * zoom }}
          />
        </div>
      </div>
    </div>
  );
};

export default PixelEditor;
