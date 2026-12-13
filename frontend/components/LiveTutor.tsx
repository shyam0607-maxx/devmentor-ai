'use client';

/*
  The live video tutor (HeyGen LiveAvatar). A real-time avatar that speaks the lesson and answers questions.
  The session token comes from our backend (the API key never reaches the browser), and answers come from
  the existing /ai/tutor route, so she teaches from the lesson on this page. If anything fails, the 3D tutor above still works.
*/
import { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Square, Video, VideoOff, Volume2 } from 'lucide-react';
import type { LiveAvatarSession } from '@heygen/liveavatar-web-sdk';
import { apiCall } from '@/lib/api';
import { lecture } from '@/lib/lecture';
import { chunks } from '@/lib/speech';

type Phase = 'idle' | 'connecting' | 'live';

export function LiveTutor({ name, description, notes }: { name: string; description: string; notes: string }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef<LiveAvatarSession | null>(null);
  const finished = useRef<(() => void) | null>(null);
  const run = useRef(0);

  const end = async () => {
    run.current++;
    finished.current?.();
    const current = session.current;
    session.current = null;
    setPhase('idle');
    setBusy(false);
    try { await current?.stop(); } catch { /* already closed */ }
  };
  useEffect(() => () => { run.current++; session.current?.stop().catch(() => {}); }, []);

  const start = async () => {
    setMessage('');
    setPhase('connecting');
    try {
      const { sessionToken } = await apiCall('/ai/live/token', { method: 'POST' });
      const { LiveAvatarSession, SessionEvent, AgentEventsEnum } = await import('@heygen/liveavatar-web-sdk');
      const live = new LiveAvatarSession(sessionToken, { autoKeepAlive: true, voiceChat: { autoStart: false } });
      live.on(SessionEvent.SESSION_STREAM_READY, () => { if (video.current) live.attach(video.current); });
      live.on(AgentEventsEnum.AVATAR_SPEAK_ENDED, () => finished.current?.());
      live.on(SessionEvent.SESSION_DISCONNECTED, () => {
        if (session.current === live) {
          session.current = null;
          finished.current?.();
          setPhase('idle');
          setBusy(false);
          setMessage('The live session ended. Sandbox sessions last about a minute; start it again any time.');
        }
      });
      session.current = live;
      await live.start();
      setPhase('live');
    } catch (err) {
      session.current = null;
      setPhase('idle');
      setMessage(err instanceof Error && err.message ? `The live tutor isn't available right now (${err.message}). The 3D tutor above still works.` : 'The live tutor is not available right now.');
    }
  };

  /* She says each sentence in turn, waiting for her to finish before the next. */
  const say = async (text: string) => {
    const live = session.current;
    if (!live) return;
    const mine = ++run.current;
    for (const part of chunks(text, 200)) {
      if (mine !== run.current || session.current !== live) return;
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 25000);
        finished.current = () => { clearTimeout(timer); resolve(); };
        try { live.repeat(part); } catch { resolve(); }
      });
    }
  };

  const explain = async () => {
    setBusy(true); setReply('');
    const spoken = lecture(name, description, notes).map((s) => s.speech).join(' ');
    await say(spoken);
    setBusy(false);
  };

  const ask = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy || !session.current) return;
    setBusy(true); setReply(''); setQuestion('');
    try {
      const { response } = await apiCall('/ai/tutor', {
        method: 'POST',
        body: JSON.stringify({ message: text, spoken: true, context: `Lesson: ${name}. ${description}\n${notes.slice(0, 3500)}` }),
      });
      setReply(response);
      await say(response);
    } catch {
      setReply('Sorry, I could not answer that just now. Please try again.');
    }
    setBusy(false);
  };

  const stopTalking = () => { run.current++; finished.current?.(); try { session.current?.interrupt(); } catch { /* not connected */ } setBusy(false); };

  return (
    <section className="suite mb-6 p-5 sm:p-6" aria-label="Live video tutor">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="title">Live video tutor <span className="chip ml-2 align-middle">Preview</span></h2>
          <p className="text-sm text-muted">A real-time avatar that explains this lesson and answers your questions.</p>
        </div>
        {phase === 'idle'
          ? <button type="button" className="btn btn-primary" onClick={start}><Video size={17} />Start live tutor</button>
          : <button type="button" className="btn" onClick={end}><VideoOff size={17} />End session</button>}
      </div>
      {message && <p role="status" className="mt-3 text-sm text-gold">{message}</p>}
      {phase !== 'idle' && (
        <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-[#35d6ff]/40 bg-black/40">
            <video ref={video} autoPlay playsInline className="h-full w-full object-cover" aria-label="Live tutor video" />
            {phase === 'connecting' && <p className="absolute inset-0 grid place-items-center gap-2 text-muted"><Loader2 className="animate-spin" />Connecting…</p>}
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn" disabled={phase !== 'live' || busy} onClick={explain}><Volume2 size={17} />Explain this lesson</button>
              <button type="button" className="btn" disabled={phase !== 'live'} onClick={stopTalking}><Square size={15} />Stop</button>
            </div>
            <form onSubmit={ask} className="flex gap-2">
              <input className="min-w-0 flex-1 rounded-xl border border-line bg-black/20 px-3 py-2" placeholder={`Ask about ${name}…`} aria-label="Ask the tutor a question" value={question} onChange={(e) => setQuestion(e.target.value)} disabled={phase !== 'live'} />
              <button type="submit" className="btn btn-primary" disabled={phase !== 'live' || busy || !question.trim()}><Send size={16} />Ask</button>
            </form>
            {reply && <p className="max-h-40 overflow-y-auto text-sm text-muted">{reply}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
