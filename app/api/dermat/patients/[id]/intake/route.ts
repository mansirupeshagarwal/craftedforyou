import { dermatJson, readBody } from "@/lib/dermat/http";
import { updateIntake } from "@/lib/dermat/intake-update";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return dermatJson(request, async () => ({ intake: await updateIntake((await params).id, await readBody(request)) }));
}
