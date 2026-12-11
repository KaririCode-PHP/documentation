# ARFA specification site (arfa.kariricode.org)

The subdomain `arfa.kariricode.org` presents the ARFA (Adaptive Reactive Flow
Architecture) 1.3 specification on one page, in English (`/`) and Brazilian
Portuguese (`/pt-br/`). It is built from this repository, apart from the Astro
portal, and is checked by the same search and accessibility gates.

## Source

| File | Role |
|---|---|
| `arfa/content.en.mjs`, `arfa/content.pt-br.mjs` | The text of each page as blocks (paragraphs, lists, tables, code, principles, layers, questions); both languages keep the same blocks in the same order |
| `arfa/render.mjs` | Renders the blocks to HTML and to the Markdown twin (`index.html.md`), so the two cannot drift |
| `arfa/arfa.css` | The Stitch tokens of the portal; dark by default, light when the system asks for it |
| `arfa/build.mjs` | Writes `dist-arfa/`: pages, Markdown twins, 404, hashed assets, `robots.txt`, sitemap, `llms.txt`, `llms-full.txt`, `.htaccess` |
| `arfa/og-images.mjs` | Renders the share cards (1200x630 JPEG per language) into `arfa/public/og/` and `arfa/og-images.json` |
| `arfa/summary.mjs` | The principles, layers, levels and package table that the portal's Architecture Center shows, read from the content above with absolute links |
| `arfa/arfa.test.mjs` | Text limits, language parity, escaping, no script and no inline style, the `KC_SITE` profile, the anchors the summary links to |

The content reads the final ARFA 1.3 text (February 2026, with its two review
rounds applied). The package table of the section "ARFA in KaririCode" must agree
with the levels the packages declare in their admitted sources:
`scripts/check-real-build.mjs` fails the real build when it does not. Figures that the specification gives as estimates or design
targets are labelled as such; nothing on the page measures the KaririCode packages.

## Site profile

`site-identity.mjs` holds two profiles. The portal is the default; `KC_SITE=arfa`
switches the site URL, the share-card manifest, the `llms.txt` title and the help
links (the ARFA page links to the portal's accessibility statement, which covers
both sites). The organization keeps one identity on both sites
(`https://kariricode.org/#org`).

## Policy

The page runs no script, so its Content-Security-Policy is `default-src 'none'`
with only `style-src`, `img-src` and `font-src` from the site itself, plus
`frame-ancestors 'none'` in the header. The JSON-LD block is data, not script, and
the browser gate confirms no violation. Styles and fonts live under `/assets/` with
a content hash in the name and are cached for a year.

## Commands

```bash
npm run arfa:og          # share cards (only when the card text changes; needs Chromium)
npm run arfa:build       # dist-arfa/
npm run arfa:gate        # search gate and static accessibility gate (also in CI)
CHROME_PATH=/usr/bin/google-chrome npm run arfa:browser   # axe, keyboard, reflow, forced colors, CSP
npm run arfa:indexnow    # after publishing: notify IndexNow of changed pages
```

## Publishing

The subdomain is its own website on the Hostinger account, so a portal deploy
never touches it. Package `dist-arfa/` as a zip, upload it to the site's
`public_html`, verify the checksum and deploy the archive to `arfa.kariricode.org`,
as for the portal (see [Search, answer engines and accessibility](SEARCH-AI-ACCESSIBILITY.md)).
