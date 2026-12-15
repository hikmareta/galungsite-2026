# Phase 6 — Asset Inventory

Date: 15 December 2026

## Assets created

| Asset                   | File                                                                      | Status                          | Usage                             |
| ----------------------- | ------------------------------------------------------------------------- | ------------------------------- | --------------------------------- |
| Hero editorial photo    | `apps/web/public/images/hero/galung-hero-main.webp`                       | Generated visual, illustrative  | Public fallback hero              |
| Community photo         | `apps/web/public/images/about/galung-about-community.webp`                | Generated visual, illustrative  | About/page builder image          |
| Product laptop          | `apps/web/public/images/products/galung-product-laptop.webp`              | Generated visual, illustrative  | Product/page builder image        |
| Ensemble photo          | `apps/web/public/images/portfolio/portfolio-angklung-ensemble.webp`       | Generated visual, illustrative  | Portfolio/page builder image      |
| Music education         | `apps/web/public/images/portfolio/portfolio-music-education.webp`         | Generated visual, illustrative  | Portfolio/page builder image      |
| Inclusive performance   | `apps/web/public/images/portfolio/portfolio-inclusive-performance.webp`   | Generated visual, illustrative  | Portfolio/page builder image      |
| Community collaboration | `apps/web/public/images/portfolio/portfolio-community-collaboration.webp` | Generated visual, illustrative  | Portfolio/page builder image      |
| Cultural event          | `apps/web/public/images/news/news-cultural-event.webp`                    | Generated visual, illustrative  | News/page builder image           |
| Product development     | `apps/web/public/images/news/news-product-development.webp`               | Generated visual, illustrative  | News/page builder image           |
| Community workshop      | `apps/web/public/images/news/news-community-workshop.webp`                | Generated visual, illustrative  | News/page builder image           |
| Angklung tutorial       | `apps/web/public/images/tutorials/tutorial-how-to-play.webp`              | Generated visual, illustrative  | Tutorial/page builder image       |
| Creator placeholder     | `apps/web/public/images/creator/galung-creator-profile-placeholder.webp`  | Generated fictional placeholder | Use only when marked illustrative |
| Botanical left          | `apps/web/public/images/botanical/botanical-left.svg`                     | Hand-authored SVG               | Decorative section detail         |
| Botanical right         | `apps/web/public/images/botanical/botanical-right.svg`                    | Hand-authored SVG               | Decorative section detail         |

The generated visual assets contain no text, logo, watermark, or claim that the people shown
are real Galung users. They must be labelled as illustrative visual assets until the content
team approves them for publication.

## Existing asset

`apps/web/public/galung-development-hero.webp` remains available for the existing development
announcement flow. It is not used as the Phase 6 public fallback hero.

## Pending assets and verification

- No real creator portrait was added because there is no approved creator identity/photo.
- The generic creator placeholder is fictional and must remain labelled illustrative in any use.
- All published image-library outputs are WebP. Original generated PNG files were removed after conversion; asset dimensions and visual quality were checked in browser previews.
- Public page images use `next/image`; actual production delivery-format negotiation remains a deployment check.
- Source and license metadata needs to be stored in the CMS media records before publication.

## Alt text

Informative images use descriptive alt text in the page builder data. Decorative botanical SVGs
are used as background or decorative elements and do not carry semantic content.

## Provenance manifest

`docs/phase-6-assets.json` records the source, asset type, licence/provenance statement,
publication status, intended usage, and alt text for each generated or hand-authored visual.
Generated people and event images are marked illustrative; the creator portrait is a fictional
layout placeholder.
