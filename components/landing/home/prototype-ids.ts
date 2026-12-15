/** Review pages for the homepage, at /prototypes/<id>. Plain data, so the server page can read it. */
export const PROTOTYPES = [
  { id: "a", label: "A · Swap" },
  { id: "b", label: "B · Shelf" },
  { id: "c", label: "C · Band" },
  { id: "d", label: "D · Split" },
  { id: "measure", label: "Measure" },
] as const;

export type PrototypeId = (typeof PROTOTYPES)[number]["id"];
