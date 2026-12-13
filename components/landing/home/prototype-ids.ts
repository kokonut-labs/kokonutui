/**
 * Prototypes of the homepage hero, each on its own page: three ways for the
 * headline to arrive, and three ways to show the live parts under it. Only
 * one thing changes per page; the rest is the homepage as it is.
 */
export const PROTOTYPES = [
  { id: "fullstop", label: "Full stop", kind: "Arrival" },
  { id: "keys", label: "Keys", kind: "Arrival" },
  { id: "dock", label: "Dock", kind: "Arrival" },
  { id: "thread", label: "Thread", kind: "Showcase" },
  { id: "shelf", label: "Shelf", kind: "Showcase" },
  { id: "pair", label: "Pair", kind: "Showcase" },
] as const;

export type PrototypeId = (typeof PROTOTYPES)[number]["id"];
