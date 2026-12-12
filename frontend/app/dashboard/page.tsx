'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { getUserProgress } from '@/lib/api';
import { Header, Loading } from '@/components/Site';
import { useCompletedModules } from '@/lib/progress';
import { TutorHero } from '@/components/TutorHero';

interface Progress {
  dsaProgress: { overallProgress: number };
  fullStackProgress?: { overallProgress: number };
  mockInterviewHistory?: { topic: string; difficulty: string; score: number }[];
}

/* Progress as a watch-style dial. */
function Dial({ value }: { value: number }) {
  return (
    <svg viewBox="0 0 120 120" className="w-36 flex-none" role="img" aria-label={`${value}% complete`}>
      <circle cx="60" cy="60" r="54" fill="none" stroke="var(--color-line)" strokeWidth="6" strokeDasharray="1.5 5.2" />
      <motion.circle cx="60" cy="60" r="45" fill="none" stroke="var(--color-gold)" strokeWidth="4" strokeLinecap="round"
        transform="rotate(-90 60 60)" initial={{ pathLength: 0 }} animate={{ pathLength: value / 100, opacity: value ? 1 : 0 }}
        transition={{ duration: 1.4, ease: 'easeOut' }} />
      <text x="60" y="68" textAnchor="middle" fill="var(--color-ink)" fontSize="24" style={{ fontFamily: 'var(--font-display)' }}>{Math.round(value)}%</text>
    </svg>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [progress, setProgress] = useState<Progress | null>(null);
  const fullStack = (useCompletedModules().size / 25) * 100;

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      router.push('/login');
      return;
    }
    getUserProgress()
      .then((data) => {
        setName(JSON.parse(localStorage.getItem('user') ?? '{}').name ?? '');
        setProgress(data);
      })
      .catch((err) => {
        console.error('Failed to load progress:', err);
        localStorage.removeItem('token');
        router.push('/login');
      });
  }, [router]);

  if (!progress) return <Loading label="Loading your progress…" />;

  const interviews = progress.mockInterviewHistory ?? [];

  return (
    <>
      <Header />
      <main className="shell py-14">
        <h1 className="display mb-8">{name ? `Welcome back, ${name}` : 'Welcome back'}</h1>
        <TutorHero algorithms={progress.dsaProgress.overallProgress || 0} fullStack={fullStack} />
        <div className="grid gap-6 md:grid-cols-2">
          {[
            ['Algorithms', progress.dsaProgress.overallProgress || 0, 'Eighteen topics, run step by step.', '/dsa', 'Continue algorithms'],
            ['Full stack', fullStack, 'Twenty-five modules across five technologies.', '/fs-learning', 'Continue full stack'],
          ].map(([title, value, body, href, action]) => (
            <section key={title} className="panel flex flex-wrap items-center gap-7">
              <Dial value={Number(value)} />
              <div className="min-w-48 flex-1">
                <h2 className="title mb-2">{title}</h2>
                <p className="mb-5 text-muted">{body}</p>
                <Link href={String(href)} className="btn btn-primary">{action}</Link>
              </div>
            </section>
          ))}
        </div>

        <section className="mt-16">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <h2 className="title">Mock interviews</h2>
            <Link href="/interview" className="btn">Start an interview</Link>
          </div>
          {interviews.length ? (
            <ul className="border-t border-line">
              {interviews.slice(0, 5).map((it, i) => (
                <li key={i} className="flex justify-between gap-4 border-b border-line py-4">
                  <span>{it.topic} <span className="text-muted">({it.difficulty})</span></span>
                  <span className="text-accent tabular-nums">{it.score}/100</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t border-line py-6 text-muted">No interviews yet. Pick a topic and your scores will be listed here.</p>
          )}
        </section>
      </main>
    </>
  );
}
