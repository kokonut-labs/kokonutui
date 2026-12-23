<p align="center">
  <a href="https://kokonutui.com">
    <img alt="Kokonut UI: UI and AI components that feel right" src="app/opengraph-image.png" width="800">
  </a>
</p>

<h1 align="center">Kokonut UI</h1>

<p align="center">
  Open-source React components for AI chat and agents, and the inputs, cards and buttons around them.<br>
  100+ components built with Tailwind CSS, Motion and shadcn/ui. Your agent or the shadcn CLI installs them, and they live in your codebase.
</p>

<p align="center">
  <a href="https://kokonutui.com/docs">Docs</a> ·
  <a href="https://kokonutui.com/docs/changelog">Changelog</a> ·
  <a href="https://kokonutui.com/docs/agents">Agents</a> ·
  <a href="https://kokonutui.pro/?utm_source=github&utm_medium=readme&utm_content=header">Pro</a>
</p>

## Quick start

Kokonut UI is a [shadcn/ui registry](https://ui.shadcn.com/docs/registry). Add the namespace to your `components.json`:

```json
{
  "registries": {
    "@kokonutui": "https://kokonutui.com/r/{name}.json"
  }
}
```

Then add any component by name:

```bash
npx shadcn@latest add @kokonutui/ai-tool-approval
```

```tsx
import AIToolApproval from "@/components/kokonutui/ai-tool-approval";

export default function Page() {
  return <AIToolApproval />;
}
```

The CLI writes the source to `components/kokonutui/` and installs its dependencies. You own the code from there. Full setup, including monorepos, is in the [installation guide](https://kokonutui.com/docs).

You can also install straight from this repo, with no `components.json` changes:

```bash
npx shadcn@latest add kokonut-labs/kokonutui/ai-tool-approval
```

## Components

| Category | Examples |
| --- | --- |
| [AI](https://kokonutui.com/docs/ai) | Tool Calls, Tool Approval, Checkout, Diff Review, Model Selector, Inline Citations, Voice |
| [Buttons](https://kokonutui.com/docs/buttons) | Slide to Confirm, Hold Button, Undo Button, Magnet Button, Tear Button |
| [Cards](https://kokonutui.com/docs/cards) | Apple Activity Card, Boarding Pass, Currency Transfer, Uptime Card, Receipt Printer |
| [Inputs](https://kokonutui.com/docs/inputs) | Seat Map, Wheel Picker, Signature Pad, Time Zone Planner, Amount Pad |
| [Navigation](https://kokonutui.com/docs/navigation) | Command Palette, Marking Menu, Smooth Drawer, Swipe Tabs, Status Island |
| [Media](https://kokonutui.com/docs/media) | Clip Trimmer, Synced Transcript, Photo Straighten, Focal Point Picker |
| [Feedback](https://kokonutui.com/docs/feedback) | Promise Toast, Inline Alert, Save Status, Empty State, Helpful Rating |
| [Text](https://kokonutui.com/docs/texts) | Split Flap Text, Spoiler Text, Typing Text, Marker Text |
| [Backgrounds](https://kokonutui.com/docs/backgrounds) | Caustics, Halftone, Topo, Rain Glass, Drape |

Every component has a live demo, its source, and the packages it installs on its docs page. New ones land in the [changelog](https://kokonutui.com/docs/changelog).

## Use with AI agents

Claude Code, Cursor, VS Code and Codex can search and install Kokonut UI components through the [shadcn MCP server](https://ui.shadcn.com/docs/mcp), or through Kokonut UI's own MCP server at `https://kokonutui.com/mcp`, which adds a skill that teaches the agent to find and install components (`claude mcp add --transport http kokonutui https://kokonutui.com/mcp`). In Claude, install it from the [Claude Directory](https://claude.ai/plugins/id/plugin_01LCnXTMXb4iAFR2ik4T6mVm). The [Agents page](https://kokonutui.com/docs/agents) has the one-line setup for each editor and a rules file to drop in. The docs are also available as plain text at [kokonutui.com/llms.txt](https://kokonutui.com/llms.txt).

## Kokonut UI Pro

[Kokonut UI Pro](https://kokonutui.pro/?utm_source=github&utm_medium=readme&utm_content=pro-section) is the UI library your agent builds apps with: AI and UI components, app pages and full Next.js [templates](https://kokonutui.com/docs/templates) for AI products and SaaS. Pro components install through the same shadcn CLI.

- 330+ components, 60 of them for AI apps, 90 page sections, 20 app pages and 7 website templates
- One payment, every future release. No subscription. A Team plan covers 10 people
- Bought by 1,000+ founders, designers and developers

<a href="https://kokonutui.pro/?utm_source=github&utm_medium=readme&utm_content=pro-button">Get Kokonut UI Pro</a> · <a href="https://kokonutui.com/docs/pro?utm_source=github&utm_medium=readme&utm_content=pro-browse">Browse Pro components</a>

## What people say

> if you use @shadcn ui for your apps, you're gonna love these 7 ui libraries: kokonutui.com
>
> [Rexan Wong](https://x.com/rexan_wong)

> Super cool background paths by @dorianbaffier's, check out https://kokonutui.com
>
> [Rajiv S](https://x.com/rjv_im)

## Choosing a library

How Kokonut UI compares, written by us and kept honest about where the others fit better: [vs AI Elements](https://kokonutui.com/compare/kokonut-ui-vs-ai-elements), [vs Aceternity UI](https://kokonutui.com/compare/kokonut-ui-vs-aceternity-ui), [vs React Bits](https://kokonutui.com/compare/kokonut-ui-vs-react-bits), [best AI chat UI libraries in 2026](https://kokonutui.com/compare/best-ai-chat-ui-libraries) and [shadcn/ui alternatives for AI apps](https://kokonutui.com/compare/shadcn-ui-alternatives). Facts about the project and Pro are on [one page](https://kokonutui.com/brand-facts).

## Contributing

Issues and pull requests are welcome. To run the site locally:

```bash
git clone https://github.com/kokonut-labs/kokonutui.git
cd kokonutui
bun install
bun run dev
```

Components live in `components/kokonutui/`, their docs in `content/docs/<category>/`, and their registry entries in `registry/registry-components.ts`. Run `bun x ultracite fix` before committing. The registry JSON in `public/r/` is rebuilt by CI on merge, so you don't need to commit it.

## Sponsor

Thanks to [Vercel](https://vercel.com/oss) for sponsoring this project through the Vercel OSS Program.

**One sponsor seat is open.** Your logo sits in one quiet line under the homepage hero and at the end of every component page, seen by 50K+ developers a month. [See the seat](https://kokonutui.com/sponsor?utm_source=github&utm_medium=readme).

<a href="https://vercel.com/oss">
  <img alt="Vercel OSS Program" src="https://vercel.com/oss/program-badge.svg" />
</a>

## License

[MIT](LICENSE)
