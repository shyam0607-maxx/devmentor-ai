'use client';

import { ReactNode, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const inline = (s: string): ReactNode[] =>
  s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith('**') && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part.startsWith('`') && part.length > 2 ? <code key={i}>{part.slice(1, -1)}</code>
        : part);

/* Small markdown reader for lesson notes: headings, lists, fenced code, bold, inline code. */
export function Notes({ source }: { source: string }) {
  const out: ReactNode[] = [];
  let list: { ordered: boolean; start: number; items: string[] } | null = null;
  let fence: string[] | null = null;
  const flush = () => {
    if (!list) return;
    const items = list.items.map((item, i) => <li key={i}>{inline(item)}</li>);
    out.push(list.ordered ? <ol key={out.length} start={list.start}>{items}</ol> : <ul key={out.length}>{items}</ul>);
    list = null;
  };
  const code = (lines: string[]) => out.push(<pre key={out.length}><code>{lines.join('\n')}</code></pre>);

  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('```')) {
      flush();
      if (fence) { code(fence); fence = null; } else fence = [];
      continue;
    }
    if (fence) { fence.push(raw); continue; }
    const item = line.match(/^(?:[-*•]|(\d+)\.)\s+(.*)/);
    if (item) {
      const ordered = Boolean(item[1]);
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, start: Number(item[1] ?? 1), items: [] };
      list.items.push(item[2]);
      continue;
    }
    flush();
    if (!line) continue;
    const heading = line.match(/^(#{1,4})\s+(.*)/);
    if (!heading) out.push(<p key={out.length}>{inline(line)}</p>);
    else if (heading[1].length <= 2) out.push(<h2 key={out.length}>{heading[2]}</h2>);
    else out.push(<h3 key={out.length}>{heading[2]}</h3>);
  }
  flush();
  if (fence) code(fence);
  return <div className="prose">{out}</div>;
}

export function Code({ code, children }: { code: string; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="overflow-hidden rounded-xl border border-rule bg-[#081619]">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-2">
        <div>{children}</div>
        <button type="button" onClick={copy} className="inline-flex items-center gap-2 text-sm text-mist hover:text-brass">
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="code"><code>{code}</code></pre>
    </div>
  );
}
