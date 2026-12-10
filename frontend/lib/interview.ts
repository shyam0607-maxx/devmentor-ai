/* Interview question sets (only from what the lessons teach) and the answer grader. */
import { MODULE_DATA_COMPLETE } from '@/app/fs-learning/modulesData';
import { DSA_QUESTIONS } from './dsaQuestions';

export interface Question { id: string; question: string; correctAnswer: string }

export const FULL_STACK: { id: string; name: string; about: string; techs: string[] }[] = [
  { id: 'mern', name: 'MERN stack', about: 'MongoDB, Express, React and Node.js', techs: ['1', '2', '4', '3'] },
  { id: 'mean', name: 'MEAN stack', about: 'MongoDB, Express, Angular and Node.js', techs: ['1', '2', '5', '3'] },
  { id: '1', name: 'MongoDB', about: 'Documents, queries, indexes, replication', techs: ['1'] },
  { id: '2', name: 'Express.js', about: 'Routing, middleware, error handling', techs: ['2'] },
  { id: '3', name: 'Node.js', about: 'Event loop, async code, streams', techs: ['3'] },
  { id: '4', name: 'React', about: 'Components, hooks, context, performance', techs: ['4'] },
  { id: '5', name: 'Angular', about: 'Components, binding, services, RxJS', techs: ['5'] },
];

const shuffle = <T,>(list: T[]) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/* Module questions about things their lessons never cover, by position in that module's list. */
const NOT_TAUGHT: Record<string, number[]> = {
  '1-1': [4, 6, 9], '1-2': [1, 8, 9], '3-2': [2], '4-4': [4], '5-1': [3, 4], '5-2': [4], '5-4': [1], '5-5': [4],
};

export function taughtFaqs<T>(techId: string, moduleId: string, faqs: T[] = []): T[] {
  return faqs.filter((_, i) => !NOT_TAUGHT[`${techId}-${moduleId}`]?.includes(i));
}

export function algorithmQuestions(topicId: string): Question[] {
  return shuffle(DSA_QUESTIONS[topicId] ?? []).map(([question, correctAnswer], i) => ({ id: `${topicId}-${i}`, question, correctAnswer }));
}

/* Five questions, spread across the chosen technologies and their modules. */
export function fullStackQuestions(techs: string[], count = 5): Question[] {
  const piles = techs.map((tech) => {
    const modules = shuffle(Object.entries(MODULE_DATA_COMPLETE[tech] ?? {}));
    return modules.flatMap(([m, data]) => {
      const faq = shuffle(taughtFaqs<{ q: string; a: string }>(tech, m, data.faqs))[0];
      return faq ? [{ id: `${tech}-${m}`, question: faq.q, correctAnswer: faq.a }] : [];
    });
  });
  const picked: Question[] = [];
  for (let round = 0; picked.length < count && round < 5; round++) {
    for (const pile of piles) if (pile[round] && picked.length < count) picked.push(pile[round]);
  }
  return picked;
}

const COMMON = new Set('about after also always another because been before being between both cannot could does doing each even every first from have here into itself just like made make many more most much must only other over same should some such than that their them then there these they thing this those through under used uses using very want well what when where which while will with within without would your allows allow'.split(' '));

const terms = (text: string) => [...new Set((text.toLowerCase().match(/[a-z$][a-z0-9$_]{3,}/g) ?? []).filter((w) => !COMMON.has(w)))];
const complexities = (text: string) => (text.toLowerCase().match(/o\([^)]*\)/g) ?? []).map((c) => c.replace(/\s/g, ''));

/* Which key terms of the model answer did the candidate mention? A guide, not a judgement of understanding. */
export function keyTerms(answer: string, model: string) {
  const said = terms(answer).map((w) => w.slice(0, 6));
  const wanted = terms(model);
  const hit = wanted.filter((w) => said.includes(w.slice(0, 6)));
  const missed = wanted.filter((w) => !hit.includes(w));
  // Stating the right complexity is a complete answer on its own.
  const rightOrder = complexities(answer).includes(complexities(model)[0]);
  const passed = rightOrder || (hit.length > 0 && hit.length >= Math.min(6, Math.ceil(wanted.length * 0.2)));
  return { passed, hit: hit.slice(0, 8), missed: missed.slice(0, 6) };
}
