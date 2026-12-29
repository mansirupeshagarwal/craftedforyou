import type { Metadata } from "next";
import Link from "next/link";
import { ARTICLES } from "@/lib/shop/articles";

export const metadata: Metadata = {
  title: "Skincare Articles — Unfilter You",
  description: "Honest, no-fluff skincare guides written for Indian skin.",
};

export default function ArticlesPage() {
  return (
    <section className="shopify-section section">
      <div className="page-width section-main-padding" style={{ maxWidth: "108rem" }}>
        <div style={{ marginBottom: "3.2rem", textAlign: "center" }}>
          <p style={{ margin: "0 0 0.8rem", fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#4e54a6" }}>
            Skincare Library
          </p>
          <h1 style={{ margin: "0 0 1rem", fontSize: "clamp(2.8rem, 4vw, 4.2rem)", lineHeight: 1.15 }}>
            Skincare Articles
          </h1>
          <p style={{ margin: "0 auto", maxWidth: "54rem", fontSize: "1.6rem", lineHeight: 1.6, color: "rgba(var(--color-foreground), 0.72)" }}>
            Honest, no-fluff guides written for Indian skin. Understand what your skin actually needs before you buy.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(30rem, 1fr))",
            gap: "2rem",
          }}
        >
          {ARTICLES.map((article) => (
            <Link
              key={article.slug}
              href={`/articles/${article.slug}`}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
                padding: "2.4rem",
                borderRadius: "2rem",
                border: "1px solid #e8e7f3",
                background: "#fff",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <span style={{ fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#4e54a6" }}>
                {String(article.num).padStart(2, "0")} &middot; {article.readMin} min read
              </span>
              <h2 style={{ margin: 0, fontSize: "2rem", lineHeight: 1.3, fontWeight: 700, color: "#17172b" }}>
                {article.title}
              </h2>
              <p style={{ margin: 0, fontSize: "1.45rem", lineHeight: 1.6, color: "#45465e", flex: 1 }}>
                {article.excerpt}
              </p>
              <span style={{ fontSize: "1.4rem", fontWeight: 700, color: "#4e54a6", marginTop: "0.4rem" }}>
                Read article &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
