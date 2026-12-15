import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PageSections } from "@galung/ui";
import { SiteHeader } from "../site-header";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Design review | Galung",
  robots: { index: false, follow: false, noarchive: true },
};

const navigation = [
  { id: "products", parentId: null, label: "Products", href: "#products", sortOrder: 1 },
  { id: "features", parentId: null, label: "Features", href: "#features", sortOrder: 2 },
  { id: "portfolio", parentId: null, label: "Portfolio", href: "#portfolio", sortOrder: 3 },
  { id: "news", parentId: null, label: "News", href: "#news", sortOrder: 4 },
  { id: "about", parentId: null, label: "About", href: "#products", sortOrder: 5 },
];

const sections = [
  {
    type: "hero",
    data: {
      eyebrow: "MUSIC FOR EVERYONE",
      heading: "Music Beyond Sound",
      body: "A visual music platform for Angklung ensembles, bringing traditional music and inclusive technology together.",
      image: "/images/hero/galung-hero-main.webp",
      imageAlt: "Pemain angklung berlatih bersama dalam suasana alam yang hangat",
      buttonLabel: "Download Galung",
      buttonHref: "/design-review#download",
    },
  },
  {
    type: "feature-cards",
    data: {
      heading: "Music, Inclusion, Together",
      cards: [
        { title: "Inclusive", body: "Music for everyone, with or without hearing." },
        { title: "Visual", body: "Clear rhythm guidance that makes learning intuitive." },
        { title: "Collaborative", body: "Play, learn, and create together in ensembles." },
        { title: "Accessible", body: "More ways to participate in music education." },
      ],
    },
  },
  {
    type: "image-text",
    data: {
      heading: "One platform for music education",
      body: "Galung turns visual rhythm cues into a shared Angklung learning experience. Its public product information stays grounded in the capabilities documented by the product team.",
      image: "/images/products/galung-product-laptop.webp",
      imageAlt: "Laptop showing a forest-green abstract music interface",
      imagePosition: "right",
      buttonLabel: "Discover Galung",
      buttonHref: "/design-review#features",
    },
  },
  {
    type: "image-gallery",
    data: {
      heading: "Featured Portfolio",
      images: [
        {
          src: "/images/portfolio/portfolio-angklung-ensemble.webp",
          alt: "Ilustrasi editorial ensemble angklung di panggung",
        },
        {
          src: "/images/portfolio/portfolio-music-education.webp",
          alt: "Ilustrasi editorial workshop edukasi angklung",
        },
        {
          src: "/images/portfolio/portfolio-inclusive-performance.webp",
          alt: "Ilustrasi editorial penampilan angklung inklusif",
        },
        {
          src: "/images/portfolio/portfolio-community-collaboration.webp",
          alt: "Ilustrasi editorial kolaborasi komunitas angklung",
        },
      ],
    },
  },
  {
    type: "article-listing",
    data: { heading: "Latest News", count: 3 },
  },
  {
    type: "cta",
    data: {
      heading: "Ready to Start Your Angklung Journey?",
      body: "Download information appears when a verified release is published.",
      buttonLabel: "Explore Galung",
      buttonHref: "/design-review#products",
    },
  },
];

const previewArticles = [
  {
    title: "Angklung at the world music education summit",
    excerpt: "A visual placeholder for a published editorial article.",
    slug: "design-preview-summit",
    image: "/images/news/news-cultural-event.webp",
    date: "Visual preview",
  },
  {
    title: "Building a visual music experience",
    excerpt: "An editorial image slot for product development news.",
    slug: "design-preview-product",
    image: "/images/news/news-product-development.webp",
    date: "Visual preview",
  },
  {
    title: "Learning music together",
    excerpt: "A visual placeholder for a community workshop story.",
    slug: "design-preview-workshop",
    image: "/images/news/news-community-workshop.webp",
    date: "Visual preview",
  },
];

export default function PublicDesignReviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <div className="site-frame">
      <aside className="design-review-banner">
        Development visual review · Sample content only · This route is not available in production.
      </aside>
      <SiteHeader
        items={navigation}
        locale="id"
        alternateHref={null}
        downloadHref="/design-review#download"
        currentPath="/design-review"
        homeHref="/design-review"
      />
      <main>
        <PageSections
          sections={sections}
          className="homepage-sections"
          articles={previewArticles}
          articleBaseUrl="/design-review"
        />
      </main>
      <footer className="site-footer">
        <div>
          <span className="site-brand">
            <span className="site-brand-mark" aria-hidden="true">
              G
            </span>
            <span>galung</span>
          </span>
          <p className="muted">Music for a more inclusive world.</p>
        </div>
        <nav aria-label="Footer preview">
          <ul>
            {navigation.map((item) => (
              <li key={item.id}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <small>
          Illustrative page review
          <br />
          No published CMS content
        </small>
      </footer>
    </div>
  );
}
