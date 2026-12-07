// Digitaal schrijfbord met schrijflijnen, wissen en ongedaan maken.
// Ondersteunt vinger en Samsung S Pen (pointerType 'pen', druk). Zodra een pen
// gebruikt wordt, worden aanrakingen met de hand genegeerd (handpalm).
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Eraser, Undo2 } from 'lucide-react';

type Pt = { x: number; y: number; p: number };
export interface WritingPadHandle {
  /** Wit beeld met enkel de strepen (zonder lijnen), voor herkenning. */
  exportForOcr: () => HTMLCanvasElement | null;
  /** Beeld met lijnen, om aan ouder of kind te tonen. */
  exportPreview: () => string | null;
  isEmpty: () => boolean;
  clear: () => void;
}

export const WritingPad = forwardRef<WritingPadHandle, { height?: number; label?: string }>(function WritingPad({ height = 220, label = 'Schrijfbord' }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const current = useRef<Pt[] | null>(null);
  const penSeen = useRef(false);
  const size = useRef({ w: 600, h: height });

  const draw = (c: HTMLCanvasElement, list: Pt[][], withLines: boolean, scale = 1) => {
    const g = c.getContext('2d')!;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, size.current.w, size.current.h);
    if (withLines) {
      // Vlaamse schrijflijnen: hulplijnen boven en onder, middenband.
      const h = size.current.h;
      const lines = [0.2, 0.4, 0.62, 0.84].map((f) => f * h);
      lines.forEach((y, i) => {
        g.strokeStyle = i === 1 || i === 2 ? '#93c5fd' : '#e5e7eb';
        g.lineWidth = i === 2 ? 2 : 1;
        g.beginPath(); g.moveTo(8, y); g.lineTo(size.current.w - 8, y); g.stroke();
      });
    }
    g.strokeStyle = '#111';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const s of list) {
      for (let i = 1; i < s.length; i++) {
        g.lineWidth = (withLines ? 3 : 4.5) + s[i].p * 3;
        g.beginPath(); g.moveTo(s[i - 1].x, s[i - 1].y); g.lineTo(s[i].x, s[i].y); g.stroke();
      }
      if (s.length === 1) { g.beginPath(); g.arc(s[0].x, s[0].y, 2.5, 0, Math.PI * 2); g.fillStyle = '#111'; g.fill(); }
    }
  };

  useEffect(() => {
    const c = canvas.current!;
    const resize = () => {
      const w = c.parentElement!.clientWidth;
      const dpr = window.devicePixelRatio || 1;
      size.current = { w, h: height };
      c.width = w * dpr; c.height = height * dpr;
      c.style.width = `${w}px`; c.style.height = `${height}px`;
      draw(c, strokes, true, dpr);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [strokes, height]); // eslint-disable-line react-hooks/exhaustive-deps

  const pos = (e: React.PointerEvent): Pt => {
    const b = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top, p: e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5 };
  };
  const down = (e: React.PointerEvent) => {
    if (e.pointerType === 'pen') penSeen.current = true;
    if (penSeen.current && e.pointerType === 'touch') return; // handpalm negeren
    e.preventDefault();
    canvas.current!.setPointerCapture(e.pointerId);
    current.current = [pos(e)];
  };
  const move = (e: React.PointerEvent) => {
    if (!current.current) return;
    const pts = (e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]).map((n) => pos({ ...e, clientX: n.clientX, clientY: n.clientY, pressure: n.pressure } as React.PointerEvent));
    current.current.push(...pts);
    const c = canvas.current!;
    const dpr = window.devicePixelRatio || 1;
    draw(c, [...strokes, current.current], true, dpr);
  };
  const up = () => {
    if (!current.current) return;
    const s = current.current;
    current.current = null;
    setStrokes((x) => [...x, s]);
  };

  useImperativeHandle(ref, () => ({
    exportForOcr: () => {
      if (!strokes.length) return null;
      // Bijsnijden rond het schrift met marge, en vergroten voor Tesseract.
      const all = strokes.flat();
      const minX = Math.min(...all.map((p) => p.x)) - 20, maxX = Math.max(...all.map((p) => p.x)) + 20;
      const minY = Math.min(...all.map((p) => p.y)) - 20, maxY = Math.max(...all.map((p) => p.y)) + 20;
      const scale = Math.min(4, 120 / Math.max(20, maxY - minY));
      const c = document.createElement('canvas');
      c.width = Math.max(50, (maxX - minX) * scale); c.height = Math.max(50, (maxY - minY) * scale);
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale);
      g.strokeStyle = '#000'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5;
      for (const s of strokes) { g.beginPath(); s.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); }
      return c;
    },
    exportPreview: () => (strokes.length ? canvas.current!.toDataURL('image/png') : null),
    isEmpty: () => strokes.length === 0,
    clear: () => setStrokes([])
  }), [strokes]);

  return (
    <div className="grid gap-2">
      <div className="w-full overflow-hidden rounded-2xl border-4 border-primary bg-white">
        <canvas ref={canvas} role="img" aria-label={label} className="block touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-testid="schrijfbord" />
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn btn-soft" disabled={!strokes.length} onClick={() => setStrokes((s) => s.slice(0, -1))}><Undo2 aria-hidden /> Ongedaan</button>
        <button type="button" className="btn btn-soft" disabled={!strokes.length} onClick={() => setStrokes([])}><Eraser aria-hidden /> Wissen</button>
      </div>
    </div>
  );
});
