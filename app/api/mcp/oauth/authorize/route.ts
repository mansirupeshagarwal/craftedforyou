import { connection } from "next/server";
import { dermatPasswordMatches } from "@/lib/dermat/auth";
import { issueCode, mcpUrl, oauthReady, readAuthorizeRequest } from "@/lib/dermat/oauth";
import { rateLimited } from "@/lib/rate-limit";

const FIELDS = ["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "state", "resource"];

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function page(body: string, status: number, formTarget = "") {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Connect Claude</title><style>body{font:16px/1.5 system-ui,sans-serif;color:#1f2a4d;background:#f5f3fa;margin:0;padding:24px}main{max-width:380px;margin:10vh auto;background:#fff;border-radius:18px;padding:24px}h1{font-size:22px;margin:0 0 8px}label{display:block;font-weight:600;margin-top:16px}input,button{box-sizing:border-box;width:100%;font:inherit;padding:12px;border-radius:10px;border:1px solid #b9bdcc;margin-top:6px}button{background:#3c57a8;color:#fff;border:0;font-weight:700;margin-top:16px}.error{color:#8f1d1d;font-weight:600}</style></head><body><main>${body}</main></body></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Frame-Options": "DENY",
        "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' ${formTarget}`,
      },
    },
  );
}

const invalid = () => page("<h1>This sign-in link is not valid</h1><p>Start again from the connector settings in Claude.</p>", 400);
const notReady = () => page("<h1>Sign-in is not set up</h1><p>The panel password or DERMAT_API_TOKEN is missing on the server.</p>", 503);

function form(params: URLSearchParams, redirectUri: string, status = 200, error = "") {
  const target = new URL(redirectUri);
  const hidden = FIELDS.filter((name) => params.has(name))
    .map((name) => `<input type="hidden" name="${name}" value="${escapeHtml(params.get(name)!)}">`)
    .join("");
  return page(
    `<h1>Connect Claude to the dermat panel</h1><p>Claude will be able to read, add, edit and delete patients. You will return to <strong>${escapeHtml(target.host)}</strong>.</p>${error ? `<p class="error" role="alert">${error}</p>` : ""}<form method="post">${hidden}<label>Panel password<input type="password" name="password" autocomplete="current-password" required autofocus></label><button>Allow access</button></form>`,
    status,
    target.origin,
  );
}

export async function GET(request: Request) {
  await connection();
  if (!oauthReady()) return notReady();
  const params = new URL(request.url).searchParams;
  const authorize = readAuthorizeRequest(params, mcpUrl(request));
  return authorize ? form(params, authorize.redirectUri) : invalid();
}

export async function POST(request: Request) {
  await connection();
  const limited = rateLimited(request, "password", 10, 15);
  if (limited) return limited;
  if (!oauthReady()) return notReady();
  const params = new URLSearchParams(await request.text());
  const authorize = readAuthorizeRequest(params, mcpUrl(request));
  if (!authorize) return invalid();
  if (!dermatPasswordMatches(params.get("password") ?? undefined)) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return form(params, authorize.redirectUri, 401, "Wrong password.");
  }
  const target = new URL(authorize.redirectUri);
  target.searchParams.set("code", issueCode(authorize, mcpUrl(request)));
  if (authorize.state) target.searchParams.set("state", authorize.state);
  return new Response(null, {
    status: 303,
    headers: { Location: target.href, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
