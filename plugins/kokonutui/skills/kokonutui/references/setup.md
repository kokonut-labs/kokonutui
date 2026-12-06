# Setting up Kokonut UI in a project

Skip any step that is already done. Run commands with the project's package manager (`npx`, `bunx --bun` or `pnpm dlx`).

1. The project needs React 19 and Tailwind CSS v4.
2. If there is no `components.json`, run `npx shadcn@latest init`.
3. Add the registry to `components.json`, keeping any registries already there:
   ```json
   {
     "registries": {
       "@kokonutui": "https://kokonutui.com/r/{name}.json"
     }
   }
   ```
4. Install the `cn` helper the components use, if `lib/utils.ts` doesn't have it: `npx shadcn@latest add https://kokonutui.com/r/utils.json`.

Full guide: https://kokonutui.com/docs/agents
