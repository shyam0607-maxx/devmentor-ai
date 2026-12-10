'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from 'framer-motion';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { Frame, View, fit } from '@/lib/viz/types';

const SPRING = { type: 'spring', stiffness: 150, damping: 22 } as const;

/* Draws one frame. Shapes are keyed by id, so they glide between frames. */
export function Board({ frame, label, view = [0, 0, 800, 420] }: { frame: Frame; label: string; view?: View }) {
  const arrow = `arrow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg viewBox={view.join(' ')} style={{ minWidth: view[2] * 0.55 }} className="board" role="img" aria-label={`${label}. ${frame.caption}`}>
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
          <motion.g
            key={n.id}
            initial={{ opacity: 0, x: n.x, y: n.y - 14 }}
            animate={{ opacity: 1, x: n.x, y: n.y }}
            exit={{ opacity: 0 }}
            transition={SPRING}
          >
            <g className={`node t-${n.tone}`}>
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

/* Starts a scrollable board in the middle rather than at its left edge. */
export const centre = (el: HTMLDivElement | null) => {
  if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
};

/* The player: autoplays once when scrolled into view, with full manual control. */
export function Stage({ frames, label, loop = false, compact = false }: { frames: Frame[]; label: string; loop?: boolean; compact?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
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
    const wait = (step >= last ? 3200 : 1700) / speed;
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
        <div ref={centre} className="stage-scroll">
          <Board frame={frames[step]} label={label} view={view} />
        </div>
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
