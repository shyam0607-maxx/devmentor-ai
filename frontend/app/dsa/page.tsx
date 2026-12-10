'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getDSATopics } from '@/lib/api';
import { Header, Loading } from '@/components/Site';
import { LESSONS } from '@/lib/lessons';

interface Topic {
  id: string;
  name: string;
  description?: string;
}

export default function DSAPage() {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[] | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      router.push('/login');
      return;
    }
    getDSATopics()
      .then(setTopics)
      .catch((err) => {
        console.error('Failed to load topics:', err);
        localStorage.removeItem('token');
        router.push('/login');
      });
  }, [router]);

  if (!topics) return <Loading label="Loading topics…" />;

  return (
    <>
      <Header />
      <main className="shell py-14">
        <h1 className="display mb-4">Algorithms</h1>
        <p className="lede mb-12">Work down the list in order. Each topic builds on the ones above it.</p>
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {LESSONS.map((lesson, i) => {
            const topic = topics.find((t) => t.id === lesson.slug);
            if (!topic) return null;
            return (
              <li key={lesson.slug}>
                <Link href={`/dsa/${lesson.slug}`} className="panel h-full">
                  <span className="font-display text-3xl text-gold">{i + 1}</span>
                  <span className="mt-3 block font-display text-xl leading-snug">{topic.name}</span>
                  <span className="mt-1 block text-sm text-muted">{topic.description}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </main>
    </>
  );
}
