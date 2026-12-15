export const defaultHomeSections = [
  {
    type: "hero",
    data: {
      eyebrow: "MUSIC FOR EVERYONE",
      heading: "Music Beyond Sound",
      body: "A visual music platform for Angklung ensembles, bringing traditional music and inclusive technology together.",
      image: "/images/hero/galung-hero-main.webp",
      imageAlt: "Pemain angklung berlatih bersama dalam suasana alam yang hangat",
      buttonLabel: "Discover Galung",
      buttonHref: "/id/products",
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
      buttonHref: "/id/products",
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
      body: "Explore Galung and find new ways to learn, play, and create music together.",
      buttonLabel: "Explore Galung",
      buttonHref: "/id/download",
    },
  },
] as const;
