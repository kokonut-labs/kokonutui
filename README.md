<p align="center">
  <a href="https://kokonutui.com">
    <img alt="Kokonut UI: UI and AI components for building apps" src="app/opengraph-image.png" width="800">
  </a>
</p>

<h1 align="center">Kokonut UI</h1>

<p align="center">
  Open-source React components for AI chat and agents, and the inputs, cards and buttons around them.<br>
  200+ components built with Tailwind CSS, Motion and shadcn/ui. Your agent or the shadcn CLI installs them, and they live in your codebase.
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
| [Inputs](https://kokonutui.com/docs/inputs) | Seat Map, Wheel Picker, Date Picker, Time Zone Planner, Amount Pad |
| [Navigation](https://kokonutui.com/docs/navigation) | Command Palette, Navigation Menu, Smooth Drawer, Swipe Tabs, Status Island |
| [Media](https://kokonutui.com/docs/media) | Video Player, Clip Trimmer, Masonry Gallery, Photo Filters, Synced Transcript |
| [Feedback](https://kokonutui.com/docs/feedback) | Promise Toast, Inline Alert, Save Status, Empty State, Helpful Rating |
| [Text](https://kokonutui.com/docs/texts) | Split Flap Text, Spoiler Text, Typing Text, Marker Text |
| [Backgrounds](https://kokonutui.com/docs/backgrounds) | Caustics, Halftone, Topo, Dot Field, Drape |

Every component has a live demo, its source, and the packages it installs on its docs page. New ones land in the [changelog](https://kokonutui.com/docs/changelog).

## Use with AI agents

Kokonut UI has its own MCP server. Your agent searches the components and installs the one you ask for. It is free and needs no account.

| App | How to add it |
| --- | --- |
| Claude | [Add from the Claude Directory](https://claude.ai/plugins/id/plugin_01LCnXTMXb4iAFR2ik4T6mVm) |
| ChatGPT | [Add from the ChatGPT plugin directory](https://chatgpt.com/plugins/plugin_asdk_app_6b1576763e508191a4a5c6b1f6af6879) |
| Claude Code | `claude mcp add --transport http kokonutui https://kokonutui.com/mcp` |
| Codex | `codex mcp add kokonutui --url https://kokonutui.com/mcp` |
| Gemini CLI | `gemini mcp add --transport http kokonutui https://kokonutui.com/mcp` |
| Grok Build (formerly Cursor), VS Code | [One-click install on the Agents page](https://kokonutui.com/docs/agents#kokonut-ui-mcp-server) |
| Kiro | [Add to Kiro](https://kiro.dev/launch/mcp/add?name=kokonutui&config=%7B%22url%22%3A%22https%3A%2F%2Fkokonutui.com%2Fmcp%22%7D) |
| Any other app | `https://kokonutui.com/mcp` |

Then ask in plain language, for example: "Add a tool approval card to my chat."

Questions or problems: [hi@kokonutui.pro](mailto:hi@kokonutui.pro) or [open an issue](https://github.com/kokonut-labs/kokonutui/issues). What the MCP server receives is in the [privacy policy](https://kokonutui.com/privacy).

**Also for agents**

- Skill: `npx skills add kokonut-labs/kokonutui` teaches your agent when to use Kokonut UI and how to install it, without the MCP server
- [Rules file](https://kokonutui.com/docs/agents#add-a-rules-file): tells your agent to check Kokonut UI before it builds a component from scratch
- [shadcn MCP server](https://ui.shadcn.com/docs/mcp): works too, if you already use it
- [llms.txt](https://kokonutui.com/llms.txt): the docs as plain text

## Kokonut UI Pro

[Kokonut UI Pro](https://kokonutui.pro/?utm_source=github&utm_medium=readme&utm_content=pro-section) is the UI library your agent builds apps with: AI and UI components, app pages and full Next.js [templates](https://kokonutui.com/docs/templates) for AI products and SaaS. Pro components install through the same shadcn CLI.

- 250+ components, 40+ of them for AI apps, including 90 page sections and 20 app pages, plus 7 website templates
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

The [contributing guide](CONTRIBUTING.md) covers how to add a component and what to run before a pull request. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately, as described in the [security policy](SECURITY.md).

## Sponsor

Thanks to [Vercel](https://vercel.com/oss) for sponsoring this project through the Vercel OSS Program.

**One sponsor seat is open.** Your logo sits in one quiet line under the homepage hero and at the end of every component page, seen by 50K+ developers a month. [See the seat](https://kokonutui.com/sponsor?utm_source=github&utm_medium=readme).

<a href="https://vercel.com/oss">
  <img alt="Vercel OSS Program" src="https://vercel.com/oss/program-badge.svg" />
</a>

## License

[MIT](LICENSE)
