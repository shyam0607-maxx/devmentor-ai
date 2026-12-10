'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, Square, Video, VideoOff, Volume2, X } from 'lucide-react';
import { apiCall, getDSATopics } from '@/lib/api';
import { Header, Loading } from '@/components/Site';
import { Tutor } from '@/components/Tutor';
import { bestVoice, createSpeaker, englishVoices } from '@/lib/speech';
import { FULL_STACK, Question, fullStackQuestions, keyTerms } from '@/lib/interview';

interface Topic { id: string; name: string }
interface Session { name: string; kind: 'dsa' | 'fullstack'; load: () => Promise<Question[]> }
interface Feedback { passed: boolean; note: string }
interface Result extends Feedback { question: string; answer: string; model: string }

/* eslint-disable @typescript-eslint/no-explicit-any */
const recognitionClass = () => (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;

const MIC_ERRORS: Record<string, string> = {
  'no-speech': "I didn't hear anything. Press the microphone and try again.",
  'audio-capture': 'No microphone was found. Connect one, or type your answer.',
  'not-allowed': 'Microphone access is blocked. Allow it from the address bar, or type your answer.',
  network: 'Voice recognition needs an internet connection. You can type your answer instead.',
};

export default function InterviewPage() {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [track, setTrack] = useState<'dsa' | 'fullstack'>('dsa');
  const [stage, setStage] = useState<'setup' | 'live' | 'results'>('setup');
  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(-1); // -1 while the tutor introduces herself
  const [answer, setAnswer] = useState('');
  const [interim, setInterim] = useState('');
  const [caption, setCaption] = useState('Hello, I am Maya. Pick a topic and I will interview you.');
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [notice, setNotice] = useState('');
  const [camera, setCamera] = useState(false);
  const [voices, setVoices] = useState<string[]>([]);
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(0.95);
  const [micTest, setMicTest] = useState('');

  const speaker = useRef<ReturnType<typeof createSpeaker>>(null);
  const recognition = useRef<any>(null);
  const stream = useRef<MediaStream | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const run = useRef(0); // changes whenever an interview starts or is left

  useEffect(() => {
    if (!localStorage.getItem('token')) { router.push('/login'); return; }
    getDSATopics().then(setTopics).catch(() => { setTopics([]); setNotice("Algorithm topics didn't load. Full-stack interviews still work."); });
  }, [router]);

  // Voices arrive asynchronously in most browsers.
  useEffect(() => {
    if (!window.speechSynthesis) return;
    const load = () => {
      const list = englishVoices();
      if (!list.length) return;
      setVoices(list.map((v) => v.name));
      setVoice((current) => current || bestVoice(list)?.name || '');
    };
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  const stopListening = useCallback(() => {
    recognition.current?.abort();
    recognition.current = null;
    setListening(false);
    setInterim('');
  }, []);

  const stopCamera = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamera(false);
  }, []);

  const leave = useCallback(() => {
    run.current++;
    speaker.current?.stop();
    stopListening();
    stopCamera();
    setSpeaking(false);
  }, [stopListening, stopCamera]);

  useEffect(() => leave, [leave]);

  const speak = async (text: string) => {
    speaker.current ??= createSpeaker();
    const mine = run.current;
    stopListening(); // never listen to the tutor's own voice
    setCaption(text);
    setSpeaking(true);
    await speaker.current.say(text, { voice, rate });
    if (mine === run.current) setSpeaking(false);
  };

  const startCamera = async () => {
    const mine = run.current;
    try {
      // Video only: playing the microphone back would drown out the tutor.
      const media = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 } } });
      if (mine !== run.current) { media.getTracks().forEach((t) => t.stop()); return; }
      stream.current = media;
      if (video.current) video.current.srcObject = media;
      setCamera(true);
    } catch {
      setNotice('The camera is off or blocked. The interview works without it.');
    }
  };

  const attachVideo = useCallback((el: HTMLVideoElement | null) => {
    video.current = el;
    if (el) el.srcObject = stream.current;
  }, []);

  const ask = async (list: Question[], i: number) => {
    setIndex(i);
    setAnswer('');
    setFeedback(null);
    setNotice('');
    await speak(list[i].question);
  };

  const start = async (next: Session) => {
    leave();
    const mine = run.current;
    setSession(next);
    setQuestions([]);
    setResults([]);
    setIndex(-1);
    setFeedback(null);
    setNotice('');
    setStage('live');
    window.scrollTo(0, 0);
    startCamera();
    const loading = next.load().catch(() => [] as Question[]);
    await speak(`Hi, I'm Maya, your interviewer. Today we will talk about ${next.name}. Answer by voice or by typing, then press check answer. Take your time.`);
    const list = await loading;
    if (mine !== run.current) return;
    if (!list.length) {
      setCaption("I couldn't load the questions.");
      setNotice('Check your connection, then end this interview and try again.');
      return;
    }
    setQuestions(list);
    await ask(list, 0);
  };

  const listen = () => {
    const Recognition = recognitionClass();
    if (!Recognition) { setNotice('This browser cannot take dictation. Use Chrome or Edge, or type your answer.'); return; }
    speaker.current?.stop();
    setSpeaking(false);
    setNotice('');
    const rec = new Recognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    const before = answer.trim();
    let heard = '';
    rec.onresult = (event: any) => {
      let pending = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript.trim();
        if (event.results[i].isFinal) heard += `${piece} `;
        else pending += piece;
      }
      setAnswer(`${before} ${heard}`.trim());
      setInterim(pending);
    };
    rec.onerror = (event: any) => { if (event.error !== 'aborted') setNotice(MIC_ERRORS[event.error] ?? 'Dictation stopped. Try again or type your answer.'); };
    rec.onend = () => { setListening(false); setInterim(''); };
    recognition.current = rec;
    rec.start();
    setListening(true);
  };

  const check = async () => {
    const question = questions[index];
    if (!question || !answer.trim() || !session) return;
    const mine = run.current;
    stopListening();
    speaker.current?.stop();
    setChecking(true);
    setNotice('');
    try {
      let verdict: Feedback;
      if (session.kind === 'dsa') {
        const e = await apiCall('/ai/evaluate-answer', {
          method: 'POST',
          body: JSON.stringify({ question: question.question, userAnswer: answer, correctAnswer: question.correctAnswer, topic: session.name }),
        });
        verdict = { passed: e.isCorrect, note: e.feedback };
      } else {
        const found = keyTerms(answer, question.correctAnswer);
        verdict = {
          passed: found.passed,
          note: `${found.hit.length ? `You mentioned: ${found.hit.join(', ')}.` : 'None of the key terms came up.'}${found.missed.length ? ` Worth adding: ${found.missed.join(', ')}.` : ''}`,
        };
      }
      if (mine !== run.current) return;
      setFeedback(verdict);
      setResults((r) => [...r, { ...verdict, question: question.question, answer, model: question.correctAnswer }]);
      setChecking(false);
      await speak(verdict.passed
        ? 'Good answer. You covered the main points.'
        : `Not quite there yet. Here is a model answer. ${question.correctAnswer}`);
    } catch {
      setNotice("Your answer couldn't be checked. Press check answer to try again.");
    } finally {
      setChecking(false);
    }
  };

  const advance = async () => {
    const current = questions[index];
    if (!feedback && current) {
      setResults((r) => [...r, { passed: false, note: '', question: current.question, answer: 'Skipped', model: current.correctAnswer }]);
    }
    if (index + 1 < questions.length) return ask(questions, index + 1);
    leave();
    setStage('results');
    window.scrollTo(0, 0);
    await speak('That is the end of the interview. Well done for finishing. Your results are on the screen.');
  };

  const end = () => {
    leave();
    setStage(results.length ? 'results' : 'setup');
    setCaption('Pick a topic whenever you are ready.');
  };

  const testMicrophone = async () => {
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(media);
      const parts: Blob[] = [];
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = () => {
        media.getTracks().forEach((t) => t.stop());
        new Audio(URL.createObjectURL(new Blob(parts, { type: recorder.mimeType }))).play();
        setMicTest('Playing your recording back now.');
      };
      recorder.start();
      setMicTest('Recording for 3 seconds. Say something.');
      setTimeout(() => recorder.stop(), 3000);
    } catch {
      setMicTest("The microphone couldn't be opened. Allow access from the address bar.");
    }
  };

  if (!topics) return <Loading label="Preparing the interview room…" />;

  const mood = speaking ? 'speaking' : listening ? 'listening' : 'idle';
  const passed = results.filter((r) => r.passed).length;

  return (
    <>
      <Header />
      <main className="shell py-8">
        {stage === 'setup' && (
          <>
            <section className="stage grid items-center gap-6 p-6 md:grid-cols-[14rem_1fr] md:p-8">
              <div className="mx-auto w-52"><Tutor mood={mood} /></div>
              <div>
                <h1 className="display mb-3">Interview with Maya</h1>
                <p className="mb-5 max-w-xl text-muted" aria-live="polite">{caption}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className="btn btn-primary" onClick={() => speak('Hello, I am Maya. This is how I will sound during your interview. If you can hear me clearly, you are ready to begin.')}>
                    <Volume2 size={17} />Test my voice
                  </button>
                  <button type="button" className="btn" onClick={testMicrophone}><Mic size={17} />Test your microphone</button>
                </div>
                {micTest && <p className="mt-3 text-sm text-accent" role="status">{micTest}</p>}
                <div className="mt-5 flex flex-wrap gap-3">
                  <label className="text-sm text-muted">Voice
                    <select className="field mt-1 !min-h-10 !w-64 max-w-full" value={voice} onChange={(e) => setVoice(e.target.value)}>
                      {voices.length ? voices.map((v) => <option key={v} value={v} className="text-black">{v}</option>) : <option value="">Device default</option>}
                    </select>
                  </label>
                  <label className="text-sm text-muted">Speed
                    <select className="field mt-1 !min-h-10 !w-36" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
                      <option value={0.82} className="text-black">Slower</option>
                      <option value={0.95} className="text-black">Normal</option>
                      <option value={1.1} className="text-black">Faster</option>
                    </select>
                  </label>
                </div>
                <p className="mt-3 text-xs text-muted">Still quiet on Windows? In Sound settings, set Communications to “Do nothing”, so other sounds aren’t lowered when the microphone opens.</p>
              </div>
            </section>

            <div className="mt-10 mb-5 flex flex-wrap items-center justify-between gap-4">
              <h2 className="title">Choose a topic</h2>
              <div className="switch" role="group" aria-label="Interview track">
                <button type="button" aria-pressed={track === 'dsa'} onClick={() => setTrack('dsa')}>Algorithms</button>
                <button type="button" aria-pressed={track === 'fullstack'} onClick={() => setTrack('fullstack')}>Full stack</button>
              </div>
            </div>
            {notice && <p className="mb-4 text-bad" role="alert">{notice}</p>}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {track === 'dsa'
                ? topics.map((t) => (
                  <button type="button" key={t.id} className="panel !p-5" onClick={() => start({ name: t.name, kind: 'dsa', load: () => apiCall(`/dsa/interview-questions/${t.id}`) })}>
                    <span className="block font-display text-xl">{t.name}</span>
                    <span className="text-sm font-semibold text-accent">Start interview</span>
                  </button>
                ))
                : FULL_STACK.map((s) => (
                  <button type="button" key={s.id} className="panel !p-5" onClick={() => start({ name: s.name, kind: 'fullstack', load: async () => fullStackQuestions(s.techs) })}>
                    <span className="block font-display text-xl">{s.name}</span>
                    <span className="mb-2 block text-sm text-muted">{s.about}</span>
                    <span className="text-sm font-semibold text-accent">Start interview</span>
                  </button>
                ))}
            </div>
          </>
        )}

        {stage === 'live' && session && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h1 className="title">{session.name}</h1>
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted tabular-nums">{index < 0 ? 'Introduction' : `Question ${index + 1} of ${questions.length}`}</span>
                <button type="button" className="btn" onClick={end}><X size={16} />End interview</button>
              </div>
            </div>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
              <section className="stage flex flex-col items-center p-5">
                <div className="relative w-full max-w-xs">
                  <Tutor mood={mood} />
                </div>
                <p className="mt-3 max-h-32 overflow-y-auto text-center text-sm" aria-live="off">{caption}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {speaking
                    ? <button type="button" className="chip" onClick={() => speaker.current?.stop()}>Skip talking</button>
                    : index >= 0 && <button type="button" className="chip" onClick={() => speak(questions[index].question)}>Repeat question</button>}
                </div>
                <div className="mt-4 flex w-full items-center gap-3 border-t border-line pt-4">
                  <video ref={attachVideo} autoPlay playsInline muted className={`h-24 w-32 flex-none -scale-x-100 rounded-xl bg-black object-cover ${camera ? '' : 'opacity-30'}`} />
                  <button type="button" className="chip inline-flex items-center gap-1.5" onClick={() => (camera ? stopCamera() : startCamera())}>
                    {camera ? <><VideoOff size={14} />Turn camera off</> : <><Video size={14} />Turn camera on</>}
                  </button>
                </div>
              </section>

              <section className="panel flex flex-col">
                {index < 0 ? (
                  <p className="m-auto text-muted">{notice || 'Maya is introducing the interview.'}</p>
                ) : (
                  <>
                    <h2 className="mb-5 text-2xl">{questions[index].question}</h2>
                    <label className="flex flex-1 flex-col text-sm text-muted">Your answer
                      <textarea className="field mt-1 min-h-44 flex-1 !py-3 text-base text-ink" value={answer} readOnly={Boolean(feedback) || listening}
                        onChange={(e) => setAnswer(e.target.value)} placeholder="Press the microphone and speak, or type here." />
                    </label>
                    {listening && <p className="mt-2 text-sm text-good" role="status">Listening… {interim}</p>}
                    {notice && <p className="mt-2 text-sm text-bad" role="alert">{notice}</p>}
                    {feedback ? (
                      <div className="mt-4" role="status">
                        <p className={`font-bold ${feedback.passed ? 'text-good' : 'text-bad'}`}>{feedback.passed ? 'Covered well' : 'Needs more'}</p>
                        <p className="text-sm text-muted">{feedback.note}</p>
                        {!feedback.passed && <p className="mt-2 max-h-36 overflow-y-auto rounded-xl bg-page p-3 text-sm"><strong>Model answer: </strong>{questions[index].correctAnswer}</p>}
                        <button type="button" className="btn btn-primary mt-4" onClick={advance}>{index + 1 < questions.length ? 'Next question' : 'See results'}</button>
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap gap-3">
                        {listening
                          ? <button type="button" className="btn" onClick={() => { recognition.current?.stop(); }}><Square size={15} />Stop recording</button>
                          : <button type="button" className="btn" onClick={listen}><Mic size={17} />Speak answer</button>}
                        <button type="button" className="btn btn-primary" onClick={check} disabled={checking || !answer.trim()}>{checking ? 'Checking…' : 'Check answer'}</button>
                        <button type="button" className="btn" onClick={advance} disabled={checking}>Skip question</button>
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          </>
        )}

        {stage === 'results' && session && (
          <>
            <section className="stage mb-6 flex flex-wrap items-center gap-6 p-6">
              <div className="w-32"><Tutor mood={mood} /></div>
              <div>
                <h1 className="title">{session.name}: {passed} of {results.length} covered well</h1>
                <p className="text-muted">Scores compare the words you used with a model answer, so read the model answers too.</p>
              </div>
            </section>
            <ol className="space-y-4">
              {results.map((r, i) => (
                <li key={i} className="panel">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h2 className="text-xl">{r.question}</h2>
                    <span className={`text-sm font-bold ${r.passed ? 'text-good' : 'text-bad'}`}>{r.passed ? 'Covered well' : 'Needs more'}</span>
                  </div>
                  <p className="mt-3 text-sm text-muted">You said</p>
                  <p>{r.answer}</p>
                  <p className="mt-3 text-sm text-muted">Model answer</p>
                  <p>{r.model}</p>
                </li>
              ))}
            </ol>
            <button type="button" className="btn btn-primary mt-6" onClick={() => { leave(); setStage('setup'); setCaption('Pick a topic whenever you are ready.'); }}>Start another interview</button>
          </>
        )}
      </main>
    </>
  );
}
