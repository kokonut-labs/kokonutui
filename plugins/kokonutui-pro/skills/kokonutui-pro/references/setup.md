# Set up a project for Kokonut UI Pro

Skip any step that is already done.

1. The project needs React 19 and Tailwind CSS v4. Without Tailwind v4, follow https://ui.shadcn.com/docs/installation/manual first.
2. If there is no `components.json`, run:
   ```bash
   npx shadcn@latest init
   ```
3. Install with the commands the Kokonut UI Pro tools return. Their links are signed for the user's account and expire after a few minutes, so call the tool again rather than reusing an old command. No registry entry or API key is needed in the project.

## Installing without the MCP

For installs outside this chat (a teammate, CI, the shadcn CLI on its own), add the registry to `components.json`, keeping any registries already there:

```json
"registries": {
  "@kokonutui-pro": {
    "url": "https://kokonutui.pro/api/r/{name}",
    "headers": { "X-API-Key": "${KOKO_PRO_TOKEN}" }
  }
}
```

Then add `KOKO_PRO_TOKEN=<key>` to `.env.local` (the key is on https://kokonutui.pro/account), check `.env.local` is in `.gitignore`, and install with `npx shadcn@latest add @kokonutui-pro/<name>`. Ask the user for the key; never print or commit it.

Full guide: https://kokonutui.pro/docs/agents
