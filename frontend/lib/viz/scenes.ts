/* One step-by-step scene per DSA topic. Each frame comes from running the real algorithm. */
import { Frame, Tone, VEdge, VNode, VText, box, dot, line, link, rowX, text } from './types';

type Item = { id: string; v: number };

function bigO(): Frame[] {
  const curves: [string, string, (n: number) => number, string][] = [
    ['c1', 'O(1)', () => 1, 'Constant: the same work no matter how big the input gets.'],
    ['cl', 'O(log n)', (n) => Math.log2(n + 1), 'Logarithmic: doubling the input adds only one more step.'],
    ['cn', 'O(n)', (n) => n, 'Linear: work grows in step with the input.'],
    ['cnl', 'O(n log n)', (n) => n * Math.log2(n + 1), 'Linearithmic: the cost of a good comparison sort.'],
    ['cq', 'O(n²)', (n) => n * n, 'Quadratic: doubling the input means four times the work.'],
  ];
  const X = (n: number) => 90 + n * 36, Y = (v: number) => 360 - v * 4.7;
  return curves.map(([, , , caption], step) => {
    const edges: VEdge[] = [line('ax', 90, 360, 690, 360, 'dim'), line('ay', 90, 360, 90, 40, 'dim')];
    const texts: VText[] = [text('xl', 390, 395, 'input size n', 'dim'), text('yl', 96, 30, 'operations', 'dim', 15, 'start')];
    curves.slice(0, step + 1).forEach(([id, name, f], i) => {
      let d = `M ${X(0)} ${Y(f(0))}`, last = 0;
      for (let n = 0.5; n <= 16; n += 0.5) {
        if (f(n) > 66) break;
        d += ` L ${X(n)} ${Y(f(n))}`;
        last = n;
      }
      const tone: Tone = i === step ? 'active' : 'idle';
      edges.push({ id, d, tone });
      texts.push(text(`t${id}`, X(last) + 10, Y(f(last)) + (id === 'c1' ? 8 : id === 'cl' ? -4 : 0), name, tone, 15, 'start'));
    });
    return { caption, nodes: [], edges, texts };
  });
}

function recursion(): Frame[] {
  const frames: Frame[] = [];
  const stack: { n: number; label: string; tone: Tone }[] = [];
  const snap = (caption: string) => frames.push({
    caption,
    nodes: stack.map((s, i) => box(`f${s.n}`, 400, 360 - i * 66, s.label, s.tone, 300, 52)),
    texts: [text('h', 120, 360, 'call stack', 'dim')],
  });
  for (let n = 4; n >= 1; n--) {
    stack.forEach((s) => (s.tone = 'idle'));
    stack.push({ n, label: n > 1 ? `fact(${n}) = ${n} × fact(${n - 1})` : 'fact(1) = ?', tone: 'active' });
    snap(n > 1 ? `fact(${n}) can't finish until fact(${n - 1}) returns, so it waits on the stack.` : 'fact(1) is the base case. The calls stop here.');
  }
  let result = 1;
  for (let n = 1; n <= 4; n++) {
    const previous = result;
    result *= n;
    const top = stack[stack.length - 1];
    top.label = `fact(${n}) returns ${result}`;
    top.tone = 'done';
    snap(n === 1 ? 'The base case returns 1.' : `fact(${n}) multiplies ${n} by the returned ${previous} and gets ${result}.`);
    if (n < 4) stack.pop();
  }
  return frames;
}

function arrays(): Frame[] {
  const frames: Frame[] = [];
  const X = (i: number) => rowX(i, 6, 92);
  type Cell = [string, number, number, Tone];
  const snap = (cells: Cell[], caption: string) => frames.push({
    caption,
    nodes: cells.map(([id, v, i, tone]) => box(id, X(i), id === 'new' && tone === 'compare' ? 110 : 210, v, tone, 76, 64)),
    texts: [0, 1, 2, 3, 4, 5].map((i) => text(`i${i}`, X(i), 272, `[${i}]`, 'dim')),
  });
  let a: [string, number][] = [['a', 12], ['b', 27], ['c', 31], ['d', 48], ['e', 56]];
  const view = (hot: Record<string, Tone> = {}, at: Record<string, number> = {}) =>
    a.map(([id, v], i): Cell => [id, v, at[id] ?? i, hot[id] ?? 'idle']);
  snap(view(), 'An array keeps its items side by side in memory, each at a numbered index.');
  snap(view({ d: 'active' }), 'Reading a[3] jumps straight to the address: start + 3 × item size. That is O(1).');
  for (let i = 0; i <= 2; i++) {
    snap(view({ [a[i][0]]: i === 2 ? 'done' : 'compare' }), i === 2 ? 'Found 31 at index 2.' : `Searching for 31: a[${i}] is ${a[i][1]}, so keep going. Search is O(n).`);
  }
  snap([...view(), ['new', 19, 1, 'compare']], 'Insert 19 at index 1. There is no gap there yet.');
  const at: Record<string, number> = {};
  for (let i = a.length - 1; i >= 1; i--) {
    at[a[i][0]] = i + 1;
    snap([...view({ [a[i][0]]: 'active' }, at), ['new', 19, 1, 'compare']], `Shift ${a[i][1]} one place right.`);
  }
  a = [a[0], ['new', 19], ...a.slice(1)];
  snap(view({ new: 'done' }), 'Drop 19 into the gap. Four items had to move, so insertion is O(n).');
  return frames;
}

function linkedList(): Frame[] {
  const frames: Frame[] = [];
  const X = (i: number) => rowX(i, 4, 160);
  const value: Record<string, number> = { a: 7, b: 14, c: 29, n: 21 };
  const snap = (caption: string, hot: Record<string, Tone>, state: 'none' | 'loose' | 'half' | 'linked') => {
    const row = state === 'linked' ? ['a', 'b', 'n', 'c'] : ['a', 'b', 'c'];
    const pos: Record<string, [number, number]> = {};
    row.forEach((id, i) => (pos[id] = [X(i), 170]));
    if (state === 'loose' || state === 'half') pos.n = [(X(1) + X(2)) / 2, 300];
    const nodes: VNode[] = Object.entries(pos).map(([id, [x, y]]) => box(id, x, y, value[id], hot[id] ?? 'idle', 84, 60));
    const arrow = (from: string, to: string, tone: Tone = 'idle'): VEdge => link(`${from}-${to}`, pos[from], pos[to], tone, true, 46);
    const edges: VEdge[] = [arrow('a', 'b')];
    if (state === 'none' || state === 'loose') edges.push(arrow('b', 'c'));
    if (state === 'half') edges.push(arrow('b', 'c'), arrow('n', 'c', 'active'));
    if (state === 'linked') edges.push(arrow('b', 'n', 'active'), arrow('n', 'c'));
    frames.push({ caption, nodes, edges, texts: [text('head', pos.a[0], 108, 'head', 'dim')] });
  };
  snap('A linked list is a chain: each node holds a value and a pointer to the next.', {}, 'none');
  snap('Reading starts at the head. There is no jumping by index.', { a: 'active' }, 'none');
  snap('Follow the pointer to 14.', { a: 'done', b: 'active' }, 'none');
  snap('Insert 21 after 14. The new node can live anywhere in memory.', { b: 'active', n: 'compare' }, 'loose');
  snap('First point 21 at 29, so the rest of the list is not lost.', { b: 'active', n: 'compare' }, 'half');
  snap('Then point 14 at 21. Two pointer writes, nothing shifted: O(1).', { n: 'done' }, 'linked');
  return frames;
}

export function stackFrame(items: Item[], caption: string, peek = false): Frame {
  return {
    caption,
    nodes: items.map((it, i) => box(it.id, 400, 368 - i * 54, it.v, i === items.length - 1 ? (peek ? 'done' : 'active') : 'idle', 200, 46)),
    edges: [line('l', 288, 60, 288, 398, 'dim'), line('r', 512, 60, 512, 398, 'dim'), line('f', 288, 398, 512, 398, 'dim')],
    texts: items.length ? [text('top', 540, 373 - (items.length - 1) * 54, 'top', 'active', 15, 'start')] : [text('e', 400, 240, 'empty', 'dim')],
  };
}

function stacks(): Frame[] {
  const ops: (number | 'pop')[] = [10, 20, 30, 'pop', 40, 'pop', 'pop'];
  const items: Item[] = [];
  const frames: Frame[] = [stackFrame(items, 'A stack only lets you touch the top: last in, first out.')];
  ops.forEach((op, i) => {
    if (op === 'pop') {
      const gone = items.pop()!;
      frames.push(stackFrame(items, `pop() removes ${gone.v}, the most recent item.`));
    } else {
      items.push({ id: `s${i}`, v: op });
      frames.push(stackFrame(items, `push(${op}) places ${op} on top.`));
    }
  });
  return frames;
}

export function queueFrame(items: Item[], caption: string, peek = false): Frame {
  const X = (i: number) => 128 + i * 78;
  return {
    caption,
    nodes: items.map((it, i) => box(it.id, X(i), 212, it.v, i === 0 ? (peek ? 'done' : 'active') : 'idle', 66, 66)),
    edges: [line('t', 80, 165, 720, 165, 'dim'), line('b', 80, 260, 720, 260, 'dim')],
    texts: items.length
      ? [text('front', X(0), 140, 'front', 'active'), text('rear', X(items.length - 1), 296, 'rear', 'done')]
      : [text('e', 400, 218, 'empty', 'dim')],
  };
}

function queues(): Frame[] {
  const ops: (number | 'out')[] = [10, 20, 30, 'out', 40, 'out'];
  const items: Item[] = [];
  const frames: Frame[] = [queueFrame(items, 'A queue serves items in arrival order: first in, first out.')];
  ops.forEach((op, i) => {
    if (op === 'out') {
      const gone = items.shift()!;
      frames.push(queueFrame(items, `dequeue() removes ${gone.v} from the front. It waited longest.`));
    } else {
      items.push({ id: `q${i}`, v: op });
      frames.push(queueFrame(items, `enqueue(${op}) adds ${op} at the rear.`));
    }
  });
  return frames;
}

const TREE: [number, number, number, number][] = [ // value, parent, x, y
  [50, 0, 400, 70], [30, 50, 220, 170], [70, 50, 580, 170],
  [20, 30, 130, 280], [40, 30, 310, 280], [60, 70, 490, 280], [80, 70, 670, 280],
];

function binaryTree(): Frame[] {
  const frames: Frame[] = [];
  const at = (v: number): [number, number] => { const t = TREE.find((n) => n[0] === v)!; return [t[2], t[3]]; };
  const out: number[] = [];
  let current = 0, path: number[] = [];
  const snap = (caption: string) => frames.push({
    caption,
    nodes: TREE.map(([v]) => dot(`n${v}`, ...at(v), v, v === current ? 'active' : out.includes(v) ? 'done' : 'idle', 56)),
    edges: TREE.slice(1).map(([v, p]) => link(`e${v}`, at(p), at(v), path.includes(v) ? 'active' : 'idle', false, 30)),
    texts: [text('o', 400, 380, out.length ? `visited: ${out.join(', ')}` : 'visited: none yet', 'done', 18)],
  });
  snap('A binary search tree keeps smaller values to the left and larger values to the right.');
  const walk = (v: number, trail: number[]) => {
    const kids = TREE.filter((n) => n[1] === v).map((n) => n[0]);
    const left = kids.find((k) => k < v), right = kids.find((k) => k > v);
    if (left) walk(left, [...trail, left]);
    current = v; path = trail; out.push(v);
    snap(`In-order traversal: left subtree first, then ${v}, then the right subtree.`);
    if (right) walk(right, [...trail, right]);
  };
  walk(50, []);
  current = 0; path = [];
  snap('In-order traversal of a search tree reads the values out in sorted order.');
  return frames;
}

function hashTable(): Frame[] {
  const frames: Frame[] = [];
  const buckets: { id: string; key: string }[][] = [[], [], [], [], []];
  const Y = (b: number) => 60 + b * 76;
  const sum = (k: string) => [...k].reduce((s, c) => s + c.charCodeAt(0), 0);
  const snap = (caption: string, hot = '', slot = -1, formula = '') => frames.push({
    caption,
    nodes: [
      ...[0, 1, 2, 3, 4].map((b) => box(`b${b}`, 190, Y(b), b, b === slot ? 'active' : 'dim', 60, 52)),
      ...buckets.flatMap((chain, b) => chain.map((e, i) => box(e.id, 320 + i * 150, Y(b), e.key, e.key === hot ? 'done' : 'idle', 104, 48))),
    ],
    edges: buckets.flatMap((chain, b) => chain.map((e, i) => line(`e${e.id}`, i ? 372 + (i - 1) * 150 : 222, Y(b), 266 + i * 150, Y(b), e.key === hot ? 'active' : 'idle', true))),
    texts: [text('h', 190, 22, 'bucket', 'dim'), text('fx', 780, 400, formula, 'active', 16, 'end')],
  });
  snap('A hash function turns each key into a bucket number.');
  ['cat', 'dog', 'emu', 'fox', 'bee'].forEach((key, i) => {
    const b = sum(key) % 5, clash = buckets[b].length > 0;
    snap(`Hash "${key}": add its character codes, then take the remainder by 5.`, '', b, `${sum(key)} mod 5 = ${b}`);
    buckets[b].push({ id: `k${i}`, key });
    snap(clash ? `Bucket ${b} is taken. "${key}" joins its chain: a collision.` : `Store "${key}" in bucket ${b}.`, key, b, `${sum(key)} mod 5 = ${b}`);
  });
  const b = sum('bee') % 5;
  snap(`Looking up "bee" hashes it again and searches only bucket ${b}.`, 'bee', b, `${sum('bee')} mod 5 = ${b}`);
  return frames;
}

function mergeSort(): Frame[] {
  const items = [38, 27, 43, 3, 9, 82, 10, 51].map((v, i) => ({ id: `m${i}`, v, i, level: 0, group: 0, tone: 'idle' as Tone }));
  type M = (typeof items)[number];
  const frames: Frame[] = [];
  const X = (i: number, level: number, group: number) => rowX(i, 8, 74) + (group - (2 ** level - 1) / 2) * (level === 3 ? 12 : 22);
  const snap = (caption: string) => frames.push({
    caption,
    nodes: items.map((m) => box(m.id, X(m.i, m.level, m.group), 60 + m.level * 100, m.v, m.tone, 60, 52)),
  });
  snap('Merge sort splits the list in half until each piece holds one item.');
  for (let level = 1; level <= 3; level++) {
    items.forEach((m) => { m.level = level; m.group = m.i >> (3 - level); });
    snap(level < 3 ? `Split again into pieces of ${8 >> level}.` : 'Single items are already sorted. Now merge them back in order.');
  }
  const merge = (a: M[], b: M[], level: number, start: number): M[] => {
    const out: M[] = [];
    let i = 0, j = 0;
    while (i < a.length || j < b.length) out.push(j >= b.length || (i < a.length && a[i].v <= b[j].v) ? a[i++] : b[j++]);
    items.forEach((m) => (m.tone = 'idle'));
    out.forEach((m, k) => { m.i = start + k; m.level = level; m.group = start >> (3 - level); m.tone = level ? 'active' : 'done'; });
    snap(level ? `Merge by taking the smaller front item each time: ${out.map((m) => m.v).join(', ')}.` : 'The final merge leaves the whole list sorted. Three levels of merging, n work per level: O(n log n).');
    return out;
  };
  const sort = (list: M[], level: number, start: number): M[] => {
    if (list.length === 1) return list;
    const mid = list.length >> 1;
    return merge(sort(list.slice(0, mid), level + 1, start), sort(list.slice(mid), level + 1, start + mid), level, start);
  };
  sort([...items], 0, 0);
  return frames;
}

export function binarySearch(target = 77): Frame[] {
  const a = [4, 9, 15, 23, 31, 42, 56, 68, 77];
  const X = (i: number) => rowX(i, a.length, 80);
  const frames: Frame[] = [];
  const snap = (lo: number, hi: number, mid: number, found: boolean, caption: string) => frames.push({
    caption,
    nodes: a.map((v, i) => box(`v${i}`, X(i), 200, v, i === mid ? (found ? 'done' : 'active') : i < lo || i > hi ? 'dim' : 'idle', 68, 68)),
    texts: [
      text('t', 400, 80, `find ${target}`, 'done', 26),
      text('lo', X(lo), 268, 'low', 'compare'), text('hi', X(hi), 292, 'high', 'compare'),
      ...(mid >= 0 ? [text('mid', X(mid), 144, 'mid', 'active')] : []),
    ],
  });
  let lo = 0, hi = a.length - 1;
  snap(lo, hi, -1, false, 'The list is sorted, so one comparison can rule out half of it.');
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === target) { snap(lo, hi, mid, true, `${a[mid]} is the target. Found at index ${mid}.`); break; }
    snap(lo, hi, mid, false, `Middle is ${a[mid]}. ${target} is ${target > a[mid] ? 'larger, so drop the left half' : 'smaller, so drop the right half'}.`);
    if (a[mid] < target) lo = mid + 1; else hi = mid - 1;
  }
  return frames;
}

function dynamicProgramming(): Frame[] {
  const frames: Frame[] = [];
  const f: number[] = [0, 1];
  const X = (i: number) => rowX(i, 9, 78);
  const snap = (i: number, caption: string) => frames.push({
    caption,
    nodes: Array.from({ length: 9 }, (_, k) => box(`d${k}`, X(k), 220, k < f.length ? f[k] : '', k === i ? 'active' : i >= 2 && (k === i - 1 || k === i - 2) ? 'compare' : k < f.length ? 'done' : 'dim', 64, 64)),
    edges: i >= 2 ? [
      { id: 'p1', d: `M ${X(i - 1)} 184 Q ${(X(i - 1) + X(i)) / 2} 130 ${X(i) - 6} 184`, tone: 'active', arrow: true },
      { id: 'p2', d: `M ${X(i - 2)} 184 Q ${X(i - 1)} 70 ${X(i) + 4} 184`, tone: 'active', arrow: true },
    ] : [],
    texts: Array.from({ length: 9 }, (_, k) => text(`x${k}`, X(k), 280, `F(${k})`, 'dim')),
  });
  snap(-1, 'Fibonacci, bottom up: start from the two answers you already know.');
  for (let i = 2; i <= 8; i++) {
    f.push(f[i - 1] + f[i - 2]);
    snap(i, `F(${i}) = F(${i - 1}) + F(${i - 2}) = ${f[i - 1]} + ${f[i - 2]} = ${f[i]}. Both are read from the table, not recomputed.`);
  }
  return frames;
}

function graphBfs(): Frame[] {
  const pos: Record<string, [number, number]> = { A: [150, 200], B: [310, 90], C: [310, 310], D: [480, 90], E: [480, 310], F: [640, 200] };
  const E: [string, string][] = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'E'], ['B', 'C'], ['D', 'F'], ['E', 'F']];
  const frames: Frame[] = [];
  const seen = new Set(['A']), done = new Set<string>(), tree = new Set<string>(), queue = ['A'];
  const snap = (cur: string, caption: string) => frames.push({
    caption,
    nodes: Object.entries(pos).map(([k, p]) => dot(k, ...p, k, k === cur ? 'active' : done.has(k) ? 'done' : seen.has(k) ? 'compare' : 'idle', 58)),
    edges: E.map(([a, b]) => link(a + b, pos[a], pos[b], tree.has(a + b) ? 'active' : 'idle', false, 31)),
    texts: [text('q', 400, 395, `queue: ${queue.join(', ') || 'empty'}`, 'compare', 18)],
  });
  snap('', 'Breadth-first search explores a graph in rings, using a queue. Start at A.');
  while (queue.length) {
    const cur = queue.shift()!;
    const found: string[] = [];
    E.forEach(([a, b]) => {
      const next = a === cur ? b : b === cur ? a : '';
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); tree.add(a + b); found.push(next); }
    });
    snap(cur, found.length ? `Visit ${cur} and queue its unseen neighbours: ${found.join(', ')}.` : `Visit ${cur}. Every neighbour is already seen.`);
    done.add(cur);
  }
  snap('', 'Every vertex was visited once and every edge checked: O(V + E).');
  return frames;
}

function heap(): Frame[] {
  const h: Item[] = [];
  const frames: Frame[] = [];
  const pos = (i: number): [number, number] => {
    const level = Math.floor(Math.log2(i + 1)), count = 2 ** level;
    return [(i - count + 1.5) * (800 / count), 55 + level * 90];
  };
  const snap = (caption: string, hot: number[] = [], tone: Tone = 'active') => frames.push({
    caption,
    nodes: h.map((n, i) => dot(n.id, ...pos(i), n.v, hot.includes(i) ? tone : 'idle', 52)),
    edges: h.slice(1).map((_, k) => link(`e${k + 1}`, pos(k >> 1), pos(k + 1), hot.includes(k + 1) && hot.includes(k >> 1) ? 'active' : 'idle', false, 28)),
    texts: [text('a', 400, 400, `array: [${h.map((n) => n.v).join(', ')}]`, 'dim', 16)],
  });
  const swap = (i: number, j: number) => { [h[i], h[j]] = [h[j], h[i]]; };
  [30, 20, 10, 40, 25, 50].forEach((v) => {
    h.push({ id: `h${v}`, v });
    let i = h.length - 1;
    snap(`Insert ${v} in the next free spot.`, [i]);
    while (i > 0 && h[(i - 1) >> 1].v < h[i].v) {
      const p = (i - 1) >> 1;
      snap(`${v} is larger than its parent ${h[p].v}, so they swap.`, [i, p], 'compare');
      swap(i, p); i = p;
      snap(`${v} bubbles up a level.`, [i]);
    }
  });
  snap(`The largest value, ${h[0].v}, is always at the root. Extract it.`, [0], 'done');
  h[0] = h.pop()!;
  snap('Move the last item to the root, then let it sink.', [0], 'compare');
  let i = 0;
  for (;;) {
    let big = i;
    [2 * i + 1, 2 * i + 2].forEach((c) => { if (c < h.length && h[c].v > h[big].v) big = c; });
    if (big === i) break;
    swap(i, big);
    snap(`Swap with the larger child, ${h[i].v}.`, [i, big]);
    i = big;
  }
  snap('The heap rule holds again. Insert and extract each cost O(log n).');
  return frames;
}

function trie(): Frame[] {
  const pos: Record<string, [number, number]> = {
    '': [400, 45], c: [230, 135], d: [590, 135], ca: [230, 230], do: [590, 230],
    car: [140, 325], cat: [320, 325], dot: [590, 325],
  };
  const made = new Set(['']), ends = new Set<string>();
  const frames: Frame[] = [];
  const snap = (caption: string, path: string[] = []) => frames.push({
    caption,
    nodes: [...made].map((k) => dot(`t${k}`, ...pos[k], k ? k.slice(-1) : 'root', path.includes(k) ? 'active' : ends.has(k) ? 'done' : 'idle', 52)),
    edges: [...made].filter(Boolean).map((k) => link(`e${k}`, pos[k.slice(0, -1)], pos[k], path.includes(k) ? 'active' : 'idle', false, 28)),
    texts: [text('w', 400, 400, `words: ${[...ends].join(', ') || 'none yet'}`, 'done', 17)],
  });
  const prefixes = (w: string) => ['', ...[...w].map((_, i) => w.slice(0, i + 1))];
  snap('A trie stores words letter by letter, so shared prefixes share a path.');
  ['cat', 'car', 'dot'].forEach((w) => {
    prefixes(w).slice(1).forEach((p, i) => {
      const reused = made.has(p);
      made.add(p);
      snap(reused ? `Insert "${w}": the node for "${p}" already exists, so reuse it.` : `Insert "${w}": add a node for "${p.slice(-1)}".`, prefixes(w).slice(0, i + 2));
    });
    ends.add(w);
    snap(`Mark the last node as the end of "${w}".`, prefixes(w));
  });
  snap('Autocomplete "ca": walk two letters, and everything below is a match (cat, car).', ['', 'c', 'ca', 'car', 'cat']);
  return frames;
}

function unionFind(): Frame[] {
  const parent = [0, 1, 2, 3, 4, 5];
  const frames: Frame[] = [];
  const kids = (p: number) => parent.map((q, i) => (q === p && i !== p ? i : -1)).filter((i) => i >= 0);
  const width = (n: number): number => Math.max(1, kids(n).reduce((s, k) => s + width(k), 0));
  const root = (i: number): number => (parent[i] === i ? i : root(parent[i]));
  const snap = (caption: string, hot: number[] = []) => {
    const unit = 120;
    const pos: [number, number][] = [];
    const place = (n: number, left: number, depth: number) => {
      pos[n] = [left + (width(n) * unit) / 2, 80 + depth * 105];
      let l = left;
      kids(n).forEach((k) => { place(k, l, depth + 1); l += width(k) * unit; });
    };
    const roots = parent.map((p, i) => (p === i ? i : -1)).filter((i) => i >= 0);
    let x = 400 - (roots.reduce((s, r) => s + width(r), 0) * unit) / 2;
    roots.forEach((r) => { place(r, x, 0); x += width(r) * unit; });
    frames.push({
      caption,
      nodes: parent.map((p, i) => dot(`u${i}`, ...pos[i], i, hot.includes(i) ? 'active' : p === i ? 'done' : 'idle', 54)),
      edges: parent.flatMap((p, i) => (p === i ? [] : [link(`e${i}`, pos[i], pos[p], hot.includes(i) ? 'active' : 'idle', true, 29)])),
      texts: [text('a', 400, 400, `parent: [${parent.join(', ')}]`, 'dim', 16)],
    });
  };
  const union = (a: number, b: number) => {
    const ra = root(a), rb = root(b);
    snap(`union(${a}, ${b}): find both roots, ${ra} and ${rb}.`, [a, b]);
    parent[rb] = ra;
    snap(`Hang root ${rb} under root ${ra}. The two sets are now one.`, [ra, rb]);
  };
  snap('Union-find tracks groups. At first every item is its own set.');
  union(0, 1); union(2, 3); union(0, 2); union(4, 5);
  snap('find(3) climbs parent links to the root: 3, then 2, then 0.', [3, 2, 0]);
  parent[3] = 0;
  snap('Path compression: point 3 straight at the root, so the next find is shorter.', [3, 0]);
  return frames;
}

function backtracking(): Frame[] {
  const frames: Frame[] = [];
  const queens: number[] = [];
  const X = (c: number) => rowX(c, 4, 82), Y = (r: number) => 80 + r * 82;
  let backs = 0;
  const snap = (caption: string, probe?: [number, number, Tone]) => frames.push({
    caption,
    nodes: [
      ...Array.from({ length: 16 }, (_, i) => {
        const r = i >> 2, c = i % 4;
        const tone: Tone = probe && probe[0] === r && probe[1] === c ? probe[2] : (r + c) % 2 ? 'dim' : 'idle';
        return box(`s${i}`, X(c), Y(r), '', tone, 78, 78);
      }),
      ...queens.map((c, r) => dot(`q${r}`, X(c), Y(r), '♛', 'done', 50)),
    ],
    texts: [text('b', 700, 210, `backtracks: ${backs}`, 'compare')],
  });
  const safe = (r: number, c: number) => queens.every((qc, qr) => qc !== c && Math.abs(qc - c) !== r - qr);
  const solve = (r: number): boolean => {
    if (r === 4) return true;
    for (let c = 0; c < 4; c++) {
      if (!safe(r, c)) { snap(`Row ${r + 1}, column ${c + 1} is attacked. Skip it.`, [r, c, 'compare']); continue; }
      queens.push(c);
      snap(`Choose column ${c + 1} for row ${r + 1}, then explore the next row.`, [r, c, 'active']);
      if (solve(r + 1)) return true;
      queens.pop(); backs++;
      snap(`That led to a dead end. Un-choose row ${r + 1}, column ${c + 1}.`, [r, c, 'compare']);
    }
    return false;
  };
  snap('Place four queens so that none attack each other, one row at a time.');
  solve(0);
  snap('Solved. All four queens are safe.');
  return frames;
}

function greedy(): Frame[] {
  const jobs: [string, number, number][] = [['A', 1, 4], ['B', 3, 5], ['C', 0, 6], ['D', 5, 7], ['E', 3, 9], ['F', 6, 10], ['G', 8, 11]];
  const frames: Frame[] = [];
  const state: Tone[] = jobs.map(() => 'idle');
  const T = (t: number) => 90 + t * 56;
  const snap = (caption: string, end: number) => frames.push({
    caption,
    nodes: jobs.map(([n, s, e], i) => box(n, (T(s) + T(e)) / 2, 40 + i * 48, `${n}  ${s}–${e}`, state[i], T(e) - T(s), 38)),
    edges: end >= 0 ? [line('end', T(end), 14, T(end), 360, 'active')] : [],
    texts: Array.from({ length: 12 }, (_, t) => text(`t${t}`, T(t), 392, t, 'dim', 13)),
  });
  snap('Fit as many meetings as possible into one room. Sort them by finish time.', -1);
  let end = 0;
  jobs.forEach(([n, s, e], i) => {
    const ok = s >= end;
    state[i] = 'active';
    snap(`Consider ${n}: it starts at ${s}.`, end);
    state[i] = ok ? 'done' : 'dim';
    if (ok) end = e;
    snap(ok ? `Take ${n}. The room is now busy until ${e}.` : `Skip ${n}: it overlaps a meeting already chosen.`, end);
  });
  snap('Always taking the earliest finish leaves the most room: three meetings, the maximum.', end);
  return frames;
}

function bits(): Frame[] {
  const frames: Frame[] = [];
  const X = (i: number) => rowX(i, 8, 68) + 50;
  const to = (v: number) => v.toString(2).padStart(8, '0').split('');
  let n = 0b10110100, count = 0;
  const snap = (caption: string) => {
    const rows: [string, number, number][] = [['n', n, 90], ['m', Math.max(n - 1, 0), 200], ['r', n & (n - 1), 310]];
    frames.push({
      caption,
      nodes: rows.flatMap(([id, v, y]) => to(v).map((b, i) => box(`${id}${i}`, X(i), y, b, b === '1' ? (id === 'r' ? 'done' : 'active') : 'dim', 56, 56))),
      texts: [
        text('ln', 100, 96, `n = ${n}`), text('lm', 100, 206, 'n − 1'), text('lr', 100, 316, 'n AND (n − 1)'),
        text('c', 450, 394, `set bits counted: ${count}`, 'done', 18),
      ],
    });
  };
  snap('Counting 1 bits: n AND (n − 1) always erases the lowest set bit.');
  while (n) {
    const next = n & (n - 1);
    count++;
    snap(`The lowest 1 in ${n} disappears, leaving ${next}.`);
    n = next;
  }
  snap(`n reached 0 after ${count} rounds, so the number had ${count} set bits.`);
  return frames;
}

export const SCENES: Record<string, () => Frame[]> = {
  'big-o': bigO, recursion, 'arrays-basics': arrays, 'linked-list-basics': linkedList, stacks, 'binary-trees': binaryTree,
  queues, 'hash-tables': hashTable, 'merge-sort': mergeSort, 'binary-search': () => binarySearch(),
  'dynamic-programming': dynamicProgramming, 'graphs-intro': graphBfs, 'heaps-priority-queues': heap, trie,
  'union-find': unionFind, backtracking, 'greedy-algorithms': greedy, 'bit-manipulation': bits,
};
