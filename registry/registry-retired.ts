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
];
