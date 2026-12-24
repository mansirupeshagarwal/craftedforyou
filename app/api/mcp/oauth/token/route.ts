import { connection } from "next/server";
import { exchangeToken, mcpUrl, oauthReady } from "@/lib/dermat/oauth";

export async function POST(request: Request) {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  if (!oauthReady()) return Response.json({ error: "temporarily_unavailable" }, { status: 503, headers });
  const result = await exchangeToken(new URLSearchParams(await request.text()), mcpUrl(request));
  const status = !("error" in result) ? 200 : result.error === "invalid_client" ? 401 : 400;
  return Response.json(result, { status, headers });
}
