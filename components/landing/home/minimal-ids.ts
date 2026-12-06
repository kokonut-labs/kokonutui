/**
 * The minimal homepage proposals, kept apart from their client views so the
 * server route can list them in generateStaticParams.
 */
export const MINIMAL_IDS = ["a", "b", "c"] as const;
export type MinimalId = (typeof MINIMAL_IDS)[number];

export const MINIMAL_NAMES: Record<MinimalId, string> = {
  a: "One at a time",
  b: "Contents",
  c: "AI and UI",
};

export function isMinimalId(value: string): value is MinimalId {
  return (MINIMAL_IDS as readonly string[]).includes(value);
}
