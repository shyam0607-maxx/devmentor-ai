'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { Header, Loading } from '@/components/Site';
import { TECHNOLOGIES } from '@/lib/catalog';
import { useCompletedModules } from '@/lib/progress';

function TechContent() {
  const techId = String(useParams()?.techId ?? '');
  const tech = TECHNOLOGIES.find((t) => t.id === techId);
  const done = useCompletedModules();

  return (
    <>
      <Header />
      <main className="shell py-14">
        <p className="text-muted"><Link href="/fs-learning" className="hover:text-accent">Full stack</Link></p>
        <h1 className="display mt-3 mb-4">{tech?.name ?? 'No such technology'}</h1>
        <p className="lede mb-10">{tech?.description ?? 'Pick one from the full stack list.'}</p>
        <ol className="max-w-3xl border-t border-line">
          {tech?.modules.map((m) => (
            <li key={m.id}>
              <Link href={`/fs-learning/${tech.id}/${m.id}`} className="row">
                <span className="font-display text-2xl">{m.name}</span>
                <span className={`text-sm ${done.has(`${techId}-${m.id}`) ? 'font-bold text-good' : 'text-muted'}`}>{done.has(`${techId}-${m.id}`) ? 'Completed ✓' : `Module ${m.id}`}</span>
              </Link>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

export default function TechPage() {
  return <Suspense fallback={<Loading label="Loading modules…" />}><TechContent /></Suspense>;
}
