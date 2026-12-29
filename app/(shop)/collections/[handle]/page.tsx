import Link from "next/link";
import { notFound } from "next/navigation";
import AllProductsGrid from "@/components/shop/AllProductsGrid";
import ProductCard from "@/components/shop/ProductCard";
import {
  COLLECTIONS,
  CONCERN_TABS,
  FUNDAMENTAL_TABS,
  getCollectionProducts,
} from "@/lib/shop/collections";

export function generateStaticParams() {
  return Object.keys(COLLECTIONS).map((handle) => ({ handle }));
}

export default async function CollectionPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const data = getCollectionProducts(handle);
  if (!data) notFound();

  const { def, products } = data;

  if (def.group === "all") {
    return (
      <>
        <div className="shopify-section section">
          <div className="collection-hero color-scheme-1 gradient">
            <div className="collection-hero__inner page-width">
              <div className="collection-hero__text-wrapper">
                <h1 className="collection-hero__title">{def.title}</h1>
              </div>
            </div>
          </div>
        </div>
        <AllProductsGrid products={products} />
      </>
    );
  }

  const tabs = def.group === "concern" ? CONCERN_TABS : FUNDAMENTAL_TABS;

  return (
    <section className="shopify-section section">
      <div className="uy-cc color-scheme-1 gradient">
        <div className="page-width">
          <div className="uy-cc__head">
            <h1 className="uy-cc__title">{def.title}</h1>
            <div className="uy-cc__sub rte">
              <p>{def.description}</p>
            </div>
          </div>
          <nav className="uy-cc__tabs" aria-label={def.title}>
            {tabs.map((tab) => (
              <Link
                key={tab.handle}
                className="uy-cc__tab"
                href={`/collections/${tab.handle}`}
                aria-current={tab.handle === handle ? "page" : undefined}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
          <ul className="uy-cc__grid" role="list">
            {products.map((product) => (
              <li key={product.id} className="uy-cc__item">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
