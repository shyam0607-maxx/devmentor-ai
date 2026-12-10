export type Tone = 'idle' | 'active' | 'compare' | 'done' | 'dim';

export interface VNode { id: string; x: number; y: number; w: number; h: number; label: string; tone: Tone; round?: boolean }
export interface VEdge { id: string; d: string; tone: Tone; arrow?: boolean }
export interface VText { id: string; x: number; y: number; text: string; tone?: Tone; size?: number; anchor?: 'start' | 'middle' | 'end' }
export interface Frame { caption: string; nodes: VNode[]; edges?: VEdge[]; texts?: VText[] }

/* All scenes are drawn on the same 800 x 420 board. x/y are centres. */
export const box = (id: string, x: number, y: number, label: string | number, tone: Tone = 'idle', w = 64, h = 52): VNode =>
  ({ id, x, y, w, h, label: String(label), tone });
export const dot = (id: string, x: number, y: number, label: string | number, tone: Tone = 'idle', d = 50): VNode =>
  ({ id, x, y, w: d, h: d, label: String(label), tone, round: true });
export const text = (id: string, x: number, y: number, value: string | number, tone?: Tone, size = 15, anchor: VText['anchor'] = 'middle'): VText =>
  ({ id, x, y, text: String(value), tone, size, anchor });
export const line = (id: string, x1: number, y1: number, x2: number, y2: number, tone: Tone = 'idle', arrow = false): VEdge =>
  ({ id, d: `M ${x1} ${y1} L ${x2} ${y2}`, tone, arrow });

/* A line that stops r short of each end point. */
export const link = (id: string, a: [number, number], b: [number, number], tone: Tone = 'idle', arrow = false, r = 27): VEdge => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
  return line(id, a[0] + ux * r, a[1] + uy * r, b[0] - ux * r, b[1] - uy * r, tone, arrow);
};

/* x centre of item i in a centred row of n items spaced `step` apart. */
export const rowX = (i: number, n: number, step: number) => 400 + (i - (n - 1) / 2) * step;

export type View = [x: number, y: number, w: number, h: number];

/* The smallest window that holds every frame of a scene, so small screens aren't spent on margins. */
export function fit(frames: Frame[]): View {
  const xs: number[] = [], ys: number[] = [];
  frames.forEach((f) => {
    f.nodes.forEach((n) => { xs.push(n.x - n.w / 2, n.x + n.w / 2); ys.push(n.y - n.h / 2, n.y + n.h / 2); });
    f.edges?.forEach((e) => (e.d.match(/-?\d+(\.\d+)?/g) ?? []).forEach((v, i) => (i % 2 ? ys : xs).push(Number(v))));
    f.texts?.forEach((t) => {
      const size = t.size ?? 15, width = t.text.length * size * 0.52;
      const left = t.anchor === 'start' ? t.x : t.anchor === 'end' ? t.x - width : t.x - width / 2;
      xs.push(left, left + width);
      ys.push(t.y - size, t.y + size * 0.35);
    });
  });
  const pad = 24;
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
  return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y];
}
