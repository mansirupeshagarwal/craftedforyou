import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { ArticleCard } from "@/components/shop/Journal";
import { PRODUCTS, productImage } from "@/lib/market/catalog";
import { ARTICLES, ARTICLE_LOOK, articlePhoto, getArticle } from "@/lib/shop/articles";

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
    openGraph: { images: [articlePhoto(article.num)] },
  };
}

/** The articles use two Amazon listings that are no longer sold. The catalog has the working ones. */
const OLD_LISTINGS: Record<string, string> = { B09BBBY8SN: "cetaphil", B0H1R25712: "deconstruct" };

function productFor(href: string) {
  const asin = href.match(/\/dp\/(\w+)/)?.[1];
  if (!asin) return undefined;
  return PRODUCTS.find((p) => p.id === OLD_LISTINGS[asin] || p.amazon.url.endsWith(`/${asin}`));
}

const INLINE = /(\[[^\]]+\]\([^)]+\)|\*\*(?:[^*]|\*[^*]+\*)+\*\*|\*[^*]+\*)/g;

/** Render inline markdown: [text](url), **bold**, *italic*. */
function renderInline(text: string): React.ReactNode {
  return text.split(INLINE).map((tok, i) => {
    const link = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith("/")) return <Link key={i} href={href}>{label}</Link>;
      return (
        <a key={i} href={productFor(href)?.amazon.url ?? href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      );
    }
    if (tok.length > 4 && tok.startsWith("**")) return <strong key={i}>{renderInline(tok.slice(2, -2))}</strong>;
    if (tok.length > 2 && tok.startsWith("*")) return <em key={i}>{tok.slice(1, -1)}</em>;
    return <Fragment key={i}>{tok}</Fragment>;
  });
}

const cells = (row: string) => row.split("|").slice(1, -1).map((c) => c.trim());

function Block({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trim());
  if (lines[0].startsWith("|")) {
    const [header, , ...rows] = lines.map(cells);
    return (
      <div className="uy-ar__table" tabIndex={0} role="region" aria-label="Table">
        <table>
          <thead>
            <tr>{header.map((c, i) => <th key={i} scope="col">{renderInline(c)}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((c, j) => (j ? <td key={j}>{renderInline(c)}</td> : <th key={j} scope="row">{renderInline(c)}</th>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (lines.every((l) => l.startsWith("- [ ] "))) {
    return <ul className="uy-ar__check">{lines.map((l, i) => <li key={i}>{renderInline(l.slice(6))}</li>)}</ul>;
  }
  if (lines.every((l) => l.startsWith("- "))) {
    return <ul className="uy-ar__dots">{lines.map((l, i) => <li key={i}>{renderInline(l.slice(2))}</li>)}</ul>;
  }
  if (lines.every((l) => /^\d+\. /.test(l))) {
    return <ol className="uy-ar__steps">{lines.map((l, i) => <li key={i}><div>{renderInline(l.replace(/^\d+\. /, ""))}</div></li>)}</ol>;
  }
  return <p className={text.startsWith("**Pro tip:**") ? "uy-ar__tip" : undefined}>{renderInline(text)}</p>;
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const look = ARTICLE_LOOK[article.num];
  const blocks = article.body.split(/\n\n+/).map((b) => b.trim()).filter(Boolean);
  // Every article ends with a bold question and a line about the scan. It becomes the box at the end.
  const [, ask, answer] = blocks.pop()!.match(/^\*\*(.+?)\*\*\s+([\s\S]+)$/)!;
  const intro = blocks.splice(0, blocks.findIndex((b) => b.startsWith("### ")));

  const sections: { title: string; blocks: string[]; products: (typeof PRODUCTS)[number][] }[] = [];
  for (const b of blocks) {
    if (b.startsWith("### ")) sections.push({ title: b.slice(4), blocks: [], products: [] });
    else sections[sections.length - 1].blocks.push(b);
  }
  // Show each product's photo once, in the first section that mentions it.
  const seen = new Set<string>();
  for (const s of sections) {
    for (const [, href] of s.blocks.join("\n").matchAll(/\]\((https[^)]+)\)/g)) {
      const p = productFor(href);
      if (p && !seen.has(p.id)) {
        seen.add(p.id);
        s.products.push(p);
      }
    }
  }
  const next = [0, 1, 2].map((i) => ARTICLES[(article.num + i) % ARTICLES.length]);

  return (
    <section className="shopify-section section uy-ar">
      <div className="uy-ar__progress" aria-hidden="true" />
      <header className="uy-ar__hero">
        <img src={articlePhoto(article.num)} alt={look.alt} width={1024} height={768} fetchPriority="high" />
        <div className="uy-ar__title">
          <Link href="/articles">&larr; All articles</Link>
          <span className="uy-ed__eyebrow">{look.tag} &middot; {article.readMin} min read</span>
          <h1>{article.title}</h1>
        </div>
      </header>

      <div className="uy-ar__layout">
        <nav className="uy-ar__toc" aria-label="In this article">
          <b>In this article</b>
          <ol>
            {sections.map((s, i) => <li key={i}><a href={`#s${i + 1}`}>{renderInline(s.title)}</a></li>)}
          </ol>
        </nav>

        <article className="uy-ar__body">
          <div className="uy-ar__intro">{intro.map((b, i) => <Block key={i} text={b} />)}</div>
          {sections.map((s, i) => (
            <section key={i} id={`s${i + 1}`}>
              {i === 1 && look.inset && <img className="uy-ar__inset" src={look.inset} alt="" loading="lazy" />}
              <h2>{renderInline(s.title)}</h2>
              {s.blocks.map((b, j) => <Block key={j} text={b} />)}
              {s.products.length > 0 && (
                <div className="uy-ar__prods">
                  {s.products.map((p) => (
                    <Link key={p.id} href={`/products/${p.id}`}>
                      <img src={productImage(p.id)} alt="" width={700} height={700} loading="lazy" />
                      <span><b>{p.name}</b>{p.bestFor}</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          ))}
          <aside className="uy-ar__cta">
            <h2>{renderInline(ask)}</h2>
            <p>{renderInline(answer)}</p>
            <Link className="uy-ed__btn" href="/pages/ai_demo">Scan my face</Link>
          </aside>
        </article>
      </div>

      <div className="uy-ar__next">
        <h2 className="uy-ed__heading">Read <span>next</span></h2>
        <div className="uy-jl__grid">{next.map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
      </div>
    </section>
  );
}
