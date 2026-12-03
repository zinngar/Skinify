import { Paintbrush, Eraser, Pipette, PaintBucket } from 'lucide-react';

export const TOOLS = [
  { id: 'brush', icon: Paintbrush, label: 'Brush' },
  { id: 'eraser', icon: Eraser, label: 'Eraser' },
  { id: 'picker', icon: Pipette, label: 'Picker' },
  { id: 'fill', icon: PaintBucket, label: 'Fill' },
] as const;

export const exportSkin = (canvas: HTMLCanvasElement | null) => {
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = 'minecraft-skin.png';
  link.href = canvas.toDataURL();
  link.click();
};
