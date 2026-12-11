'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { Header, Loading } from '@/components/Site';
import { Celebration } from '@/lib/celebration';
import { completeModule, useCompletedModules } from '@/lib/progress';
import { taughtFaqs } from '@/lib/interview';
import { Code, Notes } from '@/components/Reading';
import { Lenses } from '@/components/Stage';
import { LessonTutor } from '@/components/LessonTutor';
import { story } from '@/lib/viz/stories';
import { TECHNOLOGIES } from '@/lib/catalog';
import { conceptMap } from '@/lib/viz/conceptMaps';
import { MODULE_DATA_COMPLETE } from '@/app/fs-learning/modulesData';

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-6 py-4 text-left hover:text-accent">
        <span>{q}</span>
        <motion.span animate={{ rotate: open ? 45 : 0 }} className="flex-none text-accent"><Plus size={18} /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <p className="max-w-[68ch] pb-5 text-muted">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Module({ techId, moduleId }: { techId: string; moduleId: string }) {
  const tech = TECHNOLOGIES.find((t) => t.id === techId);
  const router = useRouter();
  const [celebrating, setCelebrating] = useState(false);
  const done = useCompletedModules().has(`${techId}-${moduleId}`);
  const data = MODULE_DATA_COMPLETE[techId]?.[moduleId];
  const frames = useMemo(() => conceptMap(`${techId}-${moduleId}`), [techId, moduleId]);
  const number = Number(moduleId);
  const next = number < 5 ? `/fs-learning/${techId}/${number + 1}` : Number(techId) < 5 ? `/fs-learning/${Number(techId) + 1}/1` : '/fs-learning';
  const name = tech?.modules.find((m) => m.id === moduleId)?.name;

  return (
    <>
      <Header />
      <Celebration isActive={celebrating} onComplete={() => { setCelebrating(false); router.push(next); }} />
      <main className="shell py-12">
        <p className="text-muted">
          <Link href={`/fs-learning/${techId}`} className="hover:text-accent">{tech?.name ?? 'Full stack'}</Link> / Module {moduleId} of 5
        </p>
        <h1 className="display mt-3 mb-4">{data?.title ?? name ?? 'No such module'}</h1>
        <p className="lede mb-10">{data?.description ?? "The notes for this module haven't been written yet."}</p>

        {data && <LessonTutor name={`${tech?.name}: ${data.title}`} description={data.description} notes={data.notes} />}

        <Lenses label={name ?? 'Module'} lenses={[
          { name: 'How it flows', frames: story(`${techId}-${moduleId}`) },
          { name: 'Concept map', frames },
        ]} />

        {data && (
          <>
            <article className="mt-16"><Notes source={data.notes} /></article>
            {data.examples?.length > 0 && (
              <section className="mt-16">
                <h2 className="title mb-6">Code examples</h2>
                <div className="space-y-8">
                  {data.examples.map((ex: { title: string; code: string; output: string }, i: number) => (
                    <div key={i}>
                      <h3 className="mb-3 text-xl text-accent">{ex.title}</h3>
                      <Code code={ex.code} />
                      {ex.output && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-sm text-muted hover:text-accent">Show expected output</summary>
                          <pre className="code">{ex.output}</pre>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {data.faqs?.length > 0 && (
              <section className="mt-16">
                <h2 className="title mb-4">Interview questions</h2>
                <div className="border-t border-line">{taughtFaqs<{ q: string; a: string }>(techId, moduleId, data.faqs).map((f) => <Faq key={f.q} {...f} />)}</div>
              </section>
            )}
          </>
        )}

        <nav className="mt-14 flex flex-wrap justify-between gap-4 border-t border-line pt-8">
          <Link href={`/fs-learning/${techId}`} className="btn">All {tech?.name} modules</Link>
          <div className="flex flex-wrap gap-3">
            <Link href={next} className="btn">Next module</Link>
            {data && (
              <button type="button" className="btn btn-primary" onClick={() => { completeModule(`${techId}-${moduleId}`); setCelebrating(true); }}>
                {done ? 'Completed. Celebrate again' : 'Mark as complete'}
              </button>
            )}
          </div>
        </nav>
      </main>
    </>
  );
}

function Route() {
  const params = useParams();
  const techId = String(params?.techId ?? ''), moduleId = String(params?.moduleId ?? '');
  return <Module key={`${techId}-${moduleId}`} techId={techId} moduleId={moduleId} />;
}

export default function ModulePage() {
  return <Suspense fallback={<Loading label="Loading module…" />}><Route /></Suspense>;
}
