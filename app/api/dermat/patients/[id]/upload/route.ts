import { randomBytes } from "node:crypto";
import { DermatError } from "@/lib/dermat/errors";
import { dermatJson } from "@/lib/dermat/http";
import { toImage } from "@/lib/dermat/images";
import { patientById } from "@/lib/dermat/patients";
import { saveFile } from "@/lib/dermat/store";

const KINDS = new Set(["rx", "product", "current"]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return dermatJson(
    request,
    async () => {
      const { id } = await params;
      if (!(await patientById(id))) throw new DermatError("Unknown patient.", 404);
      const form = await request.formData();
      const file = form.get("image");
      if (!(file instanceof File) || !file.size) throw new DermatError("Choose an image file first.");
      const rawKind = form.get("kind")?.toString() ?? "product";
      const kind = KINDS.has(rawKind) ? rawKind : "product";
      const image = toImage(Buffer.from(await file.arrayBuffer()));
      const rel = `uploads/${id}/${kind}-${randomBytes(10).toString("hex")}${image.ext}`;
      await saveFile(rel, image.bytes, image.mime);
      return { url: `/api/dermat/file?p=${rel}` };
    },
    201,
  );
}
