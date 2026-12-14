/*
  Reliable speech output on top of the browser's speechSynthesis.
  - one sentence-sized utterance at a time (long ones get cut off in Chrome)
  - the next starts only when the last one has finished
  - nothing is on a fixed timer, so no line can talk over another
*/

const FEMALE = [
  /(aria|jenny|sonia|libby|natasha|neerja|clara|emma|ava).*natural/i,
  /google uk english female/i,
  /\b(samantha|karen|moira|tessa|victoria|fiona)\b/i,
  /\b(zira|heera|hazel|susan|catherine|linda)\b/i,
  /female|aria|jenny|sonia/i,
];

export function englishVoices(): SpeechSynthesisVoice[] {
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
}

/* The clearest woman's voice this device offers. */
export function bestVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  for (const pattern of FEMALE) {
    const found = voices.find((v) => pattern.test(v.name));
    if (found) return found;
  }
  return voices.find((v) => v.default) ?? voices[0];
}

/* Splits text at sentence ends (then commas, then spaces) into pieces short enough to finish. */
export function chunks(text: string, max = 160): string[] {
  const out: string[] = [];
  for (const sentence of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?:;])\s+/)) {
    let rest = sentence;
    while (rest.length > max) {
      const comma = rest.lastIndexOf(', ', max), space = rest.lastIndexOf(' ', max);
      const cut = comma > max / 2 ? comma + 1 : space > 0 ? space : max;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}

/* `rate` may be a function so a speed change takes effect from the next sentence; `onWord` fires as each word begins (where the voice reports it). */
export interface VoiceSettings { voice?: string; rate: number | (() => number); onWord?: (length: number) => void }

export function createSpeaker() {
  let turn = 0;
  let release: (() => void) | null = null;
  const held = new Set<SpeechSynthesisUtterance>(); // browsers can drop events if an utterance is garbage collected

  const stop = () => {
    turn++;
    release?.();
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  };

  const one = (text: string, { voice, rate: wanted, onWord }: VoiceSettings) =>
    new Promise<void>((resolve) => {
      const rate = typeof wanted === 'function' ? wanted() : wanted;
      const u = new SpeechSynthesisUtterance(text);
      const voices = englishVoices();
      u.voice = voices.find((v) => v.name === voice) ?? bestVoice(voices) ?? null;
      u.lang = u.voice?.lang ?? 'en-US';
      u.rate = rate;
      u.pitch = 1;
      u.volume = 1;
      // Safety net in case the browser never reports the end.
      const timer = setTimeout(() => finish(), 5000 + (text.length * 130) / rate);
      const finish = () => { clearTimeout(timer); held.delete(u); release = null; resolve(); };
      u.onboundary = (e) => {
        if (e.name && e.name !== 'word') return;
        onWord?.(/^\S+/.exec(text.slice(e.charIndex))?.[0].length ?? 4);
      };
      u.onend = finish;
      u.onerror = finish;
      release = finish;
      held.add(u);
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(u);
    });

  /* Resolves when the whole passage has been spoken, or as soon as stop() is called. */
  const say = async (text: string, settings: VoiceSettings) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    stop();
    const mine = turn;
    await new Promise((r) => setTimeout(r, 120)); // a speak() right after cancel() is often swallowed
    for (const piece of chunks(text)) {
      if (mine !== turn) return;
      await one(piece, settings);
    }
  };

  return { say, stop };
}
