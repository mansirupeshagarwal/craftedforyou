import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { dermatApiToken, dermatPassword } from "./auth";
import { claimOnce } from "./store";

// OAuth 2.1 with PKCE, so Claude signs in with the panel password and never sees DERMAT_API_TOKEN.
const CODE_SECONDS = 60;
const ACCESS_SECONDS = 60 * 60;
const REFRESH_SECONDS = 30 * 24 * 60 * 60;

const CLAUDE_CALLBACKS = new Set(["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"]);

type Claims = {
  type: "client" | "code" | "access" | "refresh";
  exp?: number;
  aud?: string;
  client?: string;
  redirectUris?: string[];
  redirectUri?: string;
  challenge?: string;
  jti?: string;
};

export const mcpUrl = (request: Request) => `${new URL(request.url).origin}/api/mcp`;
const now = () => Math.floor(Date.now() / 1000);
const fingerprint = (value: string) => createHash("sha256").update(value).digest("hex");

/** Changing either the panel password or DERMAT_API_TOKEN signs out every Claude connection. */
function signingKey() {
  const secret = dermatApiToken();
  const password = dermatPassword();
  if (secret.length < 32 || !password) return null;
  return createHmac("sha256", secret).update(`dermat-mcp-oauth:${password}`).digest();
}

export const oauthReady = () => signingKey() !== null;

function sign(claims: Claims) {
  const key = signingKey();
  if (!key) throw new Error("MCP sign-in is not configured");
  const body = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${body}.${createHmac("sha256", key).update(body).digest("base64url")}`;
}

function verify(token: string, type: Claims["type"]): Claims | null {
  const key = signingKey();
  const [body, signature, extra] = token.split(".");
  if (!key || !body || !signature || extra !== undefined) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  const claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Claims;
  if (claims.type !== type) return null;
  if (type !== "client" && (!claims.exp || claims.exp <= now())) return null;
  return claims;
}

/** Only Claude's own callback, or a program on the same computer such as Claude Code. */
function redirectAllowed(uri: string) {
  if (CLAUDE_CALLBACKS.has(uri)) return true;
  try {
    const url = new URL(uri);
    return url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname) && !url.username && !url.hash;
  } catch {
    return false;
  }
}

export function registerClient(redirectUris: unknown) {
  if (!Array.isArray(redirectUris) || !redirectUris.length || redirectUris.length > 5) return null;
  if (!redirectUris.every((uri) => typeof uri === "string" && uri.length < 300 && redirectAllowed(uri))) return null;
  return sign({ type: "client", redirectUris });
}

export type AuthorizeRequest = { clientId: string; redirectUri: string; challenge: string; state: string };

export function readAuthorizeRequest(params: URLSearchParams, resource: string): AuthorizeRequest | null {
  const clientId = params.get("client_id") ?? "";
  const redirectUri = params.get("redirect_uri") ?? "";
  const challenge = params.get("code_challenge") ?? "";
  const client = verify(clientId, "client");
  if (!client?.redirectUris?.includes(redirectUri) || !redirectAllowed(redirectUri)) return null;
  if (params.get("response_type") !== "code" || params.get("code_challenge_method") !== "S256") return null;
  if (!/^[\w-]{43}$/.test(challenge)) return null;
  if (params.get("resource") && params.get("resource") !== resource) return null;
  return { clientId, redirectUri, challenge, state: params.get("state") ?? "" };
}

export function issueCode(request: AuthorizeRequest, resource: string) {
  return sign({
    type: "code",
    exp: now() + CODE_SECONDS,
    aud: resource,
    client: fingerprint(request.clientId),
    redirectUri: request.redirectUri,
    challenge: request.challenge,
    jti: randomBytes(16).toString("hex"),
  });
}

function accessToken(resource: string, client: string) {
  return {
    access_token: sign({ type: "access", exp: now() + ACCESS_SECONDS, aud: resource, client }),
    token_type: "Bearer",
    expires_in: ACCESS_SECONDS,
  };
}

export async function exchangeToken(params: URLSearchParams, resource: string) {
  const clientId = params.get("client_id") ?? "";
  if (!verify(clientId, "client")) return { error: "invalid_client" };
  if (params.get("resource") && params.get("resource") !== resource) return { error: "invalid_target" };
  const client = fingerprint(clientId);

  if (params.get("grant_type") === "authorization_code") {
    const code = verify(params.get("code") ?? "", "code");
    const challenge = createHash("sha256")
      .update(params.get("code_verifier") ?? "")
      .digest("base64url");
    const valid =
      code?.jti && code.aud === resource && code.client === client && code.redirectUri === params.get("redirect_uri") && code.challenge === challenge;
    if (!valid || !(await claimOnce(code.jti!))) return { error: "invalid_grant" };
    return {
      ...accessToken(resource, client),
      refresh_token: sign({ type: "refresh", exp: now() + REFRESH_SECONDS, aud: resource, client }),
    };
  }

  if (params.get("grant_type") === "refresh_token") {
    const refresh = verify(params.get("refresh_token") ?? "", "refresh");
    if (!refresh || refresh.aud !== resource || refresh.client !== client) return { error: "invalid_grant" };
    return accessToken(resource, client);
  }
  return { error: "unsupported_grant_type" };
}

export function mcpAccessAllowed(request: Request) {
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  return Boolean(token && verify(token, "access")?.aud === mcpUrl(request));
}
