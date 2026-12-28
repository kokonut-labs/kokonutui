import type { Registry } from "./schema";

/**
 * Components that left the docs but still install, because an app runs
 * `shadcn add` or `shadcn diff` on them. The build writes their JSON to
 * `public/r/` and nothing else: they stay out of the registry index, llms.txt
 * and the MCP search. For a rename, use `aliases.ts`.
 */
export const retired: Registry = [
  {
    name: "account-card",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/account-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-branches",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-branches.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-memory",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-memory.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-redact",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-redact.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-sources",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-sources.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-stack-trace",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-stack-trace.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-token-alternatives",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-token-alternatives.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "contact-sheet",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/contact-sheet.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "marking-menu",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/marking-menu.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "photo-straighten",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/photo-straighten.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "rain-glass-background",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/rain-glass-background.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "signature-pad",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/signature-pad.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "slide-text-button",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/slide-text-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "stacked-empty-state",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/stacked-empty-state.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "v0-button",
    type: "registry:component",
    registryDependencies: ["button"],
    files: [
      {
        path: "components/kokonutui/v0-button.tsx",
        type: "registry:component",
      },
    ],
  },
];
