# Contributing to Kokonut UI

Thanks for helping. Bug fixes, accessibility fixes, docs corrections and new components are all welcome.

By taking part you agree to follow the [code of conduct](CODE_OF_CONDUCT.md). For a security problem, follow the [security policy](SECURITY.md) instead of opening an issue.

## Before you start

- **Bug:** open a [bug report](https://github.com/kokonut-labs/kokonutui/issues/new?template=bug.yml), or send the fix directly if it's small.
- **New component or a redesign:** open a [component idea](https://github.com/kokonut-labs/kokonutui/issues/new?template=component-idea.yml) first, so you don't build something that won't fit.
- **Kokonut UI Pro:** Pro lives in another repo. Email [hi@kokonutui.pro](mailto:hi@kokonutui.pro) about it.

## Run it locally

You need [Bun](https://bun.sh) and Node.js 22.15 or newer.

```bash
git clone https://github.com/kokonut-labs/kokonutui.git
cd kokonutui
bun install
bun run dev
```

If you plan to open a pull request, fork the repo and clone your fork.

## Where things live

| Path | What it holds |
| --- | --- |
| `components/kokonutui/` | The components people install, one file each |
| `content/docs/<category>/` | One docs page per component |
| `registry/registry-components.ts` | What the shadcn CLI installs for each component |
| `hooks/` | Hooks that ship with components |
| `lib/changelog.ts` | The changelog |

## Add a component

1. Create `components/kokonutui/<name>.tsx`.
2. Add its entry to `registry/registry-components.ts`. List every npm package it imports.
3. Add its page at `content/docs/<category>/<name>.mdx`, and its name to that category's `meta.json`. Copy a nearby page for the format.

What makes a component fit:

- It has a clear place in a real app, and does one thing well.
- It looks complete right after install. Demo data as default props is fine.
- It works in a fresh shadcn/ui app, in light and dark mode, with a keyboard and with reduced motion.
- It needs no setup in the app. That rules out `next-themes`, `next/font`, and CSS or images that only exist on this site.
- It imports with `@/`, never with a relative path to another folder. The shadcn CLI only rewrites `@/` imports.

## Before you open a pull request

```bash
bun x ultracite fix     # format and fix lint errors
bun run check:changed   # the checks CI runs, on the files you changed
```

`check:changed` compares your branch with `origin/main`. On a fork, sync your `main` branch first.

Don't edit or commit `registry.json` or the files in `public/r/`. CI rebuilds them after a merge.

Keep each pull request to one change. Say what changed and why, and add a screenshot or a short recording if it changes how something looks or moves.

Contributions are released under the [MIT license](LICENSE).
