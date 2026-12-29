import type { Metadata } from "next";
import { ArticleCard, FeaturedArticle } from "@/components/shop/Journal";
import { ARTICLES } from "@/lib/shop/articles";

export const metadata: Metadata = {
  title: "Skincare Articles — Unfilter You",
  description: "Honest, no-fluff skincare guides written for Indian skin.",
};

export default function ArticlesPage() {
  const [first, ...rest] = ARTICLES;
  return (
    <section className="shopify-section section uy-jl">
      <div className="uy-ed__head">
        <span className="uy-ed__eyebrow">The Journal</span>
        <h1 className="uy-ed__heading">
          Skin talk, <span>unfiltered.</span>
        </h1>
        <p className="uy-ed__sub">Honest, no-fluff guides for Indian skin. Read before you buy.</p>
      </div>
      <FeaturedArticle article={first} heading="h2" />
      <div className="uy-jl__grid">
        {rest.map((a) => (
          <ArticleCard key={a.slug} article={a} heading="h2" />
        ))}
      </div>
    </section>
  );
}
