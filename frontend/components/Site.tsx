'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Boxes, Layers, LayoutDashboard, ListChecks, LogOut, Mic, Network } from 'lucide-react';

export function Brand({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-display text-xl sm:gap-3 sm:text-2xl">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <path d="M15 1 28 8.5v13L15 29 2 21.5v-13Z" fill="#3a2eb5" />
        <path d="M15 1 28 8.5 15 16 2 8.5Z" fill="#e9c987" />
        <path d="M15 16v13L2 21.5v-13Z" fill="#5b4ed6" />
      </svg>
      DevMentor
    </Link>
  );
}

const NAV = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/dsa', 'Algorithms', Network],
  ['/fs-learning', 'Full stack', Layers],
  ['/animations', 'Animations', Boxes],
  ['/quiz', 'Quiz', ListChecks],
  ['/interview', 'Interview', Mic],
] as const;

/* A side rail on wide screens, a top bar on small ones. */
export function Header() {
  const router = useRouter();
  const path = usePathname() ?? '';
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };
  return (
    <header className="rail">
      <Brand href="/dashboard" />
      <nav aria-label="Main">
        {NAV.map(([href, name, Icon]) => (
          <Link key={href} href={href} className="rail-link" aria-current={path.startsWith(href) ? 'page' : undefined}>
            <Icon size={18} aria-hidden="true" />{name}
          </Link>
        ))}
      </nav>
      <button type="button" onClick={logout} className="rail-link"><LogOut size={18} aria-hidden="true" />Log out</button>
    </header>
  );
}

export function Loading({ label }: { label: string }) {
  return <div className="min-h-screen grid place-items-center text-muted" role="status">{label}</div>;
}
