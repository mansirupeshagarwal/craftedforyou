import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CHECKED_ON, getProduct, inr, needsSafetyCheck, productImage, PRODUCTS, STEPS } from "@/lib/market/catalog";
import { BuyLinks, SourceTag } from "@/components/market/ui";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const product = getProduct((await params).id);
  return product ? { title: `${product.name} – Crafted for You`, description: product.bestFor } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) notFound();
  const step = STEPS.find((s) => s.id === product.step)!;

  return (
    <section className="ms-sec page-width">
      <Link href={`/shop?step=${step.id}`} className="ms-textlink">
        ← {step.label}
      </Link>
      <div className="ms-pdp">
        <div className="ms-pdp__shot">
          <Image src={productImage(product.id)} alt={product.name} width={700} height={700} preload />
        </div>
        <div>
          <SourceTag product={product} />
          <h1>{product.name}</h1>
          <p className="ms-pdp__price">
            Up to {inr(product.maxPrice)} <span>· {product.size}</span>
          </p>
          <dl>
            <div>
              <dt>Best for</dt>
              <dd>{product.bestFor}</dd>
            </div>
            <div>
              <dt>When</dt>
              <dd>{product.when}</dd>
            </div>
            <div>
              <dt>Routine step</dt>
              <dd>
                {step.num}. {step.label}
              </dd>
            </div>
          </dl>
          {needsSafetyCheck(product) && (
            <p className="ms-warn">
              Pregnant, breastfeeding, under 18 or on a skin prescription?{" "}
              <Link href="/dermatologist">Talk to a dermatologist first.</Link>
            </p>
          )}
          <BuyLinks product={product} />
          <p className="ms-muted">Checked on {CHECKED_ON}. The store shows the final price.</p>
          <Link href="/analyze" className="ms-textlink">
            Scan my skin to see if this fits
          </Link>
        </div>
      </div>
    </section>
  );
}
