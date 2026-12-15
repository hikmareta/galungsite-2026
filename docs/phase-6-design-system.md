# Phase 6 — Galung Design System

Date: 15 December 2026

## Direction

Galung uses the direction **Warm Editorial — Modern Heritage — Inclusive Music Technology**.
The public site uses a calm editorial composition with warm cream surfaces, forest green
areas, botanical line work, and photography that keeps people and angklung central.
The CMS uses the same identity with a denser layout and Manrope-first interface.

## Tokens

| Token        | Value     |
| ------------ | --------- |
| Forest Green | `#073F32` |
| Deep Green   | `#0B4A39` |
| Dark Green   | `#123F34` |
| Warm Cream   | `#F7F3E9` |
| Ivory        | `#FFFDF7` |
| Soft Beige   | `#EDE6D7` |
| Gold         | `#E8B94F` |
| Soft Gold    | `#F2D68B` |
| Sage         | `#DCE7D9` |
| Text Dark    | `#24342D` |
| Muted Text   | `#747B70` |
| Border       | `#E7E1D5` |

The public tokens are in `apps/web/app/design-system.css`; CMS tokens are in
`apps/cms/app/design-system.css`.

## Typography

- Playfair Display is loaded through `next/font/google` and used for editorial headings.
- Manrope is loaded through `next/font/google` and used for body copy and all interface controls.
- Font variables are attached to the root HTML element in both applications.

## Reusable patterns

- Public header with CMS-backed navigation, ID/EN switcher, download CTA, and mobile drawer.
- Public footer with CMS-backed footer links.
- Hero, feature cards, image/text, gallery, statistics, article listing, quote, FAQ, and CTA
  rendering in `packages/ui/src/page-sections.tsx`.
- Shared button, card, empty state, article card, and responsive grid styling.
- Shared UI package exports `Button`, `Card`, `FormField`, and consistent line icons.
- Buttons define primary, secondary, dark, and text variants, with focus, hover, active,
  disabled, and loading behavior. Form controls have help and error states; semantic status
  colors never rely on color alone.
- CMS shell with permission-filtered navigation, Deep Green sidebar, Warm Cream workspace,
  Ivory panels, and responsive sidebar drawer.
- Page Editor includes Sections, SEO, and Settings tabs; its section list and Media Library use
  the editorial hierarchy and responsive layouts from the reference.
- Media upload and detail drawers support Escape, initial focus, focus return, and tab trapping.
- `apps/web/app/design-review/page.tsx` and `apps/cms/app/design-review/page.tsx` provide
  non-production visual-review routes with clearly labelled sample fixtures.

## Responsive rules

- Desktop content is limited to approximately 1240px.
- Public hero becomes one column below 900px.
- Public cards use four columns, two columns, then one column.
- CMS sidebar becomes a drawer below 850px.
- Controls retain visible keyboard focus and reduced motion support.
- Visual-review routes cover the homepage design, CMS dashboard, Page Editor, and Media Library.
