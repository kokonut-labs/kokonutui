// What the docs tell people and their agents: package-manager runners, the
// MCP config each editor reads, the rules file each one loads, and the
// machine-readable endpoints the site serves. The docs components and the
// `.md` endpoints both read from here, so the page and its Markdown agree.

import type { McpClient } from "@/components/landing/home/data";
import { siteConfig } from "@/config/site";

// biome-ignore lint/performance/noBarrelFile: one list of editors, shared with the homepage
export { MCP_CLIENTS, type McpClient } from "@/components/landing/home/data";

export const PACKAGE_MANAGERS = [
  { id: "bun", run: "bunx --bun" },
  { id: "npm", run: "npx" },
  { id: "pnpm", run: "pnpm dlx" },
] as const;

export type PackageManager = (typeof PACKAGE_MANAGERS)[number]["id"];

/** `shadcn@latest add …` run through the chosen package manager. */
export function runWith(manager: PackageManager, command: string): string {
  const run = PACKAGE_MANAGERS.find((m) => m.id === manager)?.run ?? "npx";
  return `${run} ${command}`;
}

export const REGISTRY_JSON = `{
  "registries": {
    "@kokonutui": "https://kokonutui.com/r/{name}.json"
  }
}`;

const MCP_JSON = `{
  "mcpServers": {
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}`;

// Cursor and VS Code install an MCP server from a link; the config is the
// same `npx shadcn@latest mcp` the files below hold.
const CURSOR_INSTALL_URL =
  "cursor://anysphere.cursor-deeplink/mcp/install?name=shadcn&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyJzaGFkY25AbGF0ZXN0IiwibWNwIl19";
const VSCODE_INSTALL_URL =
  "vscode:mcp/install?%7B%22name%22%3A%22shadcn%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22shadcn%40latest%22%2C%22mcp%22%5D%7D";

export const MCP_SETUP: Record<
  McpClient,
  {
    file: string;
    language: string;
    config: string;
    note: string;
    install?: { label: string; href: string };
  }
> = {
  claude: {
    file: ".mcp.json",
    language: "json",
    config: MCP_JSON,
    note: "Restart Claude Code, then run /mcp to check that shadcn is connected.",
  },
  cursor: {
    file: ".cursor/mcp.json",
    language: "json",
    config: MCP_JSON,
    note: "Turn the server on in Cursor Settings, under MCP.",
    install: { label: "Add to Cursor", href: CURSOR_INSTALL_URL },
  },
  vscode: {
    file: ".vscode/mcp.json",
    language: "json",
    config: `{
  "servers": {
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}`,
    note: "Open .vscode/mcp.json and click Start next to the shadcn server.",
    install: { label: "Add to VS Code", href: VSCODE_INSTALL_URL },
  },
  codex: {
    file: "~/.codex/config.toml",
    language: "toml",
    config: `[mcp_servers.shadcn]
command = "npx"
args = ["shadcn@latest", "mcp"]`,
    note: "Restart Codex. It reads the server from your global config.",
  },
};

export const mcpInit = (client: McpClient) =>
  `shadcn@latest mcp init --client ${client}`;

const RULES_BODY = `# Kokonut UI

This project installs components from Kokonut UI, a shadcn/ui registry.
The registry is set in components.json as "@kokonutui".

- Before building an animated or interactive component from scratch, check
  Kokonut UI: ${siteConfig.url}/llms.txt lists every component with a
  one-line description.
- Install with the shadcn CLI, never by pasting code:
  npx shadcn@latest add @kokonutui/<name>
  It writes components/kokonutui/<name>.tsx and installs its dependencies.
- Installed components are project code. Edit them in place rather than
  wrapping them.
- Any docs page is available as Markdown, with the full source, by adding
  .md to its URL, e.g. ${siteConfig.url}/docs/buttons/particle-button.md`;

export const AGENT_RULES: Record<McpClient, { file: string; content: string }> =
  {
    claude: { file: "CLAUDE.md", content: RULES_BODY },
    cursor: {
      file: ".cursor/rules/kokonutui.mdc",
      content: `---
description: Installing and editing Kokonut UI components
alwaysApply: false
---

${RULES_BODY}`,
    },
    vscode: { file: ".github/copilot-instructions.md", content: RULES_BODY },
    codex: { file: "AGENTS.md", content: RULES_BODY },
  };

const indent = (text: string) =>
  text
    .split("\n")
    .map((line) => (line ? `   ${line}` : line))
    .join("\n");

// Kokonut UI's own MCP server.
export const KOKONUT_MCP_URL = `${siteConfig.url}/mcp`;

export const SETUP_URL = `${siteConfig.url}/setup.md`;

/** The one line a person gives their agent; the steps live at SETUP_URL. */
export const SETUP_PROMPT = `Set up Kokonut UI in this project by following ${SETUP_URL}`;

// The frameworks shadcn documents. `docs` is the page under
// ui.shadcn.com/docs/installation/, `template` the `shadcn init -t` value
// that creates a new app (Laravel has none).
export const SETUP_FRAMEWORKS = {
  next: { label: "Next.js", docs: "next", template: "next" },
  vite: { label: "Vite", docs: "vite", template: "vite" },
  "react-router": {
    label: "React Router",
    docs: "react-router",
    template: "react-router",
  },
  astro: { label: "Astro", docs: "astro", template: "astro" },
  "tanstack-start": {
    label: "TanStack Start",
    docs: "tanstack",
    template: "start",
  },
  laravel: { label: "Laravel", docs: "laravel", template: undefined },
  other: { label: "React", docs: "manual", template: undefined },
} as const;

export type SetupFramework = keyof typeof SETUP_FRAMEWORKS;

const SHADCN_INSTALL_DOCS = "https://ui.shadcn.com/docs/installation";

interface SetupOptions {
  /** Write commands for this package manager. Unknown: npx, and say so. */
  packageManager?: PackageManager;
  framework?: SetupFramework;
  /** Add the step that connects the MCP server (for /setup.md). */
  connectMcp?: boolean;
}

/**
 * The setup steps an agent carries out, in one place: /setup.md, the MCP
 * server's get_setup_steps tool and the skill's setup reference.
 */
export function setupSteps({
  packageManager,
  framework,
  connectMcp = false,
}: SetupOptions = {}): string {
  const run = (command: string) => runWith(packageManager ?? "npm", command);
  const known = framework ? SETUP_FRAMEWORKS[framework] : undefined;
  const docs = known
    ? `${SHADCN_INSTALL_DOCS}/${known.docs}`
    : SHADCN_INSTALL_DOCS;
  const templates = Object.values(SETUP_FRAMEWORKS)
    .flatMap((f) => (f.template ? [f.template] : []))
    .join("|");
  const template = known ? known.template : `<${templates}>`;
  const newApp = template && run(`shadcn@latest init -t ${template}`);

  const steps = [
    `The project needs React 19, Tailwind CSS v4 and the \`@/\` import alias. If any is missing, follow ${docs} up to \`shadcn init\`.${newApp ? ` No app yet? This creates one with all three:\n${indent(newApp)}` : ""}`,
    `If the project has no components.json, run:\n${indent(run("shadcn@latest init"))}`,
    `Install the cn helper the components use. This also adds the @kokonutui registry to components.json, because shadcn finds it in its registry directory:\n${indent(run("shadcn@latest add @kokonutui/utils"))}\n   If shadcn says @kokonutui is unknown, add it to components.json yourself, keeping any registries already there, and run the command again:\n   "registries": { "@kokonutui": "${siteConfig.url}/r/{name}.json" }`,
    ...(connectMcp
      ? [
          `Connect the Kokonut UI MCP server (${KOKONUT_MCP_URL}, Streamable HTTP, no authentication) to the client you are running in. It searches the components and ships a skill for installing them. In Claude Code:
   claude mcp add --transport http kokonutui ${KOKONUT_MCP_URL}
   The command or config for every other client is at ${siteConfig.url}/docs/agents.md. If the client can't take a remote server, connect the shadcn MCP server instead:
   ${run("shadcn@latest mcp init --client <claude|cursor|vscode|codex>")}`,
        ]
      : []),
    `Add the rules below to the project's agent instructions file: CLAUDE.md, AGENTS.md, .cursor/rules/kokonutui.mdc or .github/copilot-instructions.md, whichever the project already uses. Create AGENTS.md if there is none.\n\n${indent(RULES_BODY)}`,
  ];

  const runner = packageManager
    ? `Commands below use ${runWith(packageManager, "").trim()}.`
    : "Run each command with the project's package manager (bunx --bun, pnpm dlx or npx).";
  const done = connectMcp
    ? `When you're done, tell the user in a few lines what you changed, whether they need to restart their editor for the MCP server, and suggest one component they could add next (the list is at ${siteConfig.url}/llms.txt).`
    : `When you're done, tell the user in a few lines what you changed. Then install the component they asked for, if any, with ${run("shadcn@latest add @kokonutui/<name>")} (search_components finds one).`;

  return `# Set up Kokonut UI${known && framework !== "other" ? ` in a ${known.label} project` : ""}

Kokonut UI (${siteConfig.url}) is a shadcn/ui component registry. You are an AI agent setting it up in the user's project. ${runner} Skip any step that is already done: check package.json, components.json and lib/utils.ts first. Don't change unrelated files.

${steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}

${done}

Full guide for people: ${siteConfig.url}/docs/agents
`;
}

/**
 * The setup, written for an agent to carry out, served at /setup.md. Editor
 * agnostic: the agent knows which client and package manager it runs with.
 */
export const SETUP_GUIDE = setupSteps({ connectMcp: true });

/** Per component: a prompt that installs it straight from its registry URL. */
export const componentPrompt = (name: string) =>
  `Add the ${name} component from Kokonut UI to this project with npx shadcn@latest add ${siteConfig.url}/r/${name}.json, then show me how to use it.`;

export const AGENT_PROMPTS = [
  "Show me every component in the @kokonutui registry",
  "Add @kokonutui/particle-button to my project",
  "Add an AI chat input with a model picker to the home page",
  "Build a pricing section with @kokonutui components",
];

export const AGENT_ENDPOINTS = [
  {
    path: "/mcp",
    description:
      "The Kokonut UI MCP server (Streamable HTTP): search_components, get_component, get_setup_steps and the kokonutui skill.",
  },
  {
    path: "/setup.md",
    description:
      "Setup steps written for an agent: registry, MCP server and rules file. The setup prompt points here.",
  },
  {
    path: "/llms.txt",
    description:
      "Index of every docs page, with a one-line description and a link to its Markdown.",
  },
  {
    path: "/llms-full.txt",
    description:
      "Every docs page in one file, component source included. Large; for agents that read it once.",
  },
  {
    path: "/docs/<page>.md",
    description:
      "Any docs page as Markdown, with its install command and full source. The Copy Markdown button on each page copies the same text.",
  },
  {
    path: "/r/registry.json",
    description:
      "The shadcn registry index: every component with its dependencies and files.",
  },
  {
    path: "/r/<name>.json",
    description:
      "One component's registry item, the file the CLI and the MCP server install from.",
  },
] as const;

// The one way to add Kokonut UI's own MCP server in each app: a link where
// the app installs from one, else a command, else a file or the URL.

export const CHATGPT_PLUGIN_URL =
  "https://chatgpt.com/plugins/plugin_asdk_app_6b1576763e508191a4a5c6b1f6af6879";

export const CLAUDE_DIRECTORY_URL =
  "https://claude.ai/plugins/id/plugin_01LCnXTMXb4iAFR2ik4T6mVm";

export type KokonutMcpInstall =
  | { kind: "link"; label: string; href: string }
  | { kind: "command"; command: string }
  | { kind: "file"; file: string; content: string };

export const KOKONUT_MCP_CLIENTS = [
  {
    id: "claude",
    label: "Claude",
    install: {
      kind: "link",
      label: "Add to Claude",
      href: CLAUDE_DIRECTORY_URL,
    },
    note: "Web, desktop and mobile, with the skill included.",
  },
  {
    id: "claude-code",
    label: "Claude Code",
    install: {
      kind: "command",
      command: `claude mcp add --transport http kokonutui ${KOKONUT_MCP_URL}`,
    },
    note: "Run it in your project, then /mcp to check it is connected.",
  },
  {
    id: "cursor",
    label: "Cursor",
    install: {
      kind: "link",
      label: "Add to Cursor",
      href: `cursor://anysphere.cursor-deeplink/mcp/install?name=kokonutui&config=${btoa(JSON.stringify({ url: KOKONUT_MCP_URL }))}`,
    },
    note: "Cursor opens and asks you to confirm.",
  },
  {
    id: "vscode",
    label: "VS Code",
    install: {
      kind: "link",
      label: "Add to VS Code",
      href: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: "kokonutui", type: "http", url: KOKONUT_MCP_URL }))}`,
    },
    note: "VS Code opens and asks you to confirm.",
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    install: {
      kind: "link",
      label: "Add to ChatGPT",
      href: CHATGPT_PLUGIN_URL,
    },
    note: "Opens Kokonut UI in ChatGPT's plugin directory.",
  },
  {
    id: "codex",
    label: "Codex",
    install: {
      kind: "command",
      command: `codex mcp add kokonutui --url ${KOKONUT_MCP_URL}`,
    },
    note: "Saved to ~/.codex/config.toml, so every project gets it.",
  },
  {
    id: "windsurf",
    label: "Windsurf",
    install: {
      kind: "file",
      file: "~/.codeium/windsurf/mcp_config.json",
      content: `{
  "mcpServers": {
    "kokonutui": { "serverUrl": "${KOKONUT_MCP_URL}" }
  }
}`,
    },
    note: "Then refresh the server list in Windsurf's MCP settings.",
  },
  {
    id: "gemini",
    label: "Gemini CLI",
    install: {
      kind: "command",
      command: `gemini mcp add --transport http kokonutui ${KOKONUT_MCP_URL}`,
    },
    note: "Run it in your project, then /mcp to check it is connected.",
  },
] as const satisfies readonly {
  id: string;
  label: string;
  install: KokonutMcpInstall;
  note: string;
}[];

export type KokonutMcpClient = (typeof KOKONUT_MCP_CLIENTS)[number]["id"];
