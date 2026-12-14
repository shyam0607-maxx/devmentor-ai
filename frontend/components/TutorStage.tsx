'use client';

/* The 3D tutor in her study, with a glass speech bubble. Used on the dashboard and in every lesson. */
import dynamic from 'next/dynamic';
import { Component, ReactNode, RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Tutor } from '@/components/Tutor';
import type { Mouth } from '@/components/Professor3D';

const Professor3D = dynamic(() => import('./Professor3D'), { ssr: false, loading: () => null });

let webgl: boolean | null = null;
const canRender3D = () => (webgl ??= Boolean(document.createElement('canvas').getContext('webgl2')));
const never = () => () => {};

/* If the model can't be downloaded or drawn, the page carries on with the drawn tutor. */
class Fallback extends Component<{ other: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.other : this.props.children; }
}

export function TutorStage({ speaking, bubble, label, className = '', mouth }: { speaking: boolean; bubble: string; label: string; className?: string; mouth?: RefObject<Mouth> }) {
  const [visible, setVisible] = useState(true);
  const reduced = useReducedMotion();
  const solid = useSyncExternalStore(never, canRender3D, () => true);
  const room = useRef<HTMLDivElement>(null);

  // Stop drawing while she is scrolled out of sight.
  useEffect(() => {
    if (!room.current) return;
    const watch = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    watch.observe(room.current);
    return () => watch.disconnect();
  }, []);

  const drawn = <div className="mx-auto h-full max-w-72 pt-6"><Tutor mood={speaking ? 'speaking' : 'idle'} /></div>;
  return (
    <div ref={room} className={`relative ${className}`} role="img" aria-label={label}>
      {solid ? (
        <Fallback other={drawn}>
          <p className="absolute inset-0 grid place-items-center text-muted" aria-hidden="true">Your tutor is arriving…</p>
          <div className="absolute inset-0"><Professor3D speaking={speaking} active={visible} still={Boolean(reduced)} mouth={mouth} /></div>
        </Fallback>
      ) : drawn}
      <p className="bubble" aria-live="polite">{bubble}</p>
    </div>
  );
}
