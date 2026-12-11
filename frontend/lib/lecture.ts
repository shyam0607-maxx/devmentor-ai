/* Turns a module's notes into a short spoken lesson: one segment per section, code left on the page. */
export interface Segment { title: string; points: string[]; speech: string }

const plain = (s: string) =>
  s.replace(/\*\*|`/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/* How symbols should sound. The board keeps the written form. */
const spoken = (s: string) =>
  s.replace(/O\(n²\)/g, 'O of n squared')
    .replace(/O\(n³\)/g, 'O of n cubed')
    .replace(/O\(2ⁿ\)/g, 'O of 2 to the n')
    .replace(/O\(([^)]*)\)/g, 'O of $1')
    .replace(/→|=>/g, ' then ')
    .replace(/[•│┌└]/g, ' ');

const sentence = (s: string) => (/[.!?:]$/.test(s) ? s : `${s}.`);

const short = (s: string, max = 92) => {
  const first = s.split(/(?<=[.!?])\s/)[0].replace(/[.:]$/, '');
  return first.length <= max ? first : `${first.slice(0, first.lastIndexOf(' ', max))}…`;
};

export function lecture(name: string, description: string, notes: string): Segment[] {
  const sections: { title: string; lines: string[] }[] = [];
  let fenced = false;
  for (const raw of notes.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('```')) { fenced = !fenced; continue; }
    if (fenced || !line) continue;
    const heading = line.match(/^#{1,4}\s+(.*)/);
    if (heading) { sections.push({ title: plain(heading[1]).replace(/:$/, ''), lines: [] }); continue; }
    if (!sections.length) sections.push({ title: name, lines: [] });
    sections[sections.length - 1].lines.push(plain(line.replace(/^(?:[-*•]|\d+\.)\s+/, '')));
  }

  const body = sections.filter((s) => s.lines.length).map(({ title, lines }) => {
    // Read whole lines until the section has had a fair hearing; the rest is in the notes.
    const read: string[] = [];
    for (const line of lines) {
      if (read.join(' ').length > 520) break;
      read.push(sentence(line));
    }
    return { title, points: lines.slice(0, 4).map((l) => short(l)), speech: spoken(`${sentence(title)} ${read.join(' ')}`) };
  });

  return [
    {
      title: name,
      points: [description, ...body.map((s) => s.title).filter((t) => t !== name)].slice(0, 5),
      speech: spoken(`Welcome. Today we are studying ${sentence(name)} ${sentence(description)} Let us go through it together.`),
    },
    ...body,
    {
      title: 'Over to you',
      points: ['Explore the animation below', 'Read the notes and examples', 'Then try the quiz'],
      speech: `That is the end of this lesson on ${sentence(spoken(name))} Explore the animation, read the examples, and then test yourself with the quiz. Well done.`,
    },
  ];
}
