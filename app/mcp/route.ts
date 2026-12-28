import { createMcpHandler } from "@modelcontextprotocol/server";
import { createKokonutServer } from "@/lib/mcp/server";
import type { SkillAudience } from "@/lib/mcp/skill";

/**
 * The Kokonut UI MCP server at /mcp, over Streamable HTTP. Stateless: each
 * request gets a fresh server, so it runs on serverless functions as is.
 * Clients on the 2026-07-28 revision also get the `kokonutui` skill; older
 * clients get the tools through the SDK's stateless fallback.
 */
const createHandler = (audience: SkillAudience) =>
  createMcpHandler(() => createKokonutServer(audience), {
    onerror: (error) => console.error("[mcp]", error),
  });

const handler = createHandler("default");

/** `/mcp?client=hermes`, the URL in the Hermes plugin. Only the skill differs. */
const hermesHandler = createHandler("hermes");

/**
 * Browser clients (inspectors, directory playgrounds) can call it too. Safe
 * to open to every origin: it is public, read-only and uses no cookies.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(CORS)) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const serve = async (request: Request) => {
  const isHermes = new URL(request.url).searchParams.get("client") === "hermes";
  return withCors(await (isHermes ? hermesHandler : handler).fetch(request));
};

/** A person opening /mcp in a browser lands on the setup docs. */
const get = (request: Request) =>
  request.headers.get("accept")?.includes("text/html")
    ? Response.redirect(
        new URL("/docs/agents#kokonut-ui-mcp-server", request.url),
        302
      )
    : serve(request);

const options = () => new Response(null, { status: 204, headers: CORS });

export { serve as DELETE, get as GET, options as OPTIONS, serve as POST };
