# Installing the Kokonut UI MCP server

Kokonut UI runs a hosted, read-only MCP server. There is nothing to download or build and no API key.

1. Add a remote MCP server named `kokonutui` with the URL `https://kokonutui.com/mcp` and the Streamable HTTP transport. In Cline's MCP settings:
   ```json
   {
     "mcpServers": {
       "kokonutui": {
         "type": "streamableHttp",
         "url": "https://kokonutui.com/mcp"
       }
     }
   }
   ```
2. Check that three tools appear: `search_components`, `get_component` and `get_setup_steps`.
3. Try it: "Find a Kokonut UI chat input with a model picker and install it."

Installing a component runs the shadcn CLI in the user's project (`npx shadcn@latest add @kokonutui/<name>`). The project needs React 19 and Tailwind CSS v4; `get_setup_steps` returns the setup steps, also in skills/kokonutui/references/setup.md.

Docs: https://kokonutui.com/docs/agents#kokonut-ui-mcp-server
