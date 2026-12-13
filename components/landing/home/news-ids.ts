/**
 * Prototypes of the "now a plugin in ChatGPT and Claude" news on the
 * homepage, each on its own page. Only the news changes; the rest is the
 * homepage as it is.
 */
export const NEWS = [
  { id: "line", label: "A · Line" },
  { id: "dock", label: "B · Dock" },
  { id: "section", label: "C · Section" },
] as const;

export type NewsId = (typeof NEWS)[number]["id"];
