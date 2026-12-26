# Search, answer engines and accessibility

The portal applies the search, answer-engine (GEO/LLMO/AEO), accessibility and
hardening practices of the KaririCode site generator for Cifra & Braço
(`chord-and-fret-sitegen`: its search gate `scripts/seo-gate.mjs`, its WCAG 2.2
gate `scripts/a11y-full.mjs`, its `.htaccess` and its IndexNow client), adapted
to one domain with English pages and a Brazilian Portuguese landing.

Every rule lives in one module and is enforced by a gate over the built site, so a
rule cannot pass in the page and fail in the gate.

```
knowledge bundles ─▶ prepare.mjs + seo-pages.mjs ─▶ frontmatter (heading, description, kc)
                                                        │
portal-pages.mjs (home, workspaces, statement, 404) ────┤
site-identity.mjs (brand, limits, cards, JSON-LD) ──────┤
                                                        ▼
                         src/route-seo.ts (Starlight route middleware: <head> of every page)
                                                        │
                         astro build ─▶ geo-integration.mjs (llms.txt, Markdown twins,
                                        robots.txt, CSP, .htaccess, sitemap)
                                                        │
                         gates: seo-gate · a11y-static · a11y-browser ─▶ deploy ─▶ IndexNow
```

## What each page carries

| Element | Rule | Where |
| --- | --- | --- |
| `<title>` | 25 to 60 characters; the subject first; ` \| KaririCode` only when it fits and the title does not already carry the brand; no em dash; unique | `fitTitle` in `site-identity.mjs`; per page in `seo-pages.mjs` and `portal-pages.mjs` |
| meta description | 120 to 155 characters of complete sentences, fact first, unique; built by priority (`fitDescription`), never cut | same |
| visible heading | one `<h1>`; for documents, the document's own first heading (the file path is no longer a title); body headings start at level 2 and never skip a level | `seo-pages.mjs`, `normalizeHeadings` in `safe-markdown.mjs` |
| lead | generated pages open with a 20 to 70 word answer (entity, attributes, counts); README, guides and decisions keep the author's text | `seo-pages.mjs`, `centerLead` in `portal-pages.mjs` |
| language | `<html lang>` is the interface language (by path), `<main lang>` the content language | `src/route-seo.ts` |
| Open Graph and X card | `og:title`/`og:description` equal to title and description, 1200x630 card per language with alt, `summary_large_image` | `socialTags`; cards from `scripts/og-images.mjs` |
| JSON-LD | `Organization` (logo PNG on the domain, `sameAs` GitHub), `WebSite`, `WebPage`, `BreadcrumbList` matching the visible trail, `SoftwareSourceCode` on component overviews; no rating, no FAQ that the page does not show | `jsonLdGraph` |
| hreflang | `/` and `/pt-br/`, `/accessibility/` and `/pt-br/acessibilidade/`, with `x-default` | `TRANSLATED_PAGES` |
| robots meta | `index, follow, max-image-preview:large, max-snippet:-1`; the 404 is `noindex` without canonical | `src/route-seo.ts` |
| Markdown | every generated page also exists as `index.html.md` (llmstxt.org convention), linked with `rel="alternate" type="text/markdown"` | `geo-integration.mjs` |

## Site files

- `llms.txt`: the brand, a summary of what KaririCode is, then each component, guide, decision record and specification as `- [H1](url): description`, read from the built pages (no drift). The Google search ignores this file; other agents may read it.
- `llms-full.txt`: every README, guide, decision record and specification as one Markdown file.
- `robots.txt`: search and answer crawlers named and allowed (Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Claude-User and others); training crawlers allowed too, by the owner's decision for open-source documentation; the sitemap.
- `sitemap-index.xml`: every indexable page, including the architecture explorer; no `lastmod`, because the knowledge bundles carry no source date and the portal never invents one.
- `.htaccess`: hash-based Content-Security-Policy (the same policy is also a `<meta>` in every page, so a local preview enforces it), HSTS, `X-Frame-Options`, `frame-ancestors`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP; one 301 hop from `www` and from HTTP to `https://kariricode.org`; cache tiers with `no-transform` on the share cards and icons, because the host CDN may re-encode images.
- `/<key>.txt`: the IndexNow key (public by protocol).

## Gates

| Command | What fails | Runs |
| --- | --- | --- |
| `npm run seo:gate` | title, description, H1, language, canonical, sitemap coverage, Open Graph and card image, JSON-LD, hreflang, lead (portal pages), forbidden claims, Markdown twins, `llms.txt`, robots | CI (fixture and real build) and before publishing |
| `npm run a11y:static` | WCAG 2.2 A/AA without a browser on every page: language, title, one H1 and heading order, alternatives, names, ids and ARIA references, main and skip link, tab order, label in name, consistent navigation and help | CI and before publishing |
| `npm run a11y:browser` | one page of each type (and each README) in Chromium under the site CSP: axe-core (WCAG 2.0/2.1/2.2 A/AA and the 2.5.3 rule) in dark, light and phone; keyboard pass (visible focus, not obscured, no trap, Shift+Tab); reflow at 320 px; reduced motion; forced colors; CSP violations and script errors; search from the keyboard | before publishing (about 7 minutes; kept out of CI to save Actions minutes) |

Text written upstream (READMEs, guides, decision records) only warns in the search
gate; the portal's own pages and every structural rule fail.

The same gates check `arfa.kariricode.org` when run with `KC_SITE=arfa` on `dist-arfa/` (see [ARFA specification site](ARFA-SITE.md)) and `spec.kariricode.org` with `KC_SITE=spec` on `dist-spec/` (see [KaririCode Specification site](SPEC-SITE.md)). The browser gate checks every page of a site that small. It rejects empty, duplicate or missing selected routes, requires HTTP 200 and exactly three axe runs per selected page, and checks the generated file inventory before and after the browser run. With `--report` it records the artifact digest, exact routes, browser version, measurements and violations. `--only` is diagnostic scope and cannot establish publication admission. The owner-reviewed route scope and independently verified publication evidence are still required by Specification §17.7 (E-097).

## Publication

1. `npm run components:prepare -- WORKSPACE` and `npm run build`.
2. `npm test`, `node scripts/check-real-build.mjs WORKSPACE`, `npm run site:audit -- dist REPORT`, `npm run seo:gate`, `npm run a11y:static`, `npm run a11y:browser`.
3. Write `dist/deploy-stamp.txt` with the repository, the commit and the UTC time, then deploy `dist` (it already contains `.htaccess`, `_astro/.htaccess`, `robots.txt`, `llms.txt` and the key file) with the operation `hosting_deploy` of the Hostinger MCP: `type` `static`, `path` the absolute path of `dist`. It replaces the whole site, and its answer lists any file it left out.
4. `node scripts/journal-live-smoke.mjs https://kariricode.org`.
5. `npm run indexnow:notify`: posts only the URLs whose search content changed since the last manifest (`.indexnow/`, outside git). The first run records and sends nothing.

When a remark plugin changes, clear Astro's content cache (`node_modules/.astro`) before building locally; CI always builds clean.

## Decisions

- **No invented dates.** The bundles have no commit date, so there is no `lastmod`, `datePublished` or `dateModified`; adding them waits for the DevKit to export the source date.
- **No `SearchAction`.** The search is a dialog without a URL endpoint; declaring one would describe a capability the site does not have.
- **Claims.** "Fully traceable" left the footer: every component currently declares zero traceability links. The portal copy never uses superlatives, absolute guarantees or hype (`FORBIDDEN_CLAIMS`).
- **Smartypants off.** It rewrote CLI flags in prose (`kcode init --config`) as em dashes.
- **Link rows.** A paragraph made only of links (README badge rows) gets 24 px targets with spacing (WCAG 2.5.8). Lighthouse found it on the live README; the browser gate now samples each component's README.
- **Search hint.** The "Ctrl K" hint in the search button is hidden from assistive technology; the shortcut is declared by `aria-keyshortcuts` and the visible label is the button's name (WCAG 2.5.3).

## What stays with people

No gate certifies real screen reader use (NVDA, VoiceOver, TalkBack), the meaning
of text alternatives, perceived reading order or judgement under zoom and high
contrast themes. The accessibility statement says "partially conforming" until that
evaluation happens with the people who use those technologies.

## Sources

- Google Search Central: [title links](https://developers.google.com/search/docs/appearance/title-link), [snippets](https://developers.google.com/search/docs/appearance/snippet), [structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [AI features and your website](https://developers.google.com/search/docs/appearance/ai-features).
- Aggarwal et al., [GEO: Generative Engine Optimization](https://arxiv.org/abs/2311.09735), KDD 2024.
- [llms.txt proposal](https://llmstxt.org/); [IndexNow documentation](https://www.indexnow.org/documentation).
- Crawlers: [OpenAI](https://developers.openai.com/api/docs/bots), [Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers), [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Google common crawlers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) (W3C Recommendation, 5 October 2023); ABNT NBR 17225:2025, first edition 11 March 2025, aligned with WCAG 2.2; Law 13,146/2015, article 63.
