# FirstPass HQ's public pages

**Rule prefix:** SITE

## Intent

The app stores need public pages for FirstPass HQ: a privacy policy, support, how to delete an account, and the list of user guides. They live at https://firstpass-hq.expo.app, built from `apps/site`. Their words are written once, in FirstPass HQ beside the store answers they must agree with (HQ's DOC-7), and copied here word for word. The pages are about how a club keeps children's data, so a visit itself sends nothing to anyone: no scripts, no fonts or images from elsewhere, nothing to track.

## Rules

### SITE-1 The words come from HQ, word for word
The privacy, support and delete-account pages are copied from FirstPassHQ's `docs/store/public-pages/` by `scripts/sync-public-pages.sh`, which records the HQ commit they came from and builds the site to check they render. They are never edited here: a change is made in HQ, then copied again. Every page copied in must build, so a copy the renderer can't show fails in CI.
- Decided: work item W9, design tab D4 of the year-end launch plan, 17 November 2026 (#42); final pages from HQ #229 and #230 (#47)
- Code: `scripts/sync-public-pages.sh`, `apps/site/content/SOURCE.md::Change the words there`
- Tests: `apps/site/src/__tests__/site.test.ts::all build, so a copy from HQ that the renderer can’t show fails here first`

### SITE-2 A visit sends nothing to anyone else
The pages are plain HTML with no JavaScript, no web fonts and a content security policy closed to scripts, frames and other sites. The Markdown renderer escapes everything first, refuses tables, code blocks and HTML comments, shows raw HTML as text, and allows links only to `https:`, `mailto:` or a page on the site. Only the guides page may link to another site, and only to the role guides FirstPass HQ publishes (HQ's DOC-6), one set for every club; never a manual or a brochure.
- Decided: 17 November 2026 (#42); the guides page, Matt chose GitHub Pages for the PDFs, 26 November 2026 (#54); one set of guides for every club, Matt, 24 December 2026 ("Just have one set for both.")
- Superseded: the guides listed in the FirstPass HQ and West Coast Thunder editions, 26 November 2026; replaced 24 December 2026 by one set
- Code: `apps/site/src/markdown.ts`, `apps/site/src/site.ts`
- Tests: `apps/site/src/__tests__/markdown.test.ts::escapes every character that can open markup or end an attribute`, `apps/site/src/__tests__/markdown.test.ts::shows raw HTML as text`, `apps/site/src/__tests__/markdown.test.ts::refuses a link to a script address`, `apps/site/src/__tests__/site.test.ts::keeps the content security policy closed to scripts, frames and other sites`, `apps/site/src/__tests__/site.test.ts::shows a page’s HTML as text rather than running it`, `apps/site/src/__tests__/site.test.ts::links every role’s guide once, from the one set every club reads (Matt, 24 December 2026)`, `apps/site/src/__tests__/site.test.ts::never offers the Warriors pitch, a manual or a brochure`

### SITE-3 The site and Vision on the web are published by hand, never with a blank
Deploy web runs only when someone presses it, for the site or for Vision. It refuses to publish the site while any page holds placeholder text or a blank such as `[SUPPORT EMAIL]`. The first press fixed each address for good (Expo keeps a subdomain even after a project is deleted), so only the production addresses are handed out. After the pages are copied again, Deploy web is pressed so the live pages match.
- Decided: Matt, 17 November 2026: yes to Expo Hosting for the pages and for Vision; the pages went live 19 November 2026
- Code: `.github/workflows/deploy-web.yml`, `apps/site/src/build.ts::refuses placeholder pages`
- Tests: `apps/site/src/__tests__/site.test.ts::lists the pages that still hold placeholder text`, `apps/site/src/__tests__/site.test.ts::lists the pages that still have a blank such as [SUPPORT EMAIL]`, `apps/site/src/__tests__/site.test.ts::does not take a link in capitals for a blank`
