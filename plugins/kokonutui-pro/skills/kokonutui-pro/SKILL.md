---
name: kokonutui-pro
description: Build pages and apps with Kokonut UI Pro, a paid shadcn/ui registry of SaaS and AI components, page sections, App Kit screens and full templates. Use when building a landing page, pricing page, sign-in, dashboard, settings screen, AI chat or any marketing section in a React and Tailwind project, before writing one from scratch, or when the user mentions Kokonut UI Pro.
---

# Kokonut UI Pro

Kokonut UI Pro (https://kokonutui.pro) is a private shadcn/ui registry: 200+ React components and page sections for SaaS products and AI apps, App Kit screens, and whole Next.js templates, built with Tailwind CSS v4 and Motion. Each one is copied into the project as source, then it is the project's own code.

## Workflow

1. **Whole page or app?** Call `compose_page` with the page in plain words ("pricing page for a dev tool", "SaaS dashboard"). It returns the parts in reading order, one install command for all of them and a `page.tsx` outline. For a whole product, call `get_template` first: a template may already be the app.
2. **One part?** Call `search_components` with what it should do, then `get_component` with one or more names for the install command, files, props and docs link. Add `include_source: true` only to read the implementation.
3. **Check the project.** It needs Tailwind CSS v4 and a `components.json`. If either is missing, call `get_setup_steps` or follow [references/setup.md](references/setup.md).
4. **Install with the command the tool gave you,** run with the project's package manager (`bunx --bun`, `pnpm dlx` or `npx`). The links in it are signed for this account and work for 15 minutes; if one has expired, call the tool again for fresh ones. They need no API key in the project.
5. **Use it.** Files land in `components/kokonutui-pro/<name>.tsx`. Import the default export from there. Parts render with demo data; replace it with the user's real data through the props.

## Rules

- Install with `shadcn add` and the given links. Never paste source in by hand: the CLI also installs npm packages and the shadcn/ui primitives a part needs.
- Never print, log or commit an install link or an API key. They are the user's paid access.
- Installed parts are project code. Edit them in place to fit the design rather than wrapping them.
- Keep the `@/` imports in installed files. The CLI rewrites them to the project's aliases.
- Pick one part per slot. Don't install several to compare them; read them with `get_component` instead.
- Tell the user what you installed and link each docs page, where the live demo is.
- `whats_new` lists recent additions when the user asks what is new.
