'use client';

/* The dashboard's welcome: the tutor, a menu of what to do next, the learner's real progress and some encouragement. */
import Link from 'next/link';
import { BarChart3, BookOpen, Boxes, CheckCircle2, Circle, ListChecks, Mic, Trophy } from 'lucide-react';
import { TutorStage } from '@/components/TutorStage';

const MENU = [
  ['/dsa', 'Learn DSA Concepts', BookOpen],
  ['/quiz', 'Practice with Quizzes', ListChecks],
  ['/interview', 'Prepare for Interviews', Mic],
  ['/animations', 'Explore 3D Animations', Boxes],
] as const;

export function TutorHero({ algorithms, fullStack }: { algorithms: number; fullStack: number }) {
  const overall = Math.round((algorithms + fullStack) / 2);
  const rows: [string, number][] = [['Algorithms', Math.round(algorithms)], ['Full stack', Math.round(fullStack)]];
  const circumference = 2 * Math.PI * 42;
  return (
    <section className="suite mb-10" aria-label="Your AI tutor">
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <TutorStage speaking={false} label="Your AI tutor, smiling and ready to help" className="h-[26rem] lg:h-auto lg:min-h-[34rem]"
          bubble="Hello! I’m your AI Tutor. Let’s learn, practice and grow together!" />
        <div className="flex flex-col justify-center gap-4 p-4 sm:p-6">
          <div className="holo">
            <h2 className="title mb-3">What would you like to do?</h2>
            <nav aria-label="Next steps" className="grid gap-2.5">
              {MENU.map(([href, label, Icon]) => (
                <Link key={href} href={href} className="holo-row"><Icon size={22} className="flex-none text-accent" aria-hidden="true" />{label}</Link>
              ))}
            </nav>
          </div>
          <div className="holo flex flex-wrap items-center gap-5">
            <div className="w-full"><h2 className="text-xl font-semibold">Your Learning Journey</h2></div>
            <svg viewBox="0 0 100 100" className="w-28 flex-none" role="img" aria-label={`${overall}% overall`}>
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(255 255 255 / .14)" strokeWidth="9" />
              <circle cx="50" cy="50" r="42" fill="none" stroke="#35d6ff" strokeWidth="9" strokeLinecap="round" transform="rotate(-90 50 50)"
                strokeDasharray={`${(circumference * overall) / 100} ${circumference}`} style={{ filter: 'drop-shadow(0 0 5px #35d6ff)' }} />
              <text x="50" y="58" textAnchor="middle" fill="#eaf4ff" fontSize="26" fontWeight="700">{overall}%</text>
            </svg>
            <ul className="min-w-40 flex-1 space-y-2">
              {rows.map(([label, value]) => (
                <li key={label} className="flex items-center gap-2">
                  {value >= 100 ? <CheckCircle2 size={19} className="flex-none text-accent" aria-label="Complete" /> : <Circle size={19} className="flex-none text-accent" aria-hidden="true" />}
                  <span className="flex-1">{label}</span><span className="tabular-nums text-muted">{value}%</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="holo flex items-center gap-4">
            <Trophy size={44} className="flex-none text-[#ffd35a]" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 8px #ffb300)' }} />
            <div>
              <p className="flex items-center gap-2 text-xl font-semibold text-[#ffd35a]"><BarChart3 size={18} aria-hidden="true" />You’re doing great!</p>
              <p className="text-muted">Keep going towards your goals.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
