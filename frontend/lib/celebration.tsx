'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface CelebrationProps {
  isActive: boolean;
  onComplete?: () => void;
}

/* A burst of brass and celadon points, then on to the next topic. */
export function Celebration({ isActive, onComplete }: CelebrationProps) {
  const done = useRef(onComplete);
  useEffect(() => { done.current = onComplete; });
  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(() => done.current?.(), 2400);
    return () => clearTimeout(timer);
  }, [isActive]);

  if (!isActive) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-lacquer/90" role="status">
      <svg viewBox="-200 -200 400 400" className="col-start-1 row-start-1 w-[min(90vw,34rem)]" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => {
          const a = (i / 36) * Math.PI * 2, r = i % 2 ? 175 : 140;
          return (
            <motion.circle key={i} r={i % 3 ? 3 : 5} fill={i % 2 ? '#d9bc85' : '#8fc7ae'}
              initial={{ cx: 0, cy: 0, opacity: 0 }}
              animate={{ cx: Math.cos(a) * r, cy: Math.sin(a) * r, opacity: [0, 1, 0] }}
              transition={{ duration: 1.8, ease: 'easeOut', delay: (i % 4) * 0.08 }} />
          );
        })}
        <motion.circle r="105" fill="none" stroke="#d9bc85" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1 }} />
      </svg>
      <p className="col-start-1 row-start-1 font-display text-3xl">Topic complete</p>
    </div>
  );
}
