/* Maya, the interview tutor: a drawn portrait that blinks, breathes, and moves her mouth while speaking. */
export type TutorMood = 'idle' | 'speaking' | 'listening';

export function Tutor({ mood = 'idle' }: { mood?: TutorMood }) {
  const label = mood === 'speaking' ? 'Maya, your tutor, speaking' : mood === 'listening' ? 'Maya, your tutor, listening' : 'Maya, your tutor';
  return (
    <svg viewBox="0 0 320 340" className={`tutor ${mood}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id="t-skin" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#f6cdb0" /><stop offset="1" stopColor="#e3a888" />
        </linearGradient>
        <linearGradient id="t-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5a3428" /><stop offset=".55" stopColor="#2f1a17" /><stop offset="1" stopColor="#1d0f10" />
        </linearGradient>
        <linearGradient id="t-coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5345d6" /><stop offset="1" stopColor="#2b2182" />
        </linearGradient>
        <radialGradient id="t-halo" cx=".5" cy=".4" r=".6">
          <stop offset="0" stopColor="#6c5ce0" /><stop offset="1" stopColor="#26235f" />
        </radialGradient>
        <clipPath id="t-frame"><circle cx="160" cy="170" r="150" /></clipPath>
      </defs>

      <circle cx="160" cy="170" r="150" fill="url(#t-halo)" />
      {mood !== 'idle' && <circle className="ring" cx="160" cy="170" r="151" fill="none" stroke={mood === 'speaking' ? '#e9c987' : '#6fe3be'} strokeWidth="3" />}
      <circle cx="160" cy="170" r="150" fill="none" stroke="#e9c987" strokeWidth="2" />

      <g clipPath="url(#t-frame)">
        <g className="breathe">
          {/* hair behind the shoulders */}
          <path d="M160 44c-62 0-92 46-92 106 0 52 4 92-20 132 34 16 70 8 82-8l60 0c14 18 52 24 84 8-26-38-22-80-22-132 0-60-30-106-92-106Z" fill="url(#t-hair)" />

          {/* shoulders, blouse and jacket */}
          <path d="M46 340c4-52 30-72 72-84l42-10 42 10c42 12 68 32 72 84Z" fill="url(#t-coat)" />
          <path d="M126 254l34 66 34-66-34-12Z" fill="#f7f5ff" />
          <path d="M124 253l36 70-14 17h-18l-22-62Z" fill="#41349f" />
          <path d="M196 253l-36 70 14 17h18l22-62Z" fill="#41349f" />
          <path d="M139 262q21 22 42 0" fill="none" stroke="#e9c987" strokeWidth="2" />
          <circle cx="160" cy="274" r="4" fill="#e9c987" />

          <g className="head">
            <path d="M138 206h44v38q-22 24-44 0Z" fill="#dc9f80" />
            <ellipse cx="102" cy="160" rx="9" ry="14" fill="#e8b093" />
            <ellipse cx="218" cy="160" rx="9" ry="14" fill="#e8b093" />
            <circle cx="102" cy="178" r="4.5" fill="#e9c987" />
            <circle cx="218" cy="178" r="4.5" fill="#e9c987" />
            <path d="M160 76c-38 0-58 28-58 72 0 48 30 80 58 80s58-32 58-80c0-44-20-72-58-72Z" fill="url(#t-skin)" />

            {/* fringe and side locks */}
            <path d="M99 160c-8-58 18-100 66-100 40 0 62 30 58 96-8-18-12-34-14-48-22 4-58-4-74-22-4 24-16 48-36 74Z" fill="url(#t-hair)" />
            <path d="M106 112c-10 26-12 62-2 96-16-20-22-58-14-90Z" fill="url(#t-hair)" />
            <path d="M214 112c10 26 12 62 2 96 16-20 22-58 14-90Z" fill="url(#t-hair)" />
            <path d="M128 78q26-16 62-2" fill="none" stroke="#8a5742" strokeWidth="3" strokeLinecap="round" opacity=".7" />

            {/* brows and eyes */}
            <path d="M118 138q14-9 28-2M174 136q14-7 28 2" fill="none" stroke="#4a2a20" strokeWidth="3.5" strokeLinecap="round" />
            {[134, 186].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="156" rx="11" ry="7" fill="#fff" />
                <circle cx={x} cy="156" r="5.6" fill="#4b2c1f" />
                <circle cx={x} cy="156" r="2.6" fill="#160b08" />
                <circle cx={x + 2} cy="154" r="1.6" fill="#fff" />
                <path d={`M${x - 12} 154q12-10 24 0`} fill="none" stroke="#2f1a17" strokeWidth="2.4" strokeLinecap="round" />
                <g className="lids">
                  <ellipse cx={x} cy="155" rx="13" ry="8.5" fill="#edb999" />
                  <path d={`M${x - 11} 157q11 6 22 0`} fill="none" stroke="#2f1a17" strokeWidth="2" strokeLinecap="round" />
                </g>
              </g>
            ))}
            {/* glasses */}
            <g fill="#fff" fillOpacity=".07" stroke="#e9c987" strokeWidth="2">
              <rect x="115" y="143" width="38" height="27" rx="12" />
              <rect x="167" y="143" width="38" height="27" rx="12" />
              <path d="M153 152q7-4 14 0M115 151l-12-3M205 151l12-3" fill="none" />
            </g>

            <path d="M160 160q-3 16-7 22 6 5 13 1" fill="none" stroke="#c4876a" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="126" cy="184" rx="11" ry="6" fill="#ec8f86" opacity=".35" />
            <ellipse cx="194" cy="184" rx="11" ry="6" fill="#ec8f86" opacity=".35" />

            {/* mouth */}
            {mood === 'speaking' ? (
              <g className="talk">
                <ellipse cx="160" cy="201" rx="15" ry="10" fill="#6d1f2c" />
                <path d="M148 196q12-5 24 0l-2 3q-10 2-20 0Z" fill="#fff" />
                <ellipse cx="160" cy="201" rx="15" ry="10" fill="none" stroke="#bb4a5a" strokeWidth="3" />
              </g>
            ) : (
              <>
                <path d="M143 197q8-5 17-1 9-4 17 1-8 13-17 13t-17-13Z" fill="#bb4a5a" />
                <path d="M144 198q16 7 32 0" fill="none" stroke="#7d2635" strokeWidth="1.6" />
              </>
            )}
          </g>
        </g>
      </g>
    </svg>
  );
}
