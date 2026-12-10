/*
  Hands-on animations. Each lab is a small machine: the learner acts, it returns the new state
  and the frames that show what happened.
*/
import { binarySearch, queueFrame, stackFrame } from './scenes';
import { Frame, Tone, VEdge, View, box, dot, line, link, rowX, text } from './types';

export interface Step<S> { state: S; message: string; frames?: Frame[]; win?: boolean }

export interface Lab<S = unknown> {
  id: string;
  name: string;
  group: 'Algorithms' | 'Full stack';
  how: string;
  view: View;
  start: () => S;
  draw: (state: S, message: string) => Frame;
  input?: { label: string; numeric: boolean };
  actions: { name: string; run: (state: S, input: string) => Step<S> }[];
  pick?: (state: S, id: string) => Step<S> | null;
}

const lab = <S,>(l: Lab<S>) => l as unknown as Lab;
const stay = <S,>(state: S, message: string): Step<S> => ({ state, message });
const whole = (input: string, max = 999) => {
  const v = Number(input);
  return input.trim() && Number.isInteger(v) && Math.abs(v) <= max ? v : null;
};
const random = (n: number) => Math.floor(Math.random() * n);

/* ---------- stack and queue ---------- */
type Items = { items: { id: string; v: number }[]; next: number };
const items = (): Items => ({ items: [10, 20, 30].map((v, i) => ({ id: `i${i}`, v })), next: 3 });

function pileLab(kind: 'stack' | 'queue'): Lab {
  const stack = kind === 'stack';
  const out = (s: Items): Step<Items> => {
    if (!s.items.length) return stay(s, 'Nothing to remove.');
    const gone = stack ? s.items[s.items.length - 1] : s.items[0];
    return stay({ ...s, items: stack ? s.items.slice(0, -1) : s.items.slice(1) }, `${stack ? 'Popped' : 'Dequeued'} ${gone.v}.`);
  };
  return lab<Items>({
    id: kind, name: stack ? 'Stack' : 'Queue', group: 'Algorithms',
    how: stack ? 'Push values, then click the top block to pop it.' : 'Add values at the rear, then click the front block to serve it.',
    view: stack ? [230, 40, 360, 380] : [60, 110, 680, 210],
    start: items,
    draw: (s, m) => (stack ? stackFrame : queueFrame)(s.items, m),
    input: { label: 'Value', numeric: true },
    actions: [
      {
        name: stack ? 'Push' : 'Enqueue',
        run: (s, input) => {
          const v = whole(input) ?? random(90) + 10;
          if (s.items.length >= (stack ? 6 : 8)) return stay(s, 'The board is full. Remove one first.');
          return stay({ items: [...s.items, { id: `i${s.next}`, v }], next: s.next + 1 }, `${stack ? 'Pushed' : 'Enqueued'} ${v}.`);
        },
      },
      { name: stack ? 'Pop' : 'Dequeue', run: out },
    ],
    pick: (s, id) => {
      const target = stack ? s.items[s.items.length - 1] : s.items[0];
      return target?.id === id ? out(s) : stay(s, stack ? 'Only the top block can be taken.' : 'Only the front block can be served.');
    },
  });
}

/* ---------- binary search ---------- */
const SORTED = [4, 9, 15, 23, 31, 42, 56, 68, 77];
const searchFor = (v: number): Step<number> => {
  const frames = binarySearch(v);
  const found = SORTED.includes(v);
  const message = found ? `Found ${v} in ${frames.length - 1} comparisons.` : `${v} is not in the list: low passed high.`;
  return { state: v, message, frames: found ? frames : [...frames, { ...frames[frames.length - 1], caption: message }] };
};
const searchLab = lab<number>({
  id: 'binary-search', name: 'Binary search', group: 'Algorithms',
  how: 'Click any number, or type one, and watch half the list disappear at each step.',
  view: [20, 40, 760, 280],
  start: () => 0,
  draw: (_, m) => ({ caption: m, nodes: SORTED.map((v, i) => box(`v${i}`, rowX(i, SORTED.length, 80), 200, v, 'idle', 68, 68)), texts: [text('t', 400, 80, 'pick a target', 'done', 22)] }),
  input: { label: 'Target', numeric: true },
  actions: [{ name: 'Search', run: (s, input) => { const v = whole(input); return v === null ? stay(s, 'Type a whole number first.') : searchFor(v); } }],
  pick: (_, id) => searchFor(SORTED[Number(id.slice(1))]),
});

/* ---------- binary search tree ---------- */
function place(values: number[]) {
  const pos = new Map<number, { x: number; y: number; depth: number; parent: number | null }>();
  values.forEach((v) => {
    if (!pos.size) { pos.set(v, { x: 400, y: 50, depth: 0, parent: null }); return; }
    let at = values[0];
    for (;;) {
      const here = pos.get(at)!;
      const child = [...pos.entries()].find(([k, p]) => p.parent === at && (k < at) === (v < at));
      if (child) { at = child[0]; continue; }
      const dx = 200 / 2 ** here.depth;
      pos.set(v, { x: here.x + (v < at ? -dx : dx), y: here.y + 100, depth: here.depth + 1, parent: at });
      break;
    }
  });
  return pos;
}
const treeFrame = (values: number[], caption: string, path: number[] = [], found?: number): Frame => {
  const pos = place(values);
  return {
    caption,
    nodes: [...pos].map(([v, p]) => dot(`n${v}`, p.x, p.y, v, v === found ? 'done' : path.includes(v) ? 'active' : 'idle', 46)),
    edges: [...pos].filter(([, p]) => p.parent !== null).map(([v, p]) => {
      const q = pos.get(p.parent!)!;
      return link(`e${v}`, [q.x, q.y], [p.x, p.y], path.includes(v) ? 'active' : 'idle', false, 25);
    }),
  };
};
const route = (values: number[], v: number) => {
  const pos = place(values);
  const path: number[] = [];
  let at: number | undefined = values[0];
  while (at !== undefined) {
    path.push(at);
    if (at === v) break;
    const here: number = at;
    at = [...pos].find(([k, p]) => p.parent === here && (k < here) === (v < here))?.[0];
  }
  return path;
};
const walk = (values: number[], v: number): Frame[] => {
  const path = route(values, v);
  return path.map((n, i) => treeFrame(values, n === v ? `${v} is here.` : `${v} is ${v < n ? 'smaller than' : 'larger than'} ${n}: go ${v < n ? 'left' : 'right'}.`, path.slice(0, i + 1), n === v ? v : undefined));
};
const treeLab = lab<number[]>({
  id: 'search-tree', name: 'Binary search tree', group: 'Algorithms',
  how: 'Insert your own numbers. Click a node to trace the path that finds it.',
  view: [0, 10, 800, 400],
  start: () => [50, 30, 70, 20, 60],
  draw: (s, m) => treeFrame(s, m),
  input: { label: 'Number', numeric: true },
  actions: [
    {
      name: 'Insert',
      run: (s, input) => {
        const v = whole(input) ?? random(99) + 1;
        if (s.includes(v)) return stay(s, `${v} is already in the tree.`);
        const next = [...s, v];
        if (s.length && place(next).get(v)!.depth > 3) return stay(s, 'That branch is as deep as this board goes. Try another number.');
        return { state: next, message: `${v} added.`, frames: [...walk(next, v).slice(0, -1), treeFrame(next, `${v} takes the empty spot.`, [], v)] };
      },
    },
    {
      name: 'Search',
      run: (s, input) => {
        const v = whole(input);
        if (v === null) return stay(s, 'Type a number to search for.');
        const message = s.includes(v) ? `Found ${v}.` : `${v} is not in the tree.`;
        return { state: s, message, frames: walk(s, v) };
      },
    },
    { name: 'Clear', run: () => stay([] as number[], 'Empty tree. The first number becomes the root.') },
  ],
  pick: (s, id) => ({ state: s, message: `Reached ${id.slice(1)}.`, frames: walk(s, Number(id.slice(1))) }),
});

/* ---------- linked list ---------- */
const listFrame = (s: Items['items'], caption: string, hot: Record<string, Tone> = {}): Frame => ({
  caption,
  nodes: s.map((n, i) => box(n.id, rowX(i, s.length, 125), 210, n.v, hot[n.id] ?? 'idle', 74, 58)),
  edges: s.slice(1).map((n, i) => line(`${s[i].id}-${n.id}`, rowX(i, s.length, 125) + 39, 210, rowX(i + 1, s.length, 125) - 39, 210, hot[s[i].id] === 'active' ? 'active' : 'idle', true)),
  texts: s.length ? [text('head', rowX(0, s.length, 125), 150, 'head', 'dim')] : [text('e', 400, 210, 'empty list', 'dim')],
});
const listLab = lab<Items>({
  id: 'linked-list', name: 'Linked list', group: 'Algorithms',
  how: 'Add at either end. Click a node to delete it and watch the pointers rewire.',
  view: [20, 120, 760, 160],
  start: items,
  draw: (s, m) => listFrame(s.items, m),
  input: { label: 'Value', numeric: true },
  actions: (['Add at head', 'Add at tail'] as const).map((name) => ({
    name,
    run: (s: Items, input: string) => {
      if (s.items.length >= 6) return stay(s, 'Six nodes fit here. Delete one first.');
      const node = { id: `i${s.next}`, v: whole(input) ?? random(90) + 10 };
      const head = name === 'Add at head';
      return stay({ items: head ? [node, ...s.items] : [...s.items, node], next: s.next + 1 }, head ? `${node.v} points at the old head: O(1).` : `Walked to the end and linked ${node.v}.`);
    },
  })),
  pick: (s, id) => {
    const i = s.items.findIndex((n) => n.id === id);
    const gone = s.items[i];
    const next = { ...s, items: s.items.filter((n) => n.id !== id) };
    const frames = s.items.slice(0, i + 1).map((n, k) => listFrame(s.items, k === i ? `Delete ${gone.v}.` : `Follow the pointer past ${n.v}.`, { [n.id]: k === i ? 'compare' : 'active' }));
    return { state: next, message: i ? `The node before now points past ${gone.v}.` : 'The head moved to the next node.', frames };
  },
});

/* ---------- heap ---------- */
const heapPos = (i: number): [number, number] => {
  const level = Math.floor(Math.log2(i + 1)), count = 2 ** level;
  return [(i - count + 1.5) * (800 / count), 55 + level * 95];
};
const heapFrame = (h: number[], caption: string, hot: number[] = []): Frame => ({
  caption,
  nodes: h.map((v, i) => dot(`h${v}`, ...heapPos(i), v, hot.includes(i) ? 'active' : i === 0 ? 'done' : 'idle', 46)),
  edges: h.slice(1).map((_, k) => link(`e${k + 1}`, heapPos(k >> 1), heapPos(k + 1), 'idle', false, 25)),
  texts: h.length ? [] : [text('e', 400, 200, 'empty heap', 'dim')],
});
const heapLab = lab<number[]>({
  id: 'heap', name: 'Heap', group: 'Algorithms',
  how: 'Insert numbers and watch them bubble up. Click the root to extract the largest.',
  view: [0, 20, 800, 360],
  start: () => [50, 40, 30, 10, 20],
  draw: (s, m) => heapFrame(s, m),
  input: { label: 'Number', numeric: true },
  actions: [
    {
      name: 'Insert',
      run: (s, input) => {
        const v = whole(input) ?? random(99) + 1;
        if (s.includes(v)) return stay(s, `${v} is already there. Use a different number.`);
        if (s.length >= 15) return stay(s, 'The board holds 15. Extract one first.');
        const h = [...s, v];
        let i = h.length - 1;
        const frames = [heapFrame(h, `${v} starts at the next free spot.`, [i])];
        while (i && h[(i - 1) >> 1] < h[i]) {
          const p = (i - 1) >> 1;
          [h[i], h[p]] = [h[p], h[i]];
          i = p;
          frames.push(heapFrame(h, `${v} is larger than its parent, so it moves up.`, [i]));
        }
        return { state: h, message: `${v} settled in place.`, frames };
      },
    },
    { name: 'Extract largest', run: (s) => extract(s) },
  ],
  pick: (s, id) => (s.length && id === `h${s[0]}` ? extract(s) : stay(s, 'Only the root can be extracted.')),
});
function extract(s: number[]): Step<number[]> {
  if (!s.length) return stay(s, 'The heap is empty.');
  const h = [...s];
  const top = h[0];
  const last = h.pop()!;
  const frames: Frame[] = [heapFrame(s, `${top} is the largest.`, [0])];
  if (h.length) {
    h[0] = last;
    let i = 0;
    frames.push(heapFrame(h, `The last item, ${last}, moves to the root.`, [0]));
    for (;;) {
      let big = i;
      [2 * i + 1, 2 * i + 2].forEach((c) => { if (c < h.length && h[c] > h[big]) big = c; });
      if (big === i) break;
      [h[i], h[big]] = [h[big], h[i]];
      i = big;
      frames.push(heapFrame(h, 'It sinks past the larger child.', [i]));
    }
  }
  return { state: h, message: `Extracted ${top}.`, frames };
}

/* ---------- hash table ---------- */
type Buckets = string[][];
const hash = (k: string) => [...k].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
const hashFrame = (b: Buckets, caption: string, slot = -1, key = ''): Frame => ({
  caption,
  nodes: [
    ...b.map((_, i) => box(`b${i}`, 190, 60 + i * 76, i, i === slot ? 'active' : 'dim', 60, 52)),
    ...b.flatMap((chain, i) => chain.map((k, j) => box(`k:${k}`, 320 + j * 150, 60 + i * 76, k, k === key ? 'done' : 'idle', 112, 48))),
  ],
  edges: b.flatMap((chain, i) => chain.map((k, j) => line(`e:${k}`, j ? 376 + (j - 1) * 150 : 222, 60 + i * 76, 262 + j * 150, 60 + i * 76, 'idle', true))),
});
const hashLab = lab<Buckets>({
  id: 'hash-table', name: 'Hash table', group: 'Algorithms',
  how: 'Type a word to see which bucket it lands in. Click a stored word to remove it.',
  view: [140, 15, 590, 390],
  start: () => [[], [], ['cat'], [], ['dog']],
  draw: (s, m) => hashFrame(s, m),
  input: { label: 'Word', numeric: false },
  actions: [{
    name: 'Store',
    run: (s, input) => {
      const key = input.trim().toLowerCase().slice(0, 8);
      if (!key) return stay(s, 'Type a word first.');
      const i = hash(key);
      if (s[i].includes(key)) return { state: s, message: `"${key}" is already in bucket ${i}.`, frames: [hashFrame(s, `Found it in bucket ${i}.`, i, key)] };
      if (s[i].length >= 3) return stay(s, `Bucket ${i} is full on this board. Try another word.`);
      const next = s.map((c, k) => (k === i ? [...c, key] : c));
      const sum = [...key].reduce((n, c) => n + c.charCodeAt(0), 0);
      return {
        state: next,
        message: s[i].length ? `Collision: "${key}" joins the chain in bucket ${i}.` : `"${key}" stored in bucket ${i}.`,
        frames: [hashFrame(s, `Add the character codes of "${key}": ${sum}.`), hashFrame(s, `${sum} mod 5 = ${i}.`, i), hashFrame(next, `Stored in bucket ${i}.`, i, key)],
      };
    },
  }],
  pick: (s, id) => (id.startsWith('k:') ? stay(s.map((c) => c.filter((k) => k !== id.slice(2))), `Removed "${id.slice(2)}".`) : null),
});

/* ---------- graph search ---------- */
const POINTS: Record<string, [number, number]> = { A: [150, 200], B: [310, 90], C: [310, 310], D: [480, 90], E: [480, 310], F: [640, 200] };
const EDGES = ['AB', 'AC', 'BD', 'CE', 'BC', 'DF', 'EF'];
const graphFrame = (caption: string, cur = '', done: string[] = [], tree: string[] = [], waiting = ''): Frame => ({
  caption,
  nodes: Object.entries(POINTS).map(([k, p]) => dot(k, ...p, k, k === cur ? 'active' : done.includes(k) ? 'done' : 'idle', 58)),
  edges: EDGES.map((e) => link(e, POINTS[e[0]], POINTS[e[1]], tree.includes(e) ? 'active' : 'idle', false, 31)),
  texts: [text('q', 400, 395, waiting, 'compare', 18)],
});
const neighbours = (n: string) => EDGES.filter((e) => e.includes(n)).map((e) => [e.replace(n, ''), e]);
function traverse(start: string, depthFirst: boolean): Frame[] {
  const done: string[] = [], tree: string[] = [], frames: Frame[] = [];
  const list: [string, string][] = [[start, '']];
  while (list.length) {
    const [node, edge] = depthFirst ? list.pop()! : list.shift()!;
    if (done.includes(node)) continue;
    done.push(node);
    if (edge) tree.push(edge);
    neighbours(node).filter(([n]) => !done.includes(n)).sort().forEach(([n, e]) => list.push([n, e]));
    const waiting = [...new Set(list.map((l) => l[0]).filter((n) => !done.includes(n)))];
    frames.push(graphFrame(`Visit ${node}.`, node, [...done], [...tree], `${depthFirst ? 'stack' : 'queue'}: ${waiting.join(', ') || 'empty'}`));
  }
  frames.push(graphFrame(`${depthFirst ? 'Depth' : 'Breadth'}-first order: ${done.join(', ')}.`, '', done, tree));
  return frames;
}
const graphLab = lab<{ dfs: boolean }>({
  id: 'graph', name: 'Graph search', group: 'Algorithms',
  how: 'Choose breadth-first or depth-first, then click any node to start from it.',
  view: [90, 40, 620, 380],
  start: () => ({ dfs: false }),
  draw: (s, m) => graphFrame(m, '', [], [], `${s.dfs ? 'depth' : 'breadth'}-first`),
  actions: [
    { name: 'Breadth-first', run: () => stay({ dfs: false }, 'Breadth-first: click a node to start.') },
    { name: 'Depth-first', run: () => stay({ dfs: true }, 'Depth-first: click a node to start.') },
  ],
  pick: (s, id) => ({ state: s, message: `Finished from ${id}.`, frames: traverse(id, s.dfs) }),
});

/* ---------- sorting challenge ---------- */
type Sort = { a: number[]; picked: number | null; moves: number };
const shuffled = (): Sort => {
  const a = [12, 25, 37, 51, 68, 90];
  do a.sort(() => Math.random() - 0.5);
  while (a.every((v, i) => !i || a[i - 1] < v));
  return { a, picked: null, moves: 0 };
};
const sortFrame = (a: number[], caption: string, hot: number[] = [], moves?: number): Frame => {
  const sorted = a.every((v, i) => !i || a[i - 1] < v);
  return {
    caption,
    nodes: a.map((v, i) => box(`s${v}`, rowX(i, a.length, 100), 250 - v * 0.7, v, sorted ? 'done' : hot.includes(i) ? 'active' : 'idle', 74, 40 + v * 1.4)),
    texts: moves === undefined ? [] : [text('m', 400, 320, `swaps: ${moves}`, 'dim', 18)],
  };
};
const sortLab = lab<Sort>({
  id: 'sorting', name: 'Sort the blocks', group: 'Algorithms',
  how: 'Click two blocks to swap them. Sort from smallest to largest.',
  view: [80, 80, 640, 270],
  start: shuffled,
  draw: (s, m) => sortFrame(s.a, m, s.picked === null ? [] : [s.picked], s.moves),
  actions: [
    { name: 'Shuffle', run: () => stay(shuffled(), 'New order. Sort it.') },
    {
      name: 'Show me bubble sort',
      run: (s) => {
        const a = [...s.a], frames: Frame[] = [];
        for (let end = a.length - 1; end > 0; end--) {
          for (let i = 0; i < end; i++) {
            if (a[i] > a[i + 1]) {
              frames.push(sortFrame(a, `${a[i]} is larger than ${a[i + 1]}: swap.`, [i, i + 1]));
              [a[i], a[i + 1]] = [a[i + 1], a[i]];
              frames.push(sortFrame(a, 'Swapped.', [i, i + 1]));
            }
          }
        }
        return { state: { a, picked: null, moves: 0 }, message: 'Sorted by comparing neighbours.', frames };
      },
    },
  ],
  pick: (s, id) => {
    if (s.a.every((v, i) => !i || s.a[i - 1] < v)) return stay(s, 'Already sorted. Press Shuffle to play again.');
    const i = s.a.indexOf(Number(id.slice(1)));
    if (s.picked === null || s.picked === i) return stay({ ...s, picked: s.picked === i ? null : i }, s.picked === i ? 'Put down.' : `Holding ${s.a[i]}. Click another block.`);
    const a = [...s.a];
    [a[i], a[s.picked]] = [a[s.picked], a[i]];
    const win = a.every((v, k) => !k || a[k - 1] < v);
    return { state: { a, picked: null, moves: s.moves + 1 }, message: win ? `Sorted in ${s.moves + 1} swaps!` : 'Swapped.', win };
  },
});

/* ---------- queens puzzle ---------- */
const attacks = (a: number, b: number) => {
  const [r1, c1, r2, c2] = [a >> 2, a % 4, b >> 2, b % 4];
  return r1 === r2 || c1 === c2 || Math.abs(r1 - r2) === Math.abs(c1 - c2);
};
const queensLab = lab<number[]>({
  id: 'queens', name: 'Four queens', group: 'Algorithms',
  how: 'Click squares to place four queens so none attack each other. Red squares are under attack.',
  view: [230, 25, 340, 360],
  start: () => [],
  draw: (s, m) => ({
    caption: m,
    nodes: [
      ...Array.from({ length: 16 }, (_, i) => {
        const under = s.some((q) => q !== i && attacks(q, i));
        return box(`s${i}`, rowX(i % 4, 4, 82), 80 + (i >> 2) * 82, '', under ? 'compare' : ((i >> 2) + (i % 4)) % 2 ? 'dim' : 'idle', 78, 78);
      }),
      ...s.map((q) => dot(`q${q}`, rowX(q % 4, 4, 82), 80 + (q >> 2) * 82, '♛', 'done', 50)),
    ],
  }),
  actions: [{ name: 'Clear board', run: () => stay([] as number[], 'Board cleared.') }],
  pick: (s, id) => {
    const square = Number(id.slice(1));
    if (s.includes(square)) return stay(s.filter((q) => q !== square), 'Queen removed. That is backtracking.');
    if (s.some((q) => attacks(q, square))) return stay(s, 'A queen there would be attacked. Try another square.');
    const next = [...s, square];
    const win = next.length === 4;
    return { state: next, message: win ? 'Solved! Four safe queens.' : `${4 - next.length} to go. If you get stuck, take one back.`, win };
  },
});

/* ---------- bit switches ---------- */
type Bits = { n: number; target: number };
const bitsLab = lab<Bits>({
  id: 'bits', name: 'Bit switches', group: 'Algorithms',
  how: 'Click the bits to build the target number.',
  view: [90, 80, 620, 280],
  start: () => ({ n: 0, target: random(200) + 20 }),
  draw: (s, m) => ({
    caption: m,
    nodes: Array.from({ length: 8 }, (_, i) => box(`b${7 - i}`, rowX(i, 8, 70), 210, (s.n >> (7 - i)) & 1, s.n === s.target ? 'done' : (s.n >> (7 - i)) & 1 ? 'active' : 'dim', 60, 74)),
    texts: [
      text('t', 400, 120, `target: ${s.target}`, 'done', 26), text('v', 400, 320, `your number: ${s.n}`, 'active', 22),
      ...Array.from({ length: 8 }, (_, i) => text(`p${i}`, rowX(i, 8, 70), 275, 2 ** (7 - i), 'dim', 14)),
    ],
  }),
  actions: [
    { name: 'Shift left', run: (s) => stay({ ...s, n: (s.n << 1) & 255 }, 'Shifted left: doubled, and the top bit falls off.') },
    { name: 'Shift right', run: (s) => stay({ ...s, n: s.n >> 1 }, 'Shifted right: halved.') },
    { name: 'Invert', run: (s) => stay({ ...s, n: s.n ^ 255 }, 'NOT flips every bit.') },
    { name: 'New target', run: () => stay({ n: 0, target: random(200) + 20 }, 'Build the new number.') },
  ],
  pick: (s, id) => {
    const n = s.n ^ (1 << Number(id.slice(1)));
    const win = n === s.target && s.n !== s.target;
    return { state: { ...s, n }, message: n === s.target ? `Exactly ${n}!` : `${n} is ${n < s.target ? 'too small' : 'too big'}.`, win };
  },
});

/* ---------- Express request pipeline ---------- */
type Pipe = { token: boolean; body: boolean };
const STATIONS = ['Logger', 'Body parser', 'Auth', 'Handler'];
const pipeFrame = (s: Pipe, caption: string, at = -1, failed = false): Frame => ({
  caption,
  nodes: [
    ...STATIONS.map((n, i) => box(`p${i}`, 110 + i * 193, 250, n, i === at ? (failed ? 'compare' : 'active') : i < at ? 'done' : 'idle', 150, 70)),
    ...(at >= 0 ? [dot('req', 110 + at * 193, 130, failed ? (at === 1 ? '400' : '401') : at === 3 ? '200' : 'req', failed ? 'compare' : 'done', 66)] : []),
    box('opt-body', 303, 360, s.body ? 'valid JSON' : 'broken JSON', s.body ? 'done' : 'compare', 150, 44),
    box('opt-token', 496, 360, s.token ? 'token sent' : 'no token', s.token ? 'done' : 'compare', 150, 44),
  ],
  edges: STATIONS.slice(1).map((_, i) => line(`e${i}`, 185 + i * 193, 250, 228 + i * 193, 250, i < at ? 'active' : 'idle', true)),
});
const pipeLab = lab<Pipe>({
  id: 'middleware', name: 'Express middleware', group: 'Full stack',
  how: 'Click the lower tiles to break the body or drop the token, then send the request.',
  view: [20, 80, 760, 320],
  start: () => ({ token: true, body: true }),
  draw: (s, m) => pipeFrame(s, m),
  actions: [{
    name: 'Send request',
    run: (s) => {
      const frames = [pipeFrame(s, 'The logger records the request and calls next().', 0)];
      if (!s.body) frames.push(pipeFrame(s, 'The parser cannot read the body: 400. The chain stops here.', 1, true));
      else {
        frames.push(pipeFrame(s, 'The parser turns JSON into req.body.', 1));
        if (!s.token) frames.push(pipeFrame(s, 'Auth finds no token: 401. The handler never runs.', 2, true));
        else frames.push(pipeFrame(s, 'Auth accepts the token.', 2), pipeFrame(s, 'The handler runs and answers 200.', 3));
      }
      return { state: s, message: frames[frames.length - 1].caption, frames };
    },
  }],
  pick: (s, id) => (id === 'opt-body' ? stay({ ...s, body: !s.body }, 'Body changed. Send the request.')
    : id === 'opt-token' ? stay({ ...s, token: !s.token }, 'Token changed. Send the request.') : null),
});

/* ---------- React re-rendering ---------- */
const PARTS: [string, string | null, number, number][] = [['App', null, 400, 70], ['Header', 'App', 220, 200], ['List', 'App', 560, 200], ['Item 1', 'List', 470, 330], ['Item 2', 'List', 660, 330]];
type Tree = { memo: boolean };
const reactFrame = (s: Tree, caption: string, rendered: string[] = []): Frame => ({
  caption,
  nodes: PARTS.map(([n, , x, y]) => box(n, x, y, n === 'List' && s.memo ? 'List (memo)' : n, rendered.includes(n) ? 'active' : 'idle', 150, 60)),
  edges: PARTS.filter((p) => p[1]).map(([n, parent, x, y]) => {
    const [, , px, py] = PARTS.find((p) => p[0] === parent)!;
    return line(n, px, py + 30, x, y - 30, rendered.includes(n) ? 'active' : 'idle');
  }),
});
const reactLab = lab<Tree>({
  id: 'react-render', name: 'React re-rendering', group: 'Full stack',
  how: 'Click a component to change its state and see what renders again. Then turn on memo.',
  view: [120, 20, 640, 360],
  start: () => ({ memo: false }),
  draw: (s, m) => reactFrame(s, m),
  actions: [{ name: 'Toggle memo on List', run: (s) => stay({ memo: !s.memo }, s.memo ? 'memo is off.' : 'memo is on: List skips renders when its props are unchanged.') }],
  pick: (s, id) => {
    const order = [id];
    for (const [n, parent] of PARTS) {
      if (parent && order.includes(parent) && !(n === 'List' && s.memo)) order.push(n);
    }
    const message = s.memo && id === 'App' ? 'App and Header render. The memoised List and its items are skipped.' : `${order.join(', ')} rendered.`;
    return { state: s, message, frames: order.map((_, i) => reactFrame(s, i ? `${order[i]} renders because its parent did.` : `${id} state changed, so it renders.`, order.slice(0, i + 1))) };
  },
});

export const LABS: Lab[] = [
  pileLab('stack'), pileLab('queue'), listLab, searchLab, treeLab, heapLab, hashLab, graphLab, sortLab, queensLab, bitsLab, pipeLab, reactLab,
];
