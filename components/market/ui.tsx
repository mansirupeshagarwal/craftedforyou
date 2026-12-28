import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@/components/Icons";
import { CHECKED_ON, inr, productImage, type Product, type StoreLink } from "@/lib/market/catalog";

function StoreButton({ store, link, product }: { store: "Amazon" | "Blinkit"; link: StoreLink; product: string }) {
  const detail = !link.inStock ? "Sold out at last check" : link.price === null ? "See sellers" : inr(link.price);
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`ms-store ms-store--${store.toLowerCase()}${link.inStock ? "" : " is-out"}`}
      aria-label={`${product} on ${store}, ${detail}, opens in a new tab`}
    >
      <span>
        <strong>{store}</strong>
        <small>{detail}</small>
      </span>
      <ArrowUpRight />
    </a>
  );
}

export function BuyLinks({ product }: { product: Product }) {
  return (
    <div className="ms-stores">
      <StoreButton store="Amazon" link={product.amazon} product={product.name} />
      {product.blinkit ? (
        <StoreButton store="Blinkit" link={product.blinkit} product={product.name} />
      ) : (
        <span className="ms-store is-none">Not on Blinkit</span>
      )}
    </div>
  );
}

export function SourceTag({ product }: { product: Product }) {
  const market = product.source === "Market pick";
  return <span className={`ms-tag${market ? " ms-tag--market" : ""}`}>{product.source}</span>;
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <li className="ms-card">
      <Link href={`/products/${product.id}`} className="ms-card__link">
        <span className="ms-card__shot">
          <Image src={productImage(product.id)} alt="" width={260} height={260} />
        </span>
        <SourceTag product={product} />
        <h3>{product.name}</h3>
      </Link>
      <p className="ms-card__for">{product.bestFor}</p>
      <p className="ms-card__price">
        Up to {inr(product.maxPrice)} <span>· {product.size}</span>
      </p>
      <BuyLinks product={product} />
    </li>
  );
}

export function StoreNote() {
  return (
    <p className="ms-note page-width">
      You buy from Amazon or Blinkit, not from us. Prices and stock were checked on {CHECKED_ON} and change by area. This
      is not medical advice.
    </p>
  );
}
