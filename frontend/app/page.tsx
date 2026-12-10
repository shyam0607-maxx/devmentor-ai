'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Brand } from '@/components/Site';
import { Stage } from '@/components/Stage';
import { binarySearch } from '@/lib/viz/scenes';

const PATHS: [string, string, string, string][] = [
  ['Data structures and algorithms', 'Eighteen topics, from Big O to bit manipulation. Each one runs step by step in 3D, with code in Java, Python and C++.', '/signup?path=dsa', 'Start with algorithms'],
  ['Full-stack development', 'MongoDB, Express, Node.js, React and Angular in twenty-five modules, with concept maps, examples and interview questions.', '/signup?path=fullstack', 'Start with full stack'],
  ['Mock interviews', 'Maya, your tutor, asks algorithm or full-stack questions aloud. Answer by voice or text, then compare with a model answer.', '/signup', 'Practise an interview'],
];

export default function Home() {
  const frames = useMemo(() => binarySearch(), []);
  return (
    <>
      <header className="shell flex items-center justify-between py-5">
        <Brand />
        <nav className="flex items-center gap-3 sm:gap-5">
          <Link href="/login" className="whitespace-nowrap text-muted hover:text-accent">Log in</Link>
          <Link href="/signup" className="btn !px-3 sm:!px-5">Create account</Link>
        </nav>
      </header>
      <main className="shell">
        <section className="grid items-center gap-12 py-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-24">
          <div>
            <h1 className="display mb-6">Watch the algorithm think.</h1>
            <p className="lede mb-8">DevMentor teaches data structures and full-stack development by running them in front of you, one step at a time.</p>
            <Link href="/signup" className="btn btn-primary">Start learning free</Link>
          </div>
          <Stage frames={frames} label="Binary search for 77" loop compact />
        </section>
        <section className="border-t border-line py-6">
          {PATHS.map(([name, body, href, action]) => (
            <div key={name} className="grid items-center gap-x-10 gap-y-4 border-b border-line py-10 md:grid-cols-[18rem_1fr_auto]">
              <h2 className="title">{name}</h2>
              <p className="text-muted">{body}</p>
              <Link href={href} className="btn">{action}</Link>
            </div>
          ))}
        </section>
      </main>
      <footer className="shell py-10 text-sm text-muted">DevMentor AI</footer>
    </>
  );
}
