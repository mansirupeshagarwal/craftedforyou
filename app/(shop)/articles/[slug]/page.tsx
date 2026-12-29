import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { ARTICLES, getArticle } from "@/lib/shop/articles";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return { title: "Article not found — Unfilter You" };
  return {
    title: `${article.title} — Unfilter You`,
    description: article.excerpt,
  };
}

/** Render inline markdown: [text](url), **bold**, *italic*. */
function renderInline(text: string) {
  const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    const link = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith("/")) {
        return (
          <Link key={i} href={href} className="link underlined-link" style={{ color: "#4e54a6", fontWeight: 600 }}>
            {label}
          </Link>
        );
      }
      return (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="link underlined-link"
          style={{ color: "#4e54a6", fontWeight: 600 }}
        >
          {label}
        </a>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**")) {
      return <strong key={i}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith("*") && tok.endsWith("*")) {
      return <em key={i}>{tok.slice(1, -1)}</em>;
    }
    return <Fragment key={i}>{tok}</Fragment>;
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const blocks = article.body.split(/\n\n+/);

  return (
    <section className="shopify-section section">
      <article className="page-width section-main-padding" style={{ maxWidth: "76rem" }}>
        <Link
          href="/articles"
          style={{ display: "inline-block", marginBottom: "2rem", fontSize: "1.4rem", fontWeight: 600, color: "#4e54a6", textDecoration: "none" }}
        >
          &larr; All skincare articles
        </Link>

        <p style={{ margin: "0 0 0.8rem", fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#4e54a6" }}>
          Article {String(article.num).padStart(2, "0")} &middot; {article.readMin} min read
        </p>
        <h1 style={{ margin: "0 0 2.4rem", fontSize: "clamp(2.6rem, 4vw, 3.8rem)", lineHeight: 1.2, color: "#17172b" }}>
          {article.title}
        </h1>

        <div style={{ display: "grid", gap: "1.6rem", fontSize: "1.6rem", lineHeight: 1.75, color: "#2b2940" }}>
          {blocks.map((block, idx) => {
            const trimmed = block.trim();
            if (!trimmed) return null;
            if (trimmed.startsWith("### ")) {
              return (
                <h2 key={idx} style={{ margin: "1.6rem 0 0", fontSize: "2.2rem", lineHeight: 1.3, color: "#17172b" }}>
                  {renderInline(trimmed.slice(4))}
                </h2>
              );
            }
            const lines = trimmed.split("\n");
            if (lines.every((l) => l.trim().startsWith("- "))) {
              return (
                <ul key={idx} style={{ margin: 0, paddingLeft: "2.2rem", display: "grid", gap: "0.8rem" }}>
                  {lines.map((l, j) => (
                    <li key={j}>{renderInline(l.trim().slice(2))}</li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={idx} style={{ margin: 0 }}>
                {renderInline(trimmed)}
              </p>
            );
          })}
        </div>

        <div
          style={{
            marginTop: "4rem",
            padding: "2.4rem",
            borderRadius: "2rem",
            background: "linear-gradient(135deg, #f3f0fa, #e7f4f0)",
            border: "1px solid #e2dff2",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1.6rem",
          }}
        >
          <div style={{ maxWidth: "44rem" }}>
            <h3 style={{ margin: "0 0 0.6rem", fontSize: "2rem", color: "#17172b" }}>
              Want a routine matched to your skin?
            </h3>
            <p style={{ margin: 0, fontSize: "1.45rem", lineHeight: 1.5, color: "#45465e" }}>
              Take the free 1-minute AI face scan and get dermatologist-guided picks.
            </p>
          </div>
          <Link href="/pages/ai_demo" className="button button--primary" style={{ textDecoration: "none" }}>
            Scan my face
          </Link>
        </div>
      </article>
    </section>
  );
}
