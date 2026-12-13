import { isSafeContentUrl, validatePageSections } from "@galung/types";

type ArticleCard = { title: string; excerpt: string | null; slug: string };
type Props = { sections: unknown; className?: string; articles?: ArticleCard[]; articleBaseUrl?: string };
const text = (value: unknown) => (typeof value === "string" ? value : "");
const contentLink = (value: unknown) => {
  const href = text(value);
  return isSafeContentUrl(href) ? href : "";
};

export function PageSections({ sections, className, articles = [], articleBaseUrl = "" }: Props) {
  if (!Array.isArray(sections)) return null;
  const safeSections = sections.flatMap((section) => {
    const parsed = validatePageSections([section]);
    return parsed.success ? parsed.data : [];
  });
  const firstHeroIndex = safeSections.findIndex((section) => section.type === "hero");

  return (
    <div className={className}>
      {safeSections.map(({ type, data }, index) => {
        const heading = text(data.heading);
        const href = contentLink(data.buttonHref);
        const action = href && text(data.buttonLabel) ? <a className="page-action" href={href}>{text(data.buttonLabel)}</a> : null;
        switch (type) {
          case "hero": {
            const HeroHeading = index === firstHeroIndex ? "h1" : "h2";
            return <section className="page-section page-hero" key={index}>{text(data.eyebrow) && <p className="page-eyebrow">{text(data.eyebrow)}</p>}<HeroHeading>{heading}</HeroHeading>{text(data.body) && <p className="page-lead">{text(data.body)}</p>}{text(data.image) && contentLink(data.image) && <img src={contentLink(data.image)} alt={text(data.imageAlt)} />}{action}</section>;
          }
          case "rich-text":
            return <section className="page-section page-copy" key={index}>{heading && <h2>{heading}</h2>}{text(data.body).split(/\n{2,}/).filter(Boolean).map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}</section>;
          case "image-text":
            return <section className={`page-section page-image-text ${data.imagePosition === "right" ? "image-right" : ""}`} key={index}>{text(data.image) && contentLink(data.image) && <img src={contentLink(data.image)} alt={text(data.imageAlt)} />}<div>{heading && <h2>{heading}</h2>}{text(data.body).split(/\n{2,}/).filter(Boolean).map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}{action}</div></section>;
          case "image-gallery":
            return <section className="page-section" key={index}>{heading && <h2>{heading}</h2>}<div className="page-gallery">{(Array.isArray(data.images) ? data.images : []).map((image, imageIndex) => <figure key={imageIndex}>{contentLink(image.src) && <img src={contentLink(image.src)} alt={text(image.alt)} />}{text(image.alt) && <figcaption>{text(image.alt)}</figcaption>}</figure>)}</div></section>;
          case "feature-cards":
            return <section className="page-section" key={index}>{heading && <h2>{heading}</h2>}<div className="page-cards">{(Array.isArray(data.cards) ? data.cards : []).map((card, cardIndex) => <article key={cardIndex}><h3>{text(card.title)}</h3><p>{text(card.body)}</p></article>)}</div></section>;
          case "statistics":
            return <section className="page-section" key={index}>{heading && <h2>{heading}</h2>}<dl className="page-stats">{(Array.isArray(data.items) ? data.items : []).map((item, itemIndex) => <div key={itemIndex}><dt>{text(item.value)}</dt><dd>{text(item.label)}</dd></div>)}</dl></section>;
          case "video-embed": {
            const videoUrl = contentLink(data.url);
            let embedUrl = "";
            try {
              const url = new URL(videoUrl);
              if (url.hostname === "youtu.be") embedUrl = `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
              if (url.hostname === "www.youtube.com" || url.hostname === "youtube.com") {
                const videoId = url.searchParams.get("v");
                if (videoId) embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
              }
            } catch {}
            return <section className="page-section" key={index}>{heading && <h2>{heading}</h2>}{embedUrl && <iframe title={heading || "Video"} src={embedUrl} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />}</section>;
          }
          case "quote":
            return <figure className="page-section page-quote" key={index}><blockquote>{text(data.quote)}</blockquote>{text(data.attribution) && <figcaption>{text(data.attribution)}</figcaption>}</figure>;
          case "cta":
            return <section className="page-section page-cta" key={index}>{heading && <h2>{heading}</h2>}{text(data.body) && <p>{text(data.body)}</p>}{action}</section>;
          case "article-listing":
            return <section className="page-section" key={index}><h2>{heading || "Artikel"}</h2><div className="page-cards">{articles.slice(0, typeof data.count === "number" ? data.count : 6).map((article) => <article key={article.slug}><h3><a href={`${articleBaseUrl}/articles/${encodeURIComponent(article.slug)}`}>{article.title}</a></h3>{article.excerpt && <p>{article.excerpt}</p>}</article>)}</div>{articles.length > 0 && <a className="page-action" href={`${articleBaseUrl}/articles`}>Lihat semua artikel</a>}</section>;
          case "faq":
            return <section className="page-section" key={index}>{heading && <h2>{heading}</h2>}{(Array.isArray(data.items) ? data.items : []).map((item, itemIndex) => <details key={itemIndex}><summary>{text(item.question)}</summary><p>{text(item.answer)}</p></details>)}</section>;
          case "team-profile":
            return <section className="page-section" key={index}>{heading && <h2>{heading}</h2>}<div className="page-cards">{(Array.isArray(data.members) ? data.members : []).map((member, memberIndex) => <article key={memberIndex}>{contentLink(member.image) && <img src={contentLink(member.image)} alt={text(member.imageAlt)} />}<h3>{text(member.name)}</h3><p><strong>{text(member.role)}</strong></p><p>{text(member.bio)}</p></article>)}</div></section>;
          default:
            return null;
        }
      })}
    </div>
  );
}
