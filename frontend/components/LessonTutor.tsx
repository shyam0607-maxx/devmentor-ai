'use client';

/* The tutor's classroom, shown at the top of every module: she explains each section while the board follows. */
import dynamic from 'next/dynamic';
import { Component, ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Tutor } from '@/components/Tutor';
import { lecture } from '@/lib/lecture';
import { createSpeaker } from '@/lib/speech';

const Professor3D = dynamic(() => import('./Professor3D'), { ssr: false, loading: () => null });

let webgl: boolean | null = null;
const canRender3D = () => (webgl ??= Boolean(document.createElement('canvas').getContext('webgl2')));
const never = () => () => {};

/* If the model can't be downloaded or drawn, the lesson carries on with the drawn tutor. */
class Fallback extends Component<{ other: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.other : this.props.children; }
}

export function LessonTutor({ name, description, notes }: { name: string; description: string; notes: string }) {
  const segments = useMemo(() => lecture(name, description, notes), [name, description, notes]);
  const [index, setIndex] = useState(0);
  const [teaching, setTeaching] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [visible, setVisible] = useState(true);
  const reduced = useReducedMotion();
  const solid = useSyncExternalStore(never, canRender3D, () => true);
  const speaker = useRef<ReturnType<typeof createSpeaker>>(null);
  const turn = useRef(0);
  const room = useRef<HTMLDivElement>(null);

  const halt = () => { turn.current++; speaker.current?.stop(); };
  useEffect(() => () => { turn.current++; speaker.current?.stop(); }, []);

  // Stop drawing while she is scrolled out of sight.
  useEffect(() => {
    if (!room.current) return;
    const watch = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    watch.observe(room.current);
    return () => watch.disconnect();
  }, [hidden]);

  /* Speaks from `start` to the end, moving the board along. */
  const teach = async (start: number) => {
    halt();
    const mine = turn.current;
    speaker.current ??= createSpeaker();
    setTeaching(true);
    for (let i = start; i < segments.length; i++) {
      setIndex(i);
      await speaker.current.say(segments[i].speech, { rate: 0.95 });
      if (mine !== turn.current) return;
    }
    setTeaching(false);
  };
  const pause = () => { halt(); setTeaching(false); };
  const go = (i: number) => { if (teaching) teach(i); else setIndex(i); };

  if (hidden) {
    return <button type="button" className="btn mb-5" onClick={() => setHidden(false)}>Show your tutor</button>;
  }

  const drawn = <div className="mx-auto h-full max-w-72 pt-6"><Tutor mood={teaching ? 'speaking' : 'idle'} /></div>;
  const segment = segments[Math.min(index, segments.length - 1)];
  const last = index === segments.length - 1;

  return (
    <section className="stage mb-6" aria-label={`Lesson on ${name} with your tutor`}>
      <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div ref={room} className="relative h-[21rem] sm:h-[27rem]" role="img" aria-label={`Your tutor, ${teaching ? 'explaining the lesson' : 'ready to teach'}`}>
          {solid ? (
            <Fallback other={drawn}>
              <p className="absolute inset-0 grid place-items-center text-muted" aria-hidden="true">Your tutor is arriving…</p>
              <div className="relative h-full"><Professor3D speaking={teaching} active={visible} still={Boolean(reduced)} /></div>
            </Fallback>
          ) : drawn}
        </div>
        <div className="flex flex-col justify-center gap-4 p-5 sm:p-7">
          <div className="rounded-2xl border border-gold/50 bg-black/20 p-5 shadow-[inset_0_0_0_4px_rgb(233_201_135/.08)]">
            <p className="mb-1 text-sm text-gold">Dr. Meera · part {index + 1} of {segments.length}</p>
            <h2 className="title mb-3">{segment.title}</h2>
            <ul className="min-h-28 list-disc space-y-1.5 pl-5 marker:text-gold">
              {segment.points.map((point, i) => <li key={`${index}-${i}`}>{point}</li>)}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="knob" aria-label="Previous part" disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft size={18} /></button>
            <button type="button" className="btn btn-primary" onClick={teaching ? pause : () => teach(last ? 0 : index)}>
              {teaching ? <><Pause size={17} />Pause</> : <><Play size={17} />{index === 0 ? 'Start lesson' : last ? 'Teach again' : 'Continue lesson'}</>}
            </button>
            <button type="button" className="knob" aria-label="Next part" disabled={last} onClick={() => go(index + 1)}><ChevronRight size={18} /></button>
            <button type="button" className="chip ml-auto" onClick={() => { pause(); setHidden(true); }}>Hide tutor</button>
          </div>
          {teaching && <p className="max-h-24 overflow-y-auto text-sm text-muted">{segment.speech}</p>}
        </div>
      </div>
    </section>
  );
}
