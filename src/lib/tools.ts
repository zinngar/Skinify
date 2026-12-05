import { Paintbrush, Eraser, Pipette, PaintBucket, Slash, Square, Moon, Sun, Blend, SprayCan, Stamp, Grid3x3, SquareDashed, Scan, Type } from 'lucide-react';
import type { ToolId } from './paintOps';

/** The main tools (also on the phone's bottom bar). */
export const TOOLS = [
  { id: 'brush', icon: Paintbrush, label: 'Brush' },
  { id: 'eraser', icon: Eraser, label: 'Eraser' },
  { id: 'picker', icon: Pipette, label: 'Picker' },
  { id: 'fill', icon: PaintBucket, label: 'Fill' },
] as const satisfies readonly { id: ToolId; label: string; icon: unknown }[];

/** Shape and shading tools. */
export const MORE_TOOLS = [
  { id: 'line', icon: Slash, label: 'Line' },
  { id: 'rect', icon: Square, label: 'Box' },
  { id: 'darken', icon: Moon, label: 'Darken' },
  { id: 'lighten', icon: Sun, label: 'Lighten' },
  { id: 'gradient', icon: Blend, label: 'Gradient' },
  { id: 'noise', icon: SprayCan, label: 'Texture' },
  { id: 'stamp', icon: Stamp, label: 'Stamp' },
  { id: 'pattern', icon: Grid3x3, label: 'Pattern' },
  { id: 'select', icon: SquareDashed, label: 'Select' },
  { id: 'outline', icon: Scan, label: 'Outline' },
  { id: 'text', icon: Type, label: 'Text' },
] as const satisfies readonly { id: ToolId; label: string; icon: unknown }[];

export const exportSkin = (canvas: HTMLCanvasElement | null) => {
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = 'minecraft-skin.png';
  link.href = canvas.toDataURL();
  link.click();
};
