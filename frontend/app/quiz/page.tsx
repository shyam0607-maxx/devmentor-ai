'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X } from 'lucide-react';
import { Header, Loading } from '@/components/Site';
import { Celebration } from '@/lib/celebration';
import { QUIZ_TOPICS, QuizTopic } from '@/lib/quizQuestions';

const shuffle = <T,>(list: T[]) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const deal = (topic: QuizTopic) =>
  shuffle(topic.items).map(([question, right, ...wrong]) => ({ question, right, choices: shuffle([right, ...wrong]) }));

/* Best scores stay in this browser, kept apart for each account. */
function scoreKey() {
  try {
    const user = JSON.parse(localStorage.getItem('user') ?? '{}');
    return `quizBest:${user.id ?? user.email ?? 'guest'}`;
  } catch {
    return 'quizBest:guest';
  }
}
function readScores(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(scoreKey()) ?? '{}');
  } catch {
    return {};
  }
}

function Quiz({ topic, onFinish, onLeave }: { topic: QuizTopic; onFinish: (score: number) => void; onLeave: () => void }) {
  const [questions, setQuestions] = useState(() => deal(topic));
  const [picks, setPicks] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [party, setParty] = useState(false);

  const score = questions.filter((q, i) => picks[i] === q.right).length;
  const current = questions[index];
  const picked = picks[index];
  const last = index === questions.length - 1;

  const advance = () => {
    if (!last) { setIndex(index + 1); return; }
    setDone(true);
    setParty(score === questions.length);
    onFinish(score);
  };
  const retry = () => {
    setQuestions(deal(topic));
    setPicks([]);
    setIndex(0);
    setDone(false);
  };

  if (done) {
    return (
      <>
        <Celebration isActive={party} title="Full marks" onComplete={() => setParty(false)} />
        <h1 className="display mb-2">{topic.name}</h1>
        <p className="lede mb-6" role="status">You scored {score} out of {questions.length}.</p>
        <ol className="space-y-3">
          {questions.map((q, i) => (
            <li key={q.question} className="panel !p-5">
              <p className="font-semibold">{q.question}</p>
              <p className={`mt-1 ${picks[i] === q.right ? 'text-good' : 'text-bad'}`}>Your answer: {picks[i]}</p>
              {picks[i] !== q.right && <p className="text-good">Correct answer: {q.right}</p>}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={retry}>Try again</button>
          <button type="button" className="btn" onClick={onLeave}>Choose another topic</button>
        </div>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">{topic.name} · Question {index + 1} of {questions.length}</p>
        <button type="button" className="btn" onClick={onLeave}>Leave quiz</button>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + (picked ? 1 : 0)}>
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${((index + (picked ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>
      <section className="panel">
        <h1 className="title mb-5">{current.question}</h1>
        <div className="grid gap-3">
          {current.choices.map((choice) => {
            const right = picked !== undefined && choice === current.right;
            const wrong = picked === choice && choice !== current.right;
            return (
              <button type="button" key={choice} disabled={picked !== undefined}
                onClick={() => setPicks([...picks, choice])}
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left font-semibold ${right ? 'border-good bg-good/10 text-good' : wrong ? 'border-bad bg-bad/10 text-bad' : `border-line ${picked === undefined ? 'hover:border-accent' : 'text-muted'}`}`}>
                <span>{choice}</span>
                {right && <Check size={18} className="flex-none" aria-label="Correct answer" />}
                {wrong && <X size={18} className="flex-none" aria-label="Your answer, not correct" />}
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex min-h-12 flex-wrap items-center justify-between gap-3">
          <p className={picked === current.right ? 'text-good' : 'text-bad'} role="status">
            {picked === undefined ? '' : picked === current.right ? 'Correct.' : 'Not quite. The correct answer is marked in green.'}
          </p>
          {picked !== undefined && (
            <button type="button" className="btn btn-primary" onClick={advance} autoFocus>{last ? 'See my score' : 'Next question'}</button>
          )}
        </div>
      </section>
    </div>
  );
}

export default function QuizPage() {
  const router = useRouter();
  const [scores, setScores] = useState<Record<string, number> | null>(null);
  const [group, setGroup] = useState<QuizTopic['group']>('Algorithms');
  const [topic, setTopic] = useState<QuizTopic | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('token')) router.push('/login');
    else Promise.resolve().then(() => setScores(readScores()));
  }, [router]);

  if (!scores) return <Loading label="Opening the quiz…" />;

  const finish = (id: string, score: number) => {
    const next = { ...scores, [id]: Math.max(score, scores[id] ?? 0) };
    localStorage.setItem(scoreKey(), JSON.stringify(next));
    setScores(next);
  };

  return (
    <>
      <Header />
      <main className="shell py-8">
        {topic ? (
          <Quiz key={topic.id} topic={topic} onFinish={(score) => finish(topic.id, score)} onLeave={() => setTopic(null)} />
        ) : (
          <>
            <h1 className="display mb-2">Quiz</h1>
            <p className="lede mb-6">Choose a topic and answer five questions. You see right away whether each answer is correct.</p>
            <div className="switch mb-5" role="group" aria-label="Quiz track">
              {(['Algorithms', 'Full stack'] as const).map((g) => (
                <button type="button" key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {QUIZ_TOPICS.filter((t) => t.group === group).map((t) => (
                <button type="button" key={t.id} className="panel !p-5" onClick={() => setTopic(t)}>
                  <span className="mb-2 block font-display text-xl">{t.name}</span>
                  <span className="text-sm font-semibold text-accent">
                    {scores[t.id] === undefined ? 'Start quiz' : `Best score ${scores[t.id]} of ${t.items.length}`}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
