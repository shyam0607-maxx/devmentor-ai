'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function Brand({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-3 font-display text-xl">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="var(--color-brass)">
        <circle cx="14" cy="14" r="12.5" />
        <circle cx="14" cy="14" r="8" strokeDasharray="1.5 2.7" strokeWidth="2.5" />
        <circle cx="14" cy="14" r="2.5" fill="var(--color-brass)" />
      </svg>
      DevMentor
    </Link>
  );
}

export function Header() {
  const router = useRouter();
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };
  return (
    <header className="border-b border-rule">
      <div className="shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
        <Brand href="/dashboard" />
        <nav className="flex flex-wrap items-center gap-5 text-mist">
          <Link href="/dsa" className="hover:text-brass">Algorithms</Link>
          <Link href="/fs-learning" className="hover:text-brass">Full stack</Link>
          <Link href="/interview" className="hover:text-brass">Interview</Link>
          <button type="button" onClick={logout} className="hover:text-garnet">Log out</button>
        </nav>
      </div>
    </header>
  );
}

export function Loading({ label }: { label: string }) {
  return <div className="min-h-screen grid place-items-center text-mist" role="status">{label}</div>;
}
