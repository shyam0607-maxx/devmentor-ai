'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header, Loading } from '@/components/Site';
import { Viewer } from '@/components/Stage';
import { Celebration } from '@/lib/celebration';
import { LABS, Lab, Step } from '@/lib/viz/labs';
import type { Frame } from '@/lib/viz/types';

function Playground({ lab }: { lab: Lab }) {
  const [state, setState] = useState(() => lab.start());
  const [message, setMessage] = useState(lab.how);
  const [queue, setQueue] = useState<Frame[]>([]); // frames still to be played
  const [input, setInput] = useState('');
  const [won, setWon] = useState(false);
  const pendingWin = useRef(false);

  useEffect(() => {
    if (!queue.length) return;
    const timer = setTimeout(() => setQueue((q) => q.slice(1)), 1100);
    return () => clearTimeout(timer);
  }, [queue]);

  const busy = queue.length > 0;
  const apply = (step: Step<unknown> | null) => {
    if (!step) return;
    setState(step.state);
    setMessage(step.message);
    setQueue(step.frames ?? []);
    if (step.win) pendingWin.current = true;
    if (step.win && !step.frames) setWon(true);
  };
  const frame = queue[0] ?? lab.draw(state, message);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!busy) { apply(lab.actions[0].run(state, input)); setInput(''); }
  };

  return (
    <>
      <Celebration isActive={won} title="You solved it" onComplete={() => { pendingWin.current = false; setWon(false); }} />
      <div className="stage">
        <Viewer frame={frame} label={lab.name} view={lab.view} onPick={lab.pick && ((id) => { if (!busy) apply(lab.pick!(state, id)); })} />
        <p className="stage-caption" aria-live="polite">{frame.caption}</p>
        <form onSubmit={submit} className="flex flex-wrap justify-center gap-3 px-4 pb-4">
          {lab.input && (
            <input className="field !w-32" inputMode={lab.input.numeric ? 'numeric' : 'text'} maxLength={8} value={input}
              onChange={(e) => setInput(e.target.value)} aria-label={lab.input.label} placeholder={lab.input.label} />
          )}
          {lab.actions.map((action, i) => (
            <button key={action.name} type={i ? 'button' : 'submit'} className={i ? 'btn' : 'btn btn-primary'} disabled={busy}
              onClick={i ? () => { apply(action.run(state, input)); setInput(''); } : undefined}>
              {action.name}
            </button>
          ))}
          <button type="button" className="btn" onClick={() => { setState(lab.start()); setQueue([]); setMessage(lab.how); }}>Start over</button>
        </form>
      </div>
    </>
  );
}

export default function AnimationsPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [id, setId] = useState(LABS[0].id);
  const lab = LABS.find((l) => l.id === id) ?? LABS[0];

  useEffect(() => {
    if (!localStorage.getItem('token')) router.push('/login');
    else Promise.resolve().then(() => setReady(true));
  }, [router]);

  if (!ready) return <Loading label="Opening the animation studio…" />;

  return (
    <>
      <Header />
      <main className="shell py-8">
        <h1 className="display mb-2">Animations</h1>
        <p className="lede mb-6">Pick one and take over. Click the pieces, drag to turn the view, and see what your move does.</p>
        {(['Algorithms', 'Full stack'] as const).map((group) => (
          <div key={group} className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label={group}>
            <span className="w-24 flex-none text-sm text-muted">{group}</span>
            {LABS.filter((l) => l.group === group).map((l) => (
              <button type="button" key={l.id} aria-pressed={l.id === id} onClick={() => setId(l.id)}
                className={`rounded-xl border px-3.5 py-1.5 text-sm font-semibold ${l.id === id ? 'border-transparent bg-night text-white' : 'border-line bg-surface hover:border-accent'}`}>
                {l.name}
              </button>
            ))}
          </div>
        ))}
        <section className="mt-5">
          <h2 className="title mb-1">{lab.name}</h2>
          <p className="mb-4 text-muted">{lab.how}</p>
          <Playground key={lab.id} lab={lab} />
        </section>
      </main>
    </>
  );
}
