import { dermatJson, readBody } from "@/lib/dermat/http";
import { deleteProduct, editProduct, getProduct } from "@/lib/dermat/patients";

type Context = { params: Promise<{ id: string; productId: string }> };

export async function GET(request: Request, { params }: Context) {
  return dermatJson(request, async () => {
    const { id, productId } = await params;
    return { product: await getProduct(id, productId) };
  });
}

export async function PATCH(request: Request, { params }: Context) {
  return dermatJson(request, async () => {
    const { id, productId } = await params;
    return { product: await editProduct(id, productId, await readBody(request)) };
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return dermatJson(request, async () => {
    const { id, productId } = await params;
    return { deleted: await deleteProduct(id, productId) };
  });
}
