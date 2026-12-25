/** A point on spoke `i` of `n`, first spoke straight up. */
export function spoke(i: number, n: number, r: number): [number, number] {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

export const polygon = (pts: [number, number][]) =>
  `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;

/** Where a label sits against its spoke. */
export function anchorOf(i: number, n: number): "start" | "middle" | "end" {
  const [x] = spoke(i, n, 1);
  if (Math.abs(x) < 0.2) {
    return "middle";
  }
  return x > 0 ? "start" : "end";
}
