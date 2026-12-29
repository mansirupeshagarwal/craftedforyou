import { notFound } from "next/navigation";
import ProductDetail from "@/components/shop/ProductDetail";
import { getProduct, PRODUCTS } from "@/lib/market/catalog";
import { PRODUCT_COPY } from "@/lib/shop/collections";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) notFound();

  return <ProductDetail product={product} copy={PRODUCT_COPY[product.id]} />;
}
