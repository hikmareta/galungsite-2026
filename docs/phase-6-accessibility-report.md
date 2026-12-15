# Phase 6 — Accessibility Report

Date: 15 December 2026

## Implemented checks

- Heading hierarchy is preserved in the public fallback and shared page renderer.
- Header, navigation, main content, footer, forms, sections, and article content use semantic
  landmarks.
- Mobile navigation has an accessible button, `aria-expanded`, and `aria-controls`.
- Form controls keep visible labels.
- Focus-visible styling is present in web and CMS tokens.
- Informative image alt text is rendered from CMS data with safe fallback copy.
- Decorative SVGs are non-semantic.
- CMS navigation is filtered by the existing permission model.
- Reduced motion media query is included in both design systems.
- Empty analytics and content states explain why data is unavailable instead of inventing values.
- Public visual guidance does not depend on audio.
- Text/muted colors and touch targets were adjusted after the automated contrast/target-size audit.
- Section picker traps keyboard focus and closes on Escape; section order also has explicit up/down
  buttons as a keyboard alternative.

## Automated audit

- `pnpm.cmd --filter @galung/cms test:a11y` runs axe-core 4.14 against 14 desktop/mobile states:
  public design review/contact; CMS dashboard, Page Editor, section picker, Media Library, and
  upload dialog.
- The latest audit reports zero automated WCAG 2.2 AA violations in those states.
- Playwright checks navigation behavior, section-picker focus wrap/Escape, media upload dialog
  Escape behavior, and mobile overflow.

## Remaining manual review

- A human screen-reader review has not been run.
- Axe reports manual-review items for some images/content. Review meaningful alt text after approved
  production content is loaded.
- The audit uses labelled local fixtures and does not cover every authenticated route or state.

## Current conclusion

Representative public and CMS fixture states currently have no automated WCAG 2.2 AA violations.
This result does not certify every production route or replace manual screen-reader review.
