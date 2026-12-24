import { connection } from "next/server";
import { mcpUrl } from "@/lib/dermat/oauth";

export async function GET(request: Request) {
  await connection();
  return Response.json({
    resource: mcpUrl(request),
    authorization_servers: [new URL(request.url).origin],
    bearer_methods_supported: ["header"],
  });
}
