import { sum } from "./kit";

export interface FlowNode {
  id: string;
  name: string;
  column: number;
  color: string;
}
export interface FlowLink {
  from: string;
  to: string;
  value: number;
}
export interface PlacedNode extends FlowNode {
  value: number;
  x: number;
  y: number;
  h: number;
}
export interface PlacedLink extends FlowLink {
  x0: number;
  x1: number;
  /** Top edge where it leaves and where it lands. */
  y0: number;
  y1: number;
  h: number;
  source: PlacedNode;
  target: PlacedNode;
}

/** Columns left to right, nodes in the order given, ribbons never crossing twice. */
export function layout(
  nodes: FlowNode[],
  links: FlowLink[],
  box: {
    left: number;
    right: number;
    top: number;
    height: number;
    gap: number;
    bar: number;
    align?: "top" | "middle";
  }
) {
  const columns = Math.max(...nodes.map((n) => n.column)) + 1;
  const amountOf = (id: string) =>
    Math.max(
      sum(links.filter((l) => l.to === id).map((l) => l.value)),
      sum(links.filter((l) => l.from === id).map((l) => l.value))
    );
  const byColumn = Array.from({ length: columns }, (_, c) =>
    nodes.filter((n) => n.column === c)
  );
  const scale = Math.min(
    ...byColumn.map(
      (list) =>
        (box.height - box.gap * (list.length - 1)) /
        (sum(list.map((n) => amountOf(n.id))) || 1)
    )
  );
  const placed = new Map<string, PlacedNode>();
  byColumn.forEach((list, c) => {
    const tall =
      sum(list.map((n) => amountOf(n.id))) * scale +
      box.gap * (list.length - 1);
    let y = box.top + (box.align === "top" ? 0 : (box.height - tall) / 2);
    const x = box.left + ((box.right - box.left - box.bar) * c) / (columns - 1);
    for (const node of list) {
      const value = amountOf(node.id);
      const h = value * scale;
      placed.set(node.id, { ...node, value, x, y, h });
      y += h + box.gap;
    }
  });
  const get = (id: string) => placed.get(id) as PlacedNode;
  const out = new Map<string, number>();
  const into = new Map<string, number>();
  const ribbons = links.map((l) => ({
    ...l,
    source: get(l.from),
    target: get(l.to),
    x0: get(l.from).x + box.bar,
    x1: get(l.to).x,
    y0: 0,
    y1: 0,
    h: l.value * scale,
  })) as PlacedLink[];
  for (const r of [...ribbons].sort((a, b) => a.target.y - b.target.y)) {
    const used = out.get(r.from) ?? 0;
    r.y0 = r.source.y + used;
    out.set(r.from, used + r.h);
  }
  for (const r of [...ribbons].sort((a, b) => a.source.y - b.source.y)) {
    const used = into.get(r.to) ?? 0;
    r.y1 = r.target.y + used;
    into.set(r.to, used + r.h);
  }
  return { nodes: [...placed.values()], links: ribbons, scale };
}

/** A ribbon with level ends, `h` thick. */
export function ribbon(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  h0: number,
  h1 = h0
) {
  const m = (x0 + x1) / 2;
  const n = (v: number) => v.toFixed(2);
  return `M${n(x0)} ${n(y0)}C${n(m)} ${n(y0)} ${n(m)} ${n(y1)} ${n(x1)} ${n(y1)}V${n(y1 + h1)}C${n(m)} ${n(y1 + h1)} ${n(m)} ${n(y0 + h0)} ${n(x0)} ${n(y0 + h0)}Z`;
}
