// Foto bewerken: draaien, bijsnijden, verbeteren en namen verbergen.
import { useEffect, useRef, useState } from 'react';
import { Check, Contrast, Crop, EyeOff, RotateCcw, RotateCw, Undo2 } from 'lucide-react';
import { autoCrop, crop, enhance, photoQuality, rotate, type PhotoQuality } from '../../ocr/image';

type Rect = { x: number; y: number; w: number; h: number };
type Tool = 'geen' | 'snijden' | 'verbergen';

export function ImageEditor({ source, onDone, onCancel }: { source: HTMLCanvasElement; onDone: (c: HTMLCanvasElement) => void; onCancel: () => void }) {
  const [history, setHistory] = useState<HTMLCanvasElement[]>([source]);
  const cur = history[history.length - 1];
  const [tool, setTool] = useState<Tool>('geen');
  const [rect, setRect] = useState<Rect>({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
  const [quality, setQuality] = useState<PhotoQuality | null>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: string; sx: number; sy: number; r: Rect } | null>(null);

  useEffect(() => {
    const v = view.current!;
    v.width = cur.width;
    v.height = cur.height;
    v.getContext('2d')!.drawImage(cur, 0, 0);
    setQuality(photoQuality(cur));
  }, [cur]);

  const push = (c: HTMLCanvasElement) => setHistory((h) => [...h.slice(-6), c]);
  const pt = (e: React.PointerEvent) => {
    const b = wrap.current!.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height };
  };
  const down = (mode: string) => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const p = pt(e);
    if (tool === 'verbergen' && mode === 'nieuw') {
      setRect({ x: p.x, y: p.y, w: 0.001, h: 0.001 });
      drag.current = { mode: 'se', sx: p.x, sy: p.y, r: { x: p.x, y: p.y, w: 0.001, h: 0.001 } };
      return;
    }
    drag.current = { mode, sx: p.x, sy: p.y, r: rect };
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const p = pt(e);
    const { mode, sx, sy, r } = drag.current;
    const dx = p.x - sx, dy = p.y - sy;
    let n = { ...r };
    if (mode === 'move') n = { ...r, x: r.x + dx, y: r.y + dy };
    if (mode.includes('n')) n = { ...n, y: r.y + dy, h: r.h - dy };
    if (mode.includes('s')) n = { ...n, h: r.h + dy };
    if (mode.includes('w')) n = { ...n, x: r.x + dx, w: r.w - dx };
    if (mode.includes('e')) n = { ...n, w: r.w + dx };
    n.w = Math.max(0.03, Math.min(1, n.w));
    n.h = Math.max(0.03, Math.min(1, n.h));
    n.x = Math.max(0, Math.min(1 - n.w, n.x));
    n.y = Math.max(0, Math.min(1 - n.h, n.y));
    setRect(n);
  };
  const up = () => { drag.current = null; };

  const applyCrop = () => { push(crop(cur, rect)); setTool('geen'); };
  const applyHide = () => {
    const c = document.createElement('canvas');
    c.width = cur.width; c.height = cur.height;
    const g = c.getContext('2d')!;
    g.drawImage(cur, 0, 0);
    g.fillStyle = '#000';
    g.fillRect(rect.x * c.width, rect.y * c.height, rect.w * c.width, rect.h * c.height);
    push(c);
    setRect({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
  };

  const handles = ['nw', 'ne', 'sw', 'se'];
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Foto bewerken">
        <button className="btn btn-soft" onClick={() => push(rotate(cur, -1))}><RotateCcw aria-hidden /> Draai links</button>
        <button className="btn btn-soft" onClick={() => push(rotate(cur, 1))}><RotateCw aria-hidden /> Draai rechts</button>
        <button className="btn btn-soft" aria-pressed={tool === 'snijden'} onClick={() => { setRect({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 }); setTool(tool === 'snijden' ? 'geen' : 'snijden'); }}><Crop aria-hidden /> Bijsnijden</button>
        <button className="btn btn-soft" onClick={() => push(autoCrop(cur))}>Blad uitsnijden</button>
        <button className="btn btn-soft" onClick={() => push(enhance(cur))}><Contrast aria-hidden /> Verbeteren</button>
        <button className="btn btn-soft" onClick={() => push(enhance(cur, { binarize: true }))}>Zwart-wit</button>
        <button className="btn btn-soft" aria-pressed={tool === 'verbergen'} onClick={() => { setRect({ x: 0.05, y: 0.02, w: 0.5, h: 0.08 }); setTool(tool === 'verbergen' ? 'geen' : 'verbergen'); }}><EyeOff aria-hidden /> Naam verbergen</button>
        <button className="btn btn-ghost" disabled={history.length < 2} onClick={() => setHistory((h) => h.slice(0, -1))}><Undo2 aria-hidden /> Ongedaan</button>
      </div>
      {tool === 'snijden' && <p className="text-sm">Sleep de hoeken rond de oefening. <button className="btn !min-h-10" onClick={applyCrop}>Snijd bij</button></p>}
      {tool === 'verbergen' && <p className="text-sm">Trek een vak over je naam, klas of school. Dat stuk wordt zwart. <button className="btn !min-h-10" onClick={applyHide}>Verberg dit stuk</button></p>}
      <div ref={wrap} className="relative mx-auto w-full max-w-3xl touch-none select-none" onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerDown={tool === 'verbergen' ? down('nieuw') : undefined}>
        <canvas ref={view} className="block h-auto w-full rounded-xl border-2" aria-label="Voorbeeld van de foto" />
        {tool !== 'geen' && (
          <div className={`absolute border-4 ${tool === 'verbergen' ? 'border-black bg-black/60' : 'border-primary'}`} style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }} onPointerDown={down('move')}>
            {handles.map((h) => (
              <span key={h} onPointerDown={down(h)} className="absolute h-9 w-9 rounded-full border-4 border-white bg-primary" style={{ [h.includes('n') ? 'top' : 'bottom']: -18, [h.includes('w') ? 'left' : 'right']: -18 }} aria-hidden />
            ))}
          </div>
        )}
      </div>
      {quality && !quality.ok && (
        <div className="card border-amber-500" role="alert">
          <p className="font-bold">Tip voor een betere foto</p>
          <ul className="list-disc pl-6">{quality.problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn text-xl" onClick={() => onDone(cur)}><Check aria-hidden /> Klaar</button>
        <button className="btn btn-ghost" onClick={onCancel}>Annuleer</button>
      </div>
    </div>
  );
}
