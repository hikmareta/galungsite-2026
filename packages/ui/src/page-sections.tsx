import Image from "next/image";
import { isSafeContentUrl, validatePageSections } from "@galung/types";

type ArticleCard = {
  title: string;
  excerpt: string | null;
  slug: string;
  image?: string | null;
  imageAlt?: string | null;
  date?: string | null;
};
type Props = {
  sections: unknown;
  className?: string;
  articles?: ArticleCard[];
  articleBaseUrl?: string;
};

const text = (value: unknown) => (typeof value === "string" ? value : "");
const contentLink = (value: unknown) => {
  const href = text(value);
  return isSafeContentUrl(href) ? href : "";
};
const paragraphs = (value: unknown) =>
  text(value)
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

function headingWithHighlight(value: string) {
  const parts = value.split(/(sound)/gi);
  return parts.map((part, index) =>
    /sound/i.test(part) ? <em key={`${part}-${index}`}>{part}</em> : part,
  );
}

function Action({ label, href, dark = false }: { label: string; href: string; dark?: boolean }) {
  return label && href ? (
    <a className={`page-action ${dark ? "page-action-dark" : ""}`} href={href}>
      {label} <span aria-hidden="true">↗</span>
    </a>
  ) : null;
}

export function PageSections({ sections, className, articles = [], articleBaseUrl = "" }: Props) {
  if (!Array.isArray(sections)) {
    return (
      <section className="page-section empty-state" aria-label="Konten belum tersedia">
        <p className="page-eyebrow">GALUNG</p>
        <h1>Konten sedang disiapkan.</h1>
        <p>Halaman ini belum memiliki section yang diterbitkan melalui CMS.</p>
      </section>
    );
  }

  const safeSections = sections.flatMap((section) => {
    const parsed = validatePageSections([section]);
    return parsed.success && parsed.data[0]?.visible !== false ? parsed.data : [];
  });
  const firstHeroIndex = safeSections.findIndex((section) => section.type === "hero");
  const anchorIds: Partial<Record<(typeof safeSections)[number]["type"], string>> = {
    hero: "top",
    "feature-cards": "features",
    "image-text": "products",
    "image-gallery": "portfolio",
    "article-listing": "news",
    cta: "download",
  };

  return (
    <div className={className}>
      {safeSections.map(({ type, data }, index) => {
        const heading = text(data.heading);
        const href = contentLink(data.buttonHref);
        const anchorId = anchorIds[type];
        const anchor =
          anchorId && safeSections.findIndex((section) => section.type === type) === index
            ? anchorId
            : undefined;
        const action = <Action label={text(data.buttonLabel)} href={href} />;
        switch (type) {
          case "hero": {
            const HeroHeading = index === firstHeroIndex ? "h1" : "h2";
            const image = contentLink(data.image) || "/images/hero/galung-hero-main.webp";
            return (
              <section id={anchor} className="page-section page-hero" key={index}>
                <div>
                  {text(data.eyebrow) && <p className="page-eyebrow">{text(data.eyebrow)}</p>}
                  <HeroHeading>{headingWithHighlight(heading)}</HeroHeading>
                  {text(data.body) && <p className="page-lead">{text(data.body)}</p>}
                  <div className="page-actions">
                    {action}
                    <a className="page-action page-action-secondary" href="#features">
                      Explore features <span aria-hidden="true">↓</span>
                    </a>
                  </div>
                </div>
                <Image
                  src={image}
                  alt={text(data.imageAlt) || "Pemain angklung dalam suasana latihan kolaboratif"}
                  width={1600}
                  height={1000}
                  priority
                  unoptimized={image.startsWith("http")}
                  sizes="(max-width: 900px) 100vw, 52vw"
                />
              </section>
            );
          }
          case "rich-text":
            return (
              <section className="page-section page-copy" key={index}>
                {heading && <h2>{heading}</h2>}
                {paragraphs(data.body).map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex}>{paragraph}</p>
                ))}
              </section>
            );
          case "image-text":
            return (
              <section
                id={anchor}
                className={`page-section page-image-text ${data.imagePosition === "right" ? "image-right" : ""}`}
                key={index}
              >
                {contentLink(data.image) && (
                  <Image
                    src={contentLink(data.image)}
                    alt={text(data.imageAlt)}
                    width={1200}
                    height={900}
                    loading="lazy"
                    unoptimized={contentLink(data.image).startsWith("http")}
                    sizes="(max-width: 620px) 100vw, 50vw"
                  />
                )}
                <div>
                  {heading && <h2>{heading}</h2>}
                  {paragraphs(data.body).map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex}>{paragraph}</p>
                  ))}
                  {action}
                </div>
              </section>
            );
          case "image-gallery":
            return (
              <section id={anchor} className="page-section page-gallery-section" key={index}>
                {heading && <h2>{heading}</h2>}
                <div className="page-gallery">
                  {(Array.isArray(data.images) ? data.images : []).map((image, imageIndex) => (
                    <figure key={imageIndex}>
                      {contentLink(image.src) && (
                        <Image
                          src={contentLink(image.src)}
                          alt={text(image.alt)}
                          width={900}
                          height={650}
                          unoptimized={contentLink(image.src).startsWith("http")}
                          sizes="(max-width: 620px) 100vw, 25vw"
                        />
                      )}
                      {text(image.alt) && <figcaption>{text(image.alt)}</figcaption>}
                    </figure>
                  ))}
                </div>
              </section>
            );
          case "feature-cards":
            return (
              <section className="page-section feature-section" id={anchor} key={index}>
                {heading && <h2>{heading}</h2>}
                <div className="page-cards">
                  {(Array.isArray(data.cards) ? data.cards : []).map((card, cardIndex) => (
                    <article key={cardIndex}>
                      <span className="feature-number" aria-hidden="true">
                        0{cardIndex + 1}
                      </span>
                      <h3>{text(card.title)}</h3>
                      <p>{text(card.body)}</p>
                    </article>
                  ))}
                </div>
              </section>
            );
          case "statistics":
            return (
              <section className="page-section page-statistics" key={index}>
                {heading && <h2>{heading}</h2>}
                <dl className="page-stats">
                  {(Array.isArray(data.items) ? data.items : []).map((item, itemIndex) => (
                    <div key={itemIndex}>
                      <dt>{text(item.value)}</dt>
                      <dd>{text(item.label)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          case "video-embed": {
            const videoUrl = contentLink(data.url);
            let embedUrl = "";
            try {
              const url = new URL(videoUrl);
              if (url.hostname === "youtu.be")
                embedUrl = `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
              if (url.hostname === "www.youtube.com" || url.hostname === "youtube.com") {
                const videoId = url.searchParams.get("v");
                if (videoId)
                  embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
              }
            } catch {}
            return (
              <section className="page-section" key={index}>
                {heading && <h2>{heading}</h2>}
                {embedUrl && (
                  <iframe
                    title={heading || "Video"}
                    src={embedUrl}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
              </section>
            );
          }
          case "quote":
            return (
              <figure className="page-section page-quote" key={index}>
                <blockquote>{text(data.quote)}</blockquote>
                {text(data.attribution) && <figcaption>{text(data.attribution)}</figcaption>}
              </figure>
            );
          case "cta":
            return (
              <section id={anchor} className="page-section page-cta" key={index}>
                <div>
                  {heading && <h2>{heading}</h2>}
                  {text(data.body) && <p>{text(data.body)}</p>}
                </div>
                {action}
              </section>
            );
          case "article-listing":
            return (
              <section id={anchor} className="page-section article-listing-section" key={index}>
                <p className="page-eyebrow">JOURNAL GALUNG</p>
                <h2>{heading || "Latest News"}</h2>
                <div className="page-cards">
                  {articles
                    .slice(0, typeof data.count === "number" ? data.count : 6)
                    .map((article) => (
                      <article key={article.slug}>
                        {article.image && (
                          <Image
                            src={article.image}
                            alt={article.imageAlt || ""}
                            width={900}
                            height={650}
                            unoptimized={article.image.startsWith("http")}
                            sizes="(max-width: 620px) 100vw, 25vw"
                          />
                        )}
                        {article.date && <small>{article.date}</small>}
                        <h3>
                          <a
                            href={`${articleBaseUrl}/articles/${encodeURIComponent(article.slug)}`}
                          >
                            {article.title}
                          </a>
                        </h3>
                        {article.excerpt && <p>{article.excerpt}</p>}
                      </article>
                    ))}
                </div>
                {articles.length > 0 && (
                  <a
                    className="page-action page-action-secondary"
                    href={`${articleBaseUrl}/articles`}
                  >
                    View all <span aria-hidden="true">↗</span>
                  </a>
                )}
                {!articles.length && (
                  <p className="empty-state">Belum ada artikel yang diterbitkan.</p>
                )}
              </section>
            );
          case "faq":
            return (
              <section className="page-section" key={index}>
                {heading && <h2>{heading}</h2>}
                {(Array.isArray(data.items) ? data.items : []).map((item, itemIndex) => (
                  <details key={itemIndex}>
                    <summary>{text(item.question)}</summary>
                    <p>{text(item.answer)}</p>
                  </details>
                ))}
              </section>
            );
          case "team-profile":
            return (
              <section className="page-section" key={index}>
                {heading && <h2>{heading}</h2>}
                <div className="page-cards">
                  {(Array.isArray(data.members) ? data.members : []).map((member, memberIndex) => (
                    <article key={memberIndex}>
                      {contentLink(member.image) && (
                        <Image
                          src={contentLink(member.image)}
                          alt={text(member.imageAlt)}
                          width={640}
                          height={800}
                          unoptimized={contentLink(member.image).startsWith("http")}
                          sizes="(max-width: 620px) 100vw, 25vw"
                        />
                      )}
                      <h3>{text(member.name)}</h3>
                      <p>
                        <strong>{text(member.role)}</strong>
                      </p>
                      <p>{text(member.bio)}</p>
                    </article>
                  ))}
                </div>
              </section>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
