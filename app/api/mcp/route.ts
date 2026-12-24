import { connection } from "next/server";
import { dermatBearerMatches } from "@/lib/dermat/auth";
import { describeError } from "@/lib/dermat/errors";
import { mcpAccessAllowed } from "@/lib/dermat/oauth";
import { findTool, toolList } from "@/lib/dermat/tools";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const HEADERS = { "Cache-Control": "no-store" };

type Rpc = { jsonrpc?: string; id?: string | number; method?: string; params?: Record<string, unknown> };

const reply = (body: Record<string, unknown>, status = 200) => Response.json({ jsonrpc: "2.0", ...body }, { status, headers: HEADERS });

export async function POST(request: Request) {
  await connection();
  // The token is only ever read from the Authorization header, never from the URL.
  if (!mcpAccessAllowed(request) && !dermatBearerMatches(request.headers.get("authorization"))) {
    const metadata = `${new URL(request.url).origin}/.well-known/oauth-protected-resource/api/mcp`;
    return Response.json(
      { error: "Sign in required" },
      { status: 401, headers: { ...HEADERS, "WWW-Authenticate": `Bearer resource_metadata="${metadata}"` } },
    );
  }

  const body = (await request.json().catch(() => null)) as Rpc | null;
  if (!body || Array.isArray(body) || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return reply({ id: null, error: { code: -32600, message: "Invalid JSON-RPC request" } }, 400);
  }
  const { id, method, params } = body;
  if (id === undefined) return new Response(null, { status: 202 });

  if (method === "ping") return reply({ id, result: {} });
  if (method === "initialize") {
    const wanted = String(params?.protocolVersion ?? "");
    return reply({
      id,
      result: {
        protocolVersion: VERSIONS.includes(wanted) ? wanted : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "craftedforyou-dermat", version: "2.0.0" },
      },
    });
  }
  if (method === "tools/list") return reply({ id, result: { tools: toolList() } });
  if (method === "tools/call") {
    const tool = findTool(params?.name);
    if (!tool) return reply({ id, error: { code: -32602, message: "Unknown tool" } });
    try {
      const args = (params?.arguments ?? {}) as Record<string, unknown>;
      const result = await tool.run(args, new URL(request.url).origin);
      return reply({ id, result: { content: [{ type: "text", text: JSON.stringify(result) }] } });
    } catch (error) {
      return reply({ id, result: { isError: true, content: [{ type: "text", text: describeError(error).message }] } });
    }
  }
  return reply({ id, error: { code: -32601, message: "Method not found" } });
}
