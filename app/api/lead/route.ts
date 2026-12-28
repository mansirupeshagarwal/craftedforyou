import { getScan, getSimulation, isValidBatchId } from "@/lib/analysis";
import { normalisePhone, saveLead } from "@/lib/leads";
import { rateLimited } from "@/lib/rate-limit";

/** Save the phone number, then release the result. Body: { phone, batchId } */
export async function POST(request: Request) {
  const limited = rateLimited(request, "lead", 20, 10);
  if (limited) return limited;
  const body = (await request.json().catch(() => null)) as { phone?: unknown; batchId?: unknown } | null;
  const phone = normalisePhone(typeof body?.phone === "string" ? body.phone : "");
  const batchId = typeof body?.batchId === "string" ? body.batchId : "";

  if (!phone) {
    return Response.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
  }
  if (!isValidBatchId(batchId)) {
    return Response.json({ error: "Unknown scan. Please scan again." }, { status: 400 });
  }

  let scan;
  try {
    scan = await getScan(batchId);
  } catch (e) {
    console.error("[lead] result lookup failed", e);
    return Response.json({ error: "We couldn't load your result. Please try again." }, { status: 502 });
  }

  if (scan.state !== "done") {
    return Response.json({ error: "Your scan isn't ready yet." }, { status: 409 });
  }

  try {
    await saveLead({ phone, concern: scan.concern, batchId });
  } catch (e) {
    console.error("[lead] save failed", e);
    return Response.json({ error: "We couldn't save your number. Please try again." }, { status: 502 });
  }

  const simulation = await getSimulation(batchId);
  return Response.json({ profile: scan.profile, simulation });
}
