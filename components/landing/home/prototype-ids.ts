/**
 * Prototypes of the homepage hero, each on its own page: three ways for the
 * headline to arrive, and three ways to show the live parts under it. Only
 * one thing changes per page; the rest is the homepage as it is.
 */
export const PROTOTYPES = [
  { id: "settle", label: "Settle", kind: "Arrival" },
  { id: "focus", label: "Focus", kind: "Arrival" },
  { id: "wipe", label: "Wipe", kind: "Arrival" },
  { id: "deck", label: "Deck", kind: "Showcase" },
  { id: "grid", label: "Grid", kind: "Showcase" },
  { id: "stage", label: "Stage", kind: "Showcase" },
] as const;

export type PrototypeId = (typeof PROTOTYPES)[number]["id"];
