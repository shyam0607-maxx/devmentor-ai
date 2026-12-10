'use client';

import { CSSProperties, useEffect, useRef, useState } from 'react';

interface CelebrationProps {
  isActive: boolean;
  onComplete?: () => void;
  title?: string;
}

const COLOURS = ['#ff7eb6', '#ffb3d1', '#ffd166', '#b9a7ff', '#ff9f6e', '#ffffff'];

function Flowers() {
  const [flowers] = useState(() =>
    Array.from({ length: 70 }, () => ({
      left: Math.random() * 100,
      size: 16 + Math.random() * 28,
      delay: Math.random() * 2.2,
      time: 3 + Math.random() * 2.5,
      sway: -70 + Math.random() * 140,
      spin: -360 + Math.random() * 720,
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
    })));
  return (
    <div className="flowers" aria-hidden="true">
      {flowers.map((f, i) => (
        <svg key={i} viewBox="-20 -20 40 40" width={f.size} height={f.size}
          style={{ left: `${f.left}%`, animationDelay: `${f.delay}s`, animationDuration: `${f.time}s`, '--sway': `${f.sway}px`, '--spin': `${f.spin}deg` } as CSSProperties}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-10" rx="6.5" ry="9.5" fill={f.colour} stroke="#d9588f" strokeOpacity=".35" transform={`rotate(${a})`} />)}
          <circle r="5" fill="#f4b41a" />
        </svg>
      ))}
    </div>
  );
}

/* Flowers fall to mark a finished module, then the lesson moves on. */
export function Celebration({ isActive, onComplete, title = 'Module complete' }: CelebrationProps) {
  const done = useRef(onComplete);
  useEffect(() => { done.current = onComplete; });
  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(() => done.current?.(), 5200);
    return () => clearTimeout(timer);
  }, [isActive]);

  if (!isActive) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-night/40 p-5" role="status">
      <Flowers />
      <div className="panel relative z-10 max-w-sm text-center">
        <p className="font-display text-3xl">{title}</p>
        <p className="mt-2 mb-5 text-muted">Lovely work. Every one you finish makes the next one easier.</p>
        <button type="button" className="btn btn-primary" onClick={() => done.current?.()} autoFocus>Keep learning</button>
      </div>
    </div>
  );
}
