import { createMcpHandler } from "mcp-handler";
import { resolveToken } from "@/lib/token-auth";
import { INSTRUCTIONS, registerProRequired, registerTools } from "@/lib/mcp/server";
import { getPlanFor } from "@/lib/billing/server";

export const maxDuration = 60;

/**
 * MCP endpoint for Claude: https://<app>/api/mcp/<personal access token>
 * The token is part of the URL because Claude's custom connectors take a URL.
 * Only its SHA-256 hash is stored; revoked tokens and widget tokens are rejected.
 */
async function handle(req: Request, ctx: RouteContext<"/api/mcp/[token]">) {
  const { token } = await ctx.params;
  const auth = await resolveToken(token, "mcp");
  if (!auth.ok) return auth.response;

  // Once billing is on, the connector is part of Visely Pro: without it Claude only gets one tool that explains why.
  const { pro } = await getPlanFor(auth.admin, auth.userId);
  const handler = createMcpHandler((server) => (pro ? registerTools(server, { supabase: auth.admin, userId: auth.userId }, auth.canWrite) : registerProRequired(server)), {
    serverInfo: { name: "Visely", version: "0.3.0" },
    instructions: INSTRUCTIONS,
  });
  return handler(req);
}

export { handle as GET, handle as POST, handle as DELETE };
