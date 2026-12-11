'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Header, Loading } from '@/components/Site';
import { Code, Notes } from '@/components/Reading';
import { Lenses, Viewer } from '@/components/Stage';
import { story } from '@/lib/viz/stories';
import { Celebration } from '@/lib/celebration';
import { apiCall } from '@/lib/api';
import { LESSONS } from '@/lib/lessons';
import { LessonTutor } from '@/components/LessonTutor';
import { SCENES, queueFrame, stackFrame } from '@/lib/viz/scenes';

interface Topic {
  name: string; description: string; notes: string;
  codeExamples: Record<string, string>;
  timeComplexity: string; spaceComplexity: string; difficulty: string;
}

/* Scenes where block height follows the number on it, in 3D. */
const BARS: Record<string, number> = { 'merge-sort': 40, 'arrays-basics': 40, 'binary-search': 16 };

const LANGUAGES: [string, string][] = [['java', 'Java'], ['python', 'Python'], ['cpp', 'C++']];

/* Hands-on stack and queue: the learner drives the same board. */
function Playground({ kind }: { kind: 'stacks' | 'queues' }) {
  const stack = kind === 'stacks';
  const max = stack ? 6 : 8;
  const nextId = useRef(3);
  const [items, setItems] = useState([{ id: 'p0', v: 10 }, { id: 'p1', v: 20 }, { id: 'p2', v: 30 }]);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState('Add or remove a value and watch where it goes.');
  const [peek, setPeek] = useState(false);
  const act = (next: typeof items, note: string, peeking = false) => { setItems(next); setMessage(note); setPeek(peeking); };
  const out = stack ? items[items.length - 1] : items[0];

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const v = Number(value);
    if (!value.trim() || !Number.isInteger(v)) return setMessage('Type a whole number first.');
    if (items.length >= max) return setMessage(`This board holds ${max}. Remove one first.`);
    act([...items, { id: `p${nextId.current++}`, v }], `${stack ? 'Pushed' : 'Enqueued'} ${v}.`);
    setValue('');
  };
  const remove = () => {
    if (!out) return setMessage('Nothing to remove.');
    act(stack ? items.slice(0, -1) : items.slice(1), `${stack ? 'Popped' : 'Dequeued'} ${out.v}.`);
  };

  return (
    <section className="mt-16">
      <h2 className="title mb-4">Try it yourself</h2>
      <div className="stage">
        <Viewer frame={(stack ? stackFrame : queueFrame)(items, message, peek)} label={stack ? 'Your stack' : 'Your queue'} view={stack ? [230, 40, 360, 380] : [60, 110, 680, 210]} />
        <p className="stage-caption" aria-live="polite">{message}</p>
        <form onSubmit={add} className="flex flex-wrap justify-center gap-3 px-4 pb-4">
          <input className="field !w-32" inputMode="numeric" maxLength={4} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Value" placeholder="Value" />
          <button type="submit" className="btn btn-primary">{stack ? 'Push' : 'Enqueue'}</button>
          <button type="button" className="btn" onClick={remove}>{stack ? 'Pop' : 'Dequeue'}</button>
          <button type="button" className="btn" onClick={() => (out ? act(items, `Next out is ${out.v}.`, true) : setMessage('It is empty.'))}>Peek</button>
          <button type="button" className="btn" onClick={() => act([], 'Cleared.')}>Clear</button>
        </form>
      </div>
    </section>
  );
}

function Lesson({ slug }: { slug: string }) {
  const router = useRouter();
  const index = LESSONS.findIndex((l) => l.slug === slug);
  const lesson = LESSONS[index];
  const previous = LESSONS[index - 1], next = LESSONS[index + 1];
  const [topic, setTopic] = useState<Topic | null>(null);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('java');
  const [celebrating, setCelebrating] = useState(false);
  const [saveError, setSaveError] = useState('');
  const frames = useMemo(() => SCENES[slug]?.(), [slug]);

  useEffect(() => {
    if (!lesson) return;
    if (!localStorage.getItem('token')) { router.push('/login'); return; }
    apiCall(`/dsa/topic/${lesson.module}/${lesson.slug}`)
      .then(setTopic)
      .catch((err) => setError(err instanceof Error ? err.message : 'The request failed.'));
  }, [lesson, router]);

  const complete = async () => {
    setSaveError('');
    try {
      await apiCall('/users/complete-topic', { method: 'POST', body: JSON.stringify({ topicId: slug, moduleNumber: lesson.module }) });
      setCelebrating(true);
    } catch {
      setSaveError("Your progress wasn't saved. Check your connection and try again.");
    }
  };

  if (!lesson || error) {
    return (
      <>
        <Header />
        <main className="shell py-24">
          <h1 className="display mb-4">{lesson ? "This lesson didn't load" : 'No such topic'}</h1>
          <p className="lede mb-8">{error || 'Pick a topic from the list.'}</p>
          <Link href="/dsa" className="btn btn-primary">All topics</Link>
        </main>
      </>
    );
  }
  if (!topic) return <Loading label="Opening the lesson…" />;

  return (
    <>
      <Celebration isActive={celebrating} onComplete={() => { setCelebrating(false); router.push(next ? `/dsa/${next.slug}` : '/dsa'); }} />
      <Header />
      <main className="shell py-7">
        <p className="text-muted"><Link href="/dsa" className="hover:text-accent">Algorithms</Link> / Topic {index + 1} of {LESSONS.length}</p>
        <h1 className="title mt-2 mb-1 md:!text-5xl">{topic.name}</h1>
        <p className="lede">{topic.description}</p>
        <dl className="mt-4 mb-5 flex flex-wrap gap-x-12 gap-y-2 border-y border-line py-2">
          {[['Level', topic.difficulty], ['Time', topic.timeComplexity], ['Space', topic.spaceComplexity]].map(([k, v]) => (
            <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="text-accent">{v}</dd></div>
          ))}
        </dl>

        <LessonTutor name={topic.name} description={topic.description} notes={topic.notes} />

        <Lenses label={topic.name} lenses={[
          { name: 'Step by step', frames: frames ?? [], grow: BARS[slug] },
          { name: 'Everyday picture', frames: story(slug) },
        ]} />
        {(slug === 'stacks' || slug === 'queues') && <Playground kind={slug} />}

        <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <article className="min-w-0"><Notes source={topic.notes} /></article>
          <aside className="panel h-fit lg:sticky lg:top-6">
            <h2 className="text-xl mb-3">At a glance</h2>
            <dl>
              {lesson.facts.map(([k, v]) => (
                <div key={k} className="border-t border-line py-3"><dt className="text-accent">{k}</dt><dd className="text-sm text-muted">{v}</dd></div>
              ))}
            </dl>
          </aside>
        </div>

        <section className="mt-16">
          <h2 className="title mb-4">The code</h2>
          <Code code={topic.codeExamples[language] ?? ''}>
            <div className="flex gap-1">
              {LANGUAGES.map(([id, name]) => (
                <button type="button" key={id} onClick={() => setLanguage(id)} aria-pressed={language === id}
                  className={`rounded-full px-4 py-1 text-sm ${language === id ? 'bg-accent text-white' : 'text-muted hover:text-ink'}`}>{name}</button>
              ))}
            </div>
          </Code>
        </section>

        {saveError && <p role="alert" className="mt-8 text-bad">{saveError}</p>}
        <nav className="mt-12 flex flex-wrap justify-between gap-4 border-t border-line pt-8">
          <Link href={previous ? `/dsa/${previous.slug}` : '/dsa'} className="btn">{previous ? 'Previous topic' : 'All topics'}</Link>
          <button type="button" onClick={complete} className="btn btn-primary">Mark as complete</button>
        </nav>
      </main>
    </>
  );
}

function Route() {
  const slug = String(useParams()?.topic ?? '');
  return <Lesson key={slug} slug={slug} />;
}

export default function TopicPage() {
  return <Suspense fallback={<Loading label="Opening the lesson…" />}><Route /></Suspense>;
}
