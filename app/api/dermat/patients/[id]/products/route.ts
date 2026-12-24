import { dermatJson, readBody } from "@/lib/dermat/http";
import { toImage } from "@/lib/dermat/images";
import { addProduct } from "@/lib/dermat/patients";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return dermatJson(
    request,
    async () => {
      const { id } = await params;
      if (!request.headers.get("content-type")?.includes("multipart/form-data")) {
        return { product: await addProduct(id, await readBody(request)) };
      }
      const form = await request.formData();
      const file = form.get("image");
      const fields: Record<string, unknown> = Object.fromEntries([...form].filter(([key, value]) => key !== "image" && value !== ""));
      if (fields.rating !== undefined) fields.rating = Number(fields.rating);
      if (fields.recommendReplace === "true") fields.recommendReplace = true;
      if (fields.recommendReplace === "false") fields.recommendReplace = false;
      const image = file instanceof File && file.size ? toImage(Buffer.from(await file.arrayBuffer())) : undefined;
      return { product: await addProduct(id, fields, "Claude", image) };
    },
    201,
  );
}
