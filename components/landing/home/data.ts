// Content for the homepage. Everything here is real: categories come from the
// docs tree, posts are copied from the existing testimonials, and commands
// match the registry and the MCP guide.

export interface CategoryItem {
  description?: string;
  name: string;
  /** What people search for, when the title and description don't say it. */
  term?: string;
  title: string;
  url: string;
}

export interface Category {
  items: CategoryItem[];
  slug: string;
  title: string;
}

const REGISTRY_NAMESPACE = "@kokonutui";

export const installCommand = (name: string) =>
  `npx shadcn@latest add ${REGISTRY_NAMESPACE}/${name}`;

// The four clients with first-class `mcp init` support (see /docs/agents).
export const MCP_CLIENTS = [
  { id: "claude", label: "Claude Code" },
  { id: "cursor", label: "Cursor" },
  { id: "vscode", label: "VS Code" },
  { id: "codex", label: "Codex" },
] as const;

export type McpClient = (typeof MCP_CLIENTS)[number]["id"];

// The offer as kokonutui.pro shows it (Pro's config/pricing.ts and
// INCLUDED); change both together.
export const PRO_PRICE = { list: 159, code: "PRO25", percent: 25, off: 40 };
export const PRO_LANDING_URL =
  "https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=landing";
export const PRO_INCLUDED = [
  "Every component and section, as source you own",
  "Every website template, current and future",
  "Install with the shadcn CLI, the MCP server or a prompt",
  "Every future release, no subscription",
] as const;

/** Four Pro stills from /docs/pro, picked to show range: hero, app, AI, card. */
export const PRO_STILLS = [
  "agent-flow-hero",
  "kanban-board",
  "slash-command-menu",
  "onboarding-checklist",
] as const;
