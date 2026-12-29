import { demoMode, getScan, getSimulation, HautError, isValidBatchId, startScan } from "@/lib/analysis";
import { rateLimited } from "@/lib/rate-limit";

const MAX_BYTES = 4 * 1024 * 1024;
const DATA_URL = /^data:image\/(jpeg|png|webp);base64,/;

/** Start a scan. Body: { image: "data:image/jpeg;base64,..." } */
export async function POST(request: Request) {
  // Each scan is a paid Haut.AI call. The limit is loose because Indian mobile networks share IPs.
  const limited = rateLimited(request, "scan", 20, 10);
  if (limited) return limited;
  const body = (await request.json().catch(() => null)) as { image?: unknown } | null;
  const image = typeof body?.image === "string" ? body.image : "";

  if (!DATA_URL.test(image)) {
    return Response.json({ error: "Send a JPEG, PNG or WEBP photo." }, { status: 400 });
  }

  const bytes = Buffer.from(image.replace(DATA_URL, ""), "base64");
  if (bytes.length < 5_000 || bytes.length > MAX_BYTES) {
    return Response.json({ error: "That photo is too small or too large. Try again." }, { status: 400 });
  }

  try {
    const batchId = await startScan(bytes);
    return Response.json({ batchId, demo: demoMode() });
  } catch (e) {
    if (e instanceof HautError && e.status === 503) {
      return Response.json({ error: "Skin scanning isn't set up yet." }, { status: 503 });
    }
    console.error("[scan] start failed", e);
    return Response.json({ error: "We couldn't start your scan. Please try again." }, { status: 502 });
  }
}

/** Poll a scan. Never returns the concern: that is only released after a phone number. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const batchId = params.get("batchId") ?? "";
  if (!isValidBatchId(batchId)) {
    return Response.json({ error: "Unknown scan." }, { status: 400 });
  }

  if (params.get("sim") === "1") {
    const simulation = await getSimulation(batchId);
    return Response.json({ simulation });
  }

  try {
    const scan = await getScan(batchId);
    if (scan.state === "failed") return Response.json({ status: "failed", message: scan.message });
    return Response.json({ status: scan.state });
  } catch (e) {
    console.error("[scan] poll failed", e);
    return Response.json({ status: "failed", message: "Something went wrong reading your scan." });
  }
}
