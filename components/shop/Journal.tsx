import Link from "next/link";
import { ARTICLES, ARTICLE_LOOK, articlePhoto, type Article } from "@/lib/shop/articles";

export function ArticleCard({ article, heading: H = "h3" }: { article: Article; heading?: "h2" | "h3" }) {
  const look = ARTICLE_LOOK[article.num];
  return (
    <Link className="uy-jr__card" href={`/articles/${article.slug}`}>
      <span className="uy-jr__pic">
        <img src={articlePhoto(article.num, true)} alt={look.alt} width={640} height={480} loading="lazy" />
        <span className="uy-jr__tag">{look.tag}</span>
      </span>
      <span className="uy-jr__meta">{article.readMin} min read</span>
      <H className="uy-jr__t">{article.title}</H>
    </Link>
  );
}

export function FeaturedArticle({ article, heading: H = "h3" }: { article: Article; heading?: "h2" | "h3" }) {
  const look = ARTICLE_LOOK[article.num];
  return (
    <Link className="uy-jr__feat" href={`/articles/${article.slug}`}>
      <img src={articlePhoto(article.num)} alt={look.alt} width={1024} height={768} loading="lazy" />
      <span className="uy-jr__tag">{look.tag}</span>
      <span className="uy-jr__over">
        <span className="uy-jr__meta">{article.readMin} min read</span>
        <H className="uy-jr__ft">{article.title}</H>
        <span className="uy-jr__go">Read the story &rarr;</span>
      </span>
    </Link>
  );
}

/** Home page articles: one big story and three numbered ones. */
export function JournalSection() {
  const pick = (num: number) => ARTICLES.find((a) => a.num === num)!;
  const side = [pick(10), pick(2), pick(6)];
  return (
    <section id="s-uy_journal" className="shopify-section section uy-jr">
      <div className="uy-jr__grid">
        <div className="uy-jr__intro">
          <span className="uy-ed__eyebrow">The Journal</span>
          <h2 className="uy-ed__heading">
            Skin talk, <span>unfiltered.</span>
          </h2>
          <p className="uy-ed__sub">Honest, no-fluff guides for Indian skin. Read before you buy.</p>
          <Link className="uy-ed__btn" href="/articles">
            All {ARTICLES.length} articles <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
        <FeaturedArticle article={pick(1)} />
        <ol className="uy-jr__side">
          {side.map((a, i) => (
            <li key={a.slug}>
              <Link className="uy-jr__row" href={`/articles/${a.slug}`}>
                <img src={articlePhoto(a.num, true)} alt="" width={640} height={480} loading="lazy" />
                <span>
                  <span className="uy-jr__meta">
                    0{i + 1} &middot; {ARTICLE_LOOK[a.num].tag} &middot; {a.readMin} min
                  </span>
                  <h3 className="uy-jr__t">{a.title}</h3>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
