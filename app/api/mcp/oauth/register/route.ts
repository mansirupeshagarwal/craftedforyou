import { connection } from "next/server";
import { oauthReady, registerClient } from "@/lib/dermat/oauth";

export async function POST(request: Request) {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  if (!oauthReady()) return Response.json({ error: "temporarily_unavailable" }, { status: 503, headers });
  const body = (await request.json().catch(() => null)) as { redirect_uris?: unknown } | null;
  const clientId = registerClient(body?.redirect_uris);
  if (!clientId) return Response.json({ error: "invalid_redirect_uri" }, { status: 400, headers });
  return Response.json(
    {
      client_id: clientId,
      redirect_uris: body!.redirect_uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201, headers },
  );
}
