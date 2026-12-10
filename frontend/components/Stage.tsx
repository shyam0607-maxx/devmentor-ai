'use client';

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from 'framer-motion';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { Frame, View, fit } from '@/lib/viz/types';

const Board3D = dynamic(() => import('./Board3D'), { ssr: false, loading: () => <div className="board-3d grid place-items-center text-muted">Building the 3D view…</div> });

const SPRING = { type: 'spring', stiffness: 150, damping: 22 } as const;

/* Draws one frame flat. Shapes are keyed by id, so they glide between frames. */
export function Board({ frame, label, view = [0, 0, 800, 420], onPick }: { frame: Frame; label: string; view?: View; onPick?: (id: string) => void }) {
  const arrow = `arrow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg viewBox={view.join(' ')} style={{ minWidth: view[2] * 0.55 }} className="board" role={onPick ? 'group' : 'img'} aria-label={`${label}. ${frame.caption}`}>
      <defs>
        <marker id={arrow} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="context-stroke" />
        </marker>
      </defs>
      <AnimatePresence>
        {frame.edges?.map((e) => (
          <motion.g key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.path
              className={`edge t-${e.tone}`}
              markerEnd={e.arrow ? `url(#${arrow})` : undefined}
              initial={{ d: e.d, pathLength: 0 }}
              animate={{ d: e.d, pathLength: 1 }}
              transition={{ d: SPRING, pathLength: { duration: 0.7, ease: 'easeInOut' } }}
            />
            {e.tone === 'active' && <path className="flow" d={e.d} />}
          </motion.g>
        ))}
        {frame.nodes.map((n) => (
          <motion.g key={n.id} initial={{ opacity: 0, x: n.x, y: n.y - 14 }} animate={{ opacity: 1, x: n.x, y: n.y }} exit={{ opacity: 0 }} transition={SPRING}>
            <g
              className={`node t-${n.tone}`}
              {...(onPick && {
                role: 'button', tabIndex: 0, 'aria-label': n.label || n.id, style: { cursor: 'pointer' },
                onClick: () => onPick(n.id),
                onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(n.id); } },
              })}
            >
              <rect x={-n.w / 2} y={-n.h / 2} width={n.w} height={n.h} rx={n.round ? n.w / 2 : 10} />
              <text dy="0.35em" textAnchor="middle">{n.label}</text>
            </g>
          </motion.g>
        ))}
        {frame.texts?.map((t) => (
          <motion.g key={t.id} initial={{ opacity: 0, x: t.x, y: t.y }} animate={{ opacity: 1, x: t.x, y: t.y }} exit={{ opacity: 0 }} transition={SPRING}>
            <text className={`note t-${t.tone ?? 'idle'}`} fontSize={t.size} textAnchor={t.anchor}>{t.text}</text>
          </motion.g>
        ))}
      </AnimatePresence>
    </svg>
  );
}

/* 3D / flat preference, shared by every stage on the page and remembered. */
const listeners = new Set<() => void>();
let webgl: boolean | null = null;
const canRender3D = () => (webgl ??= Boolean(document.createElement('canvas').getContext('webgl2')));
const readMode = () => (canRender3D() && localStorage.getItem('viewMode') !== '2d' ? '3d' : '2d');
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const writeMode = (mode: string) => { localStorage.setItem('viewMode', mode); listeners.forEach((fn) => fn()); };

/* Starts a scrollable flat board in the middle rather than at its left edge. */
const centre = (el: HTMLDivElement | null) => {
  if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
};

/* The picture area: 3D by default, with a switch to the flat drawing. */
export function Viewer({ frame, label, view, grow, active = true, onPick }: { frame: Frame; label: string; view: View; grow?: number; active?: boolean; onPick?: (id: string) => void }) {
  const mode = useSyncExternalStore(subscribe, readMode, () => '2d');
  const reduced = useReducedMotion();
  const [resetKey, setResetKey] = useState(0);
  return (
    <div className="stage-view">
      <div className="stage-tools">
        {mode === '3d' && <button type="button" className="chip" onClick={() => setResetKey((k) => k + 1)}>Reset angle</button>}
        <button type="button" className="chip" aria-pressed={mode === '3d'} onClick={() => writeMode('3d')}>3D</button>
        <button type="button" className="chip" aria-pressed={mode === '2d'} onClick={() => writeMode('2d')}>Flat</button>
      </div>
      {mode === '3d' ? (
        <>
          <Board3D frame={frame} view={view} label={label} grow={grow} active={active} still={Boolean(reduced)} resetKey={resetKey} onPick={onPick} />
          <span className="stage-hint">Drag to turn</span>
        </>
      ) : (
        <div ref={centre} className="stage-scroll pt-10"><Board frame={frame} label={label} view={view} onPick={onPick} /></div>
      )}
    </div>
  );
}

/* The player: autoplays once when scrolled into view, with full manual control. */
export function Stage({ frames, label, loop = false, compact = false, grow }: { frames: Frame[]; label: string; loop?: boolean; compact?: boolean; grow?: number }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const nearby = useInView(ref, { margin: '200px' });
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<boolean | null>(null); // null: follow autoplay
  const [speed, setSpeed] = useState(1);
  const last = frames.length - 1;
  const view = useMemo(() => fit(frames), [frames]);
  const playing = choice ?? !reduced;
  const finished = step >= last && !loop;

  useEffect(() => {
    if (!playing || !inView || finished) return;
    const wait = (step >= last ? 3200 : 1900) / speed;
    const timer = setTimeout(() => setStep(step >= last ? 0 : step + 1), wait);
    return () => clearTimeout(timer);
  }, [playing, inView, finished, step, last, speed]);

  const go = (s: number) => { setChoice(false); setStep(Math.max(0, Math.min(last, s))); };
  const toggle = () => {
    if (finished) { setStep(0); setChoice(true); }
    else setChoice(!playing);
  };
  const showPause = playing && !finished;

  return (
    <MotionConfig reducedMotion="user">
      <figure ref={ref} className="stage">
        <Viewer frame={frames[step]} label={label} view={view} grow={grow} active={nearby} />
        <figcaption className="stage-caption" aria-live={showPause ? 'off' : 'polite'}>{frames[step].caption}</figcaption>
        <div className="transport">
          <button type="button" className="knob knob-main" onClick={toggle} aria-label={showPause ? 'Pause' : finished ? 'Replay' : 'Play'}>
            {showPause ? <Pause size={18} /> : finished ? <RotateCcw size={18} /> : <Play size={18} />}
          </button>
          {!compact && (
            <>
              <button type="button" className="knob" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous step"><SkipBack size={16} /></button>
              <button type="button" className="knob" onClick={() => go(step + 1)} disabled={step === last} aria-label="Next step"><SkipForward size={16} /></button>
            </>
          )}
          <div className="ticks">
            {frames.map((_, i) => (
              <button type="button" key={i} onClick={() => go(i)} aria-label={`Step ${i + 1} of ${frames.length}`} aria-current={i === step} className={i <= step ? 'tick lit' : 'tick'} />
            ))}
          </div>
          {!compact && (
            <button type="button" className="speed" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)} aria-label={`Playback speed ${speed} times. Change speed`}>{speed}×</button>
          )}
        </div>
      </figure>
    </MotionConfig>
  );
}

export interface Lens { name: string; frames: Frame[]; grow?: number }

/* Two or more ways of looking at the same idea. */
export function Lenses({ lenses, label }: { lenses: Lens[]; label: string }) {
  const [at, setAt] = useState(0);
  const shown = lenses.filter((l) => l.frames.length);
  const lens = shown[at] ?? shown[0];
  if (!lens) return null;
  return (
    <section>
      {shown.length > 1 && (
        <div className="switch mb-3" role="group" aria-label="Choose an animation">
          {shown.map((l, i) => <button type="button" key={l.name} aria-pressed={i === at} onClick={() => setAt(i)}>{l.name}</button>)}
        </div>
      )}
      <Stage key={lens.name} frames={lens.frames} label={`${label}: ${lens.name}`} grow={lens.grow} />
    </section>
  );
}
