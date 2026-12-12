/**
 * Old install names that still work after a component was renamed. The build
 * writes `public/r/<old>.json` as a copy of the new item, installed to the
 * old file name so existing imports keep resolving. Aliases stay out of the
 * registry index, llms.txt and the MCP search, so nothing advertises them.
 */
export const REGISTRY_ALIASES: Record<string, string> = {
  "liquid-glass-card": "now-playing",
  "swoosh-text": "extruded-text",
};
