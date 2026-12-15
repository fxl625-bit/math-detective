'use client';

import { useRef, useState, useId, type PointerEvent } from 'react';
import { PencilLine, Trash2, Undo2 } from 'lucide-react';

type Point = [number, number];
function point(event: PointerEvent<SVGSVGElement>): Point {
  const box = event.currentTarget.getBoundingClientRect();
  return [Math.round((event.clientX - box.left) * 640 / box.width),
    Math.round((event.clientY - box.top) * 320 / box.height)];
}

// Scratch work belongs only to this mounted question. Never persist it as an attempt.
export default function Scratchpad() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const pen = useRef<number | null>(null);
  const surface = useRef<SVGSVGElement>(null);

  function start(event: PointerEvent<SVGSVGElement>) {
    if (pen.current !== null || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pen.current = event.pointerId;
    const startPoint = point(event);
    setStrokes(old => [...old, [startPoint, startPoint]]);
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    if (pen.current !== event.pointerId) return;
    const next = point(event);
    setStrokes(old => old.length ? [...old.slice(0, -1), [...old[old.length - 1], next]] : old);
  }

  return <div className="draft">
    <button type="button" aria-expanded={open} aria-controls={id} className="draft-toggle"
      onClick={() => {
        setOpen(!open);
        if (!open) requestAnimationFrame(() => surface.current?.scrollIntoView({ block: 'nearest' }));
      }}>
      <PencilLine size={18} />{open ? '收起草稿' : strokes.length || note ? '继续打草稿' : '打草稿'}
    </button>
    <div id={id} hidden={!open}>{open && <>
      <svg ref={surface} className="draft-pad" aria-label="手写草稿区" viewBox="0 0 640 320" role="img"
        onPointerDown={start} onPointerMove={move}
        onLostPointerCapture={event => { if (event.pointerId === pen.current) pen.current = null; }}>
        {strokes.map((line, index) => <polyline key={index} points={line.join(' ')} stroke="#21446e" strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} fill="none" />)}
      </svg>
      <input type="text" autoComplete="off" aria-label="文字草稿" value={note} placeholder="也可以打字记算式" className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2" onChange={e => setNote(e.target.value)} />
      <div className="flex flex-wrap items-center gap-x-3 text-sm">
        <button type="button" className="draft-toggle" disabled={!strokes.length} onClick={() => setStrokes(old => old.slice(0,-1))}><Undo2 size={16}/>撤一笔</button>
        <button type="button" className="draft-toggle" disabled={!strokes.length && !note} onClick={() => { setStrokes([]); setNote(''); }}><Trash2 size={16}/>清空</button>
        <span className="text-slate-600">离开本题后清空</span>
      </div>
    </>}</div>
  </div>;
}
