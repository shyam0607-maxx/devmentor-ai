'use client';

/* The tutor's study, shown at the top of every module: she explains each section while the panel follows. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Mouth } from '@/components/Professor3D';
import { ChevronLeft, ChevronRight, Minus, Pause, Play, Plus } from 'lucide-react';
import { TutorStage } from '@/components/TutorStage';
import { lecture } from '@/lib/lecture';
import { createSpeaker } from '@/lib/speech';

export function LessonTutor({ name, description, notes }: { name: string; description: string; notes: string }) {
  const segments = useMemo(() => lecture(name, description, notes), [name, description, notes]);
  const [index, setIndex] = useState(0);
  const [teaching, setTeaching] = useState(false);
  const [hidden, setHidden] = useState(false);
  const speaker = useRef<ReturnType<typeof createSpeaker>>(null);
  const turn = useRef(0);
  const mouth = useRef<Mouth>({ level: 0, at: 0 });
  const [speed, setSpeed] = useState(() => (typeof window === 'undefined' ? 1.15 : Number(localStorage.getItem('tutorSpeed')) || 1.15));
  const rate = useRef(speed);

  const halt = () => { turn.current++; speaker.current?.stop(); };
  useEffect(() => () => { turn.current++; speaker.current?.stop(); }, []);

  /* Speaks from `start` to the end, moving the panel along. */
  const teach = async (start: number) => {
    halt();
    const mine = turn.current;
    speaker.current ??= createSpeaker();
    setTeaching(true);
    for (let i = start; i < segments.length; i++) {
      setIndex(i);
      await speaker.current.say(segments[i].speech, { rate: () => rate.current, onWord: (length) => { mouth.current = { level: Math.min(1, 0.45 + length * 0.09), at: performance.now() }; } });
      if (mine !== turn.current) return;
    }
    setTeaching(false);
  };
  /* Applies from the next sentence, since a sentence already being spoken can't change pace. */
  const faster = (by: number) => {
    const next = Math.round(Math.min(2, Math.max(0.7, rate.current + by)) * 100) / 100;
    rate.current = next;
    setSpeed(next);
    localStorage.setItem('tutorSpeed', String(next));
  };
  const pause = () => { halt(); setTeaching(false); };
  const go = (i: number) => { if (teaching) teach(i); else setIndex(i); };

  if (hidden) {
    return <button type="button" className="btn mb-5" onClick={() => setHidden(false)}>Show your tutor</button>;
  }

  const segment = segments[Math.min(index, segments.length - 1)];
  const last = index === segments.length - 1;
  const bubble = teaching ? `Let’s look at: ${segment.title}` : index === 0 ? 'Hello! I’m your AI Tutor. Let’s learn, practice and grow together!' : `Ready when you are. Next: ${segment.title}`;

  return (
    <section className="suite mb-6" aria-label={`Lesson on ${name} with your tutor`}>
      <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <TutorStage speaking={teaching} mouth={mouth} bubble={bubble} className="h-[24rem] sm:h-[29rem] lg:h-auto lg:min-h-[29rem]" label={`Your AI tutor, ${teaching ? 'explaining the lesson' : 'ready to teach'}`} />
        <div className="flex flex-col justify-center gap-4 p-5 sm:p-7">
          <div className="holo">
            <p className="mb-1 text-sm text-accent">Dr. Meera · part {index + 1} of {segments.length}</p>
            <h2 className="title mb-3">{segment.title}</h2>
            <ul className="min-h-24 list-disc space-y-1.5 pl-5 marker:text-accent">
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
          <div className="flex items-center gap-2 text-sm text-muted" role="group" aria-label="Tutor speaking speed">
            <span>Speed</span>
            <button type="button" className="knob" aria-label="Slower" disabled={speed <= 0.7} onClick={() => faster(-0.1)}><Minus size={16} /></button>
            <output className="w-12 text-center tabular-nums text-ink" aria-live="polite">{speed.toFixed(2).replace(/0$/, '')}×</output>
            <button type="button" className="knob" aria-label="Faster" disabled={speed >= 2} onClick={() => faster(0.1)}><Plus size={16} /></button>
          </div>
          {teaching && <p className="max-h-24 overflow-y-auto text-sm text-muted">{segment.speech}</p>}
        </div>
      </div>
    </section>
  );
}
