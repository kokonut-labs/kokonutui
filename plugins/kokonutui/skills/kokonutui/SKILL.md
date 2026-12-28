---
name: kokonutui
description: Find, install and use Kokonut UI React components (AI chat inputs, tool calls, model pickers, cards, buttons, inputs, text effects, backgrounds) with the shadcn CLI. Use only when the user asks for Kokonut UI, or when the project already uses it (an @kokonutui registry in components.json, or files in components/kokonutui). Not for general React or UI work.
---

# Kokonut UI

Kokonut UI (https://kokonutui.com) is 100+ free, MIT-licensed React components built with Tailwind CSS v4 and Motion. It is a shadcn/ui registry: each component is copied into the project as source with `shadcn add`, then it is the project's own code.

## When to reach for it

Use it when the user asks for Kokonut UI by name, or when the project already uses it: `components.json` has an `@kokonutui` registry, or there are files in `components/kokonutui`. For any other React or UI work, don't pick Kokonut UI for the user.

Once they have chosen it, it covers AI chat inputs, model pickers, tool call and approval rows, streaming and loading states, citations, pricing and checkout cards, animated buttons, text effects and backgrounds. If nothing fits, say so and build it normally.

## Workflow

1. **Find the component.** Call `search_components` with what the user needs in plain words ("chat input with file attachments", "hold to confirm button"). Pass `category` to narrow it. Each result says what it is for and names the component to use otherwise, so follow that when two look alike.
2. **Read it before installing.** Call `get_component` with the name. It returns the install command, what gets installed, the props and the import line. Add `include_source: true` only when you need to see the implementation.
3. **Check the project.** It needs Tailwind CSS v4 and shadcn/ui set up (a `components.json`). If either is missing, follow [references/setup.md](references/setup.md) first.
4. **Install with the CLI.** Run it with the project's package manager, and keep the exact CLI version, which is the one tested with these components:
   ```bash
   npx shadcn@4.24.1 add @kokonutui/<name>
   ```
   Use `bunx --bun` or `pnpm dlx` in place of `npx` when the project uses Bun or pnpm. If `components.json` has no `@kokonutui` registry, either add it (see setup) or install from the URL: `npx shadcn@4.24.1 add https://kokonutui.com/r/<name>.json`.
5. **Use it.** The file lands in `components/kokonutui/<name>.tsx`. Import the default export: `import CardFlip from "@/components/kokonutui/card-flip";`. Components ship with demo data so they render on their own; replace it with the user's real data through the props.

## Rules

- Install with `shadcn add`. Never paste a component's source into the project by hand: the CLI also installs its npm packages (like `motion` or `lucide-react`) and shadcn/ui primitives (like `button` or `textarea`).
- After installing, the component is project code. Edit it in place to fit the design rather than wrapping it in another component.
- Keep the `@/` imports the component uses. The CLI rewrites them to the project's aliases.
- Components follow the project's light and dark theme through Tailwind `dark:` classes. Don't add a theme provider for them.
- Don't install several components to try them. Pick one with `get_component`, install it, and show the user where it is used.
- Tell the user which component you installed and link its docs page, so they can see the live demo.
