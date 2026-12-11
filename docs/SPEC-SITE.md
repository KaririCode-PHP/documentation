# KaririCode Specification site (spec.kariricode.org)

The subdomain `spec.kariricode.org` publishes the KaririCode Specification 4.3.3,
the code-quality standard of the framework, as a site of its own: an overview
around the master index (`/`), one page per module, a Portuguese landing page
(`/pt-br/`) and a 404. It is built from this repository, apart from the Astro
portal, and is checked by the same search and accessibility gates as the portal
and `arfa.kariricode.org`.

## Source

| File | Role |
|---|---|
| `spec/source/*.md` | The nine modules under `spec/` of the specification repository at commit `3533941` (tag pending, see the proof checklist, item F2), byte for byte |
| `spec/source/SOURCE.json` | Version, commit, archive and the SHA-256 of each module; the build stops if a file differs |
| `spec/content.mjs` | What the site says on its own: title, description, lead and facts of each page, the Portuguese landing page, interface words |
| `spec/markdown.mjs` | Parses the modules (CommonMark with GFM tables, `mdast-util-from-markdown`) and renders them with the site's rules |
| `spec/refs.mjs` | Where §N, §N.M, E-NNN and module file names land |
| `spec/render.mjs` | Page templates and the Markdown twin of each page |
| `spec/spec.css` | What the specification pages add to `arfa/arfa.css` (loaded first, same Stitch tokens) |
| `spec/build.mjs` | Writes `dist-spec/`: pages, Markdown twins, 404, hashed assets, `robots.txt`, sitemap, `llms.txt`, `llms-full.txt`, `.htaccess` |
| `spec/og-images.mjs` | Renders the share cards (1200x630 JPEG per language) into `spec/public/og/` and `spec/og-images.json` |
| `spec/spec.test.mjs` | Source integrity, text limits, no script and no inline style, every internal link and anchor, the twins, the `KC_SITE` profile |

## What the renderer does with the text

The specification is never edited. The site renders it with these rules:

- Every character is escaped. Raw HTML in the source is shown as text: the
  specification writes generic types such as `Result<T, E>`.
- Headings get stable ids: `1. Philosophy` is `#s1`, `8.2 ...` is `#s8-2`,
  `E-040 ...` is `#e-040`; other headings get a slug of their text.
- Outside headings and code, `§N` and `§N.M` link to the heading that defines the
  section (or to `§N` when the subsection has no heading of its own), `E-023` to
  `E-047` to their erratum, `E-001` to `E-022` to the carried-forward summary that
  defines them, and a code span naming a module file to that module's page.
- Tables are named regions that scroll on their own; on phones each row becomes a
  card, with the column name before each value. The caption, named after the
  heading above the table, is read by assistive technology and not shown.
- The verdict symbols of the proof checklist are named for assistive technology.
- The text after a module's last thematic break (its version and license line) is
  kept as the module's colophon.

Only the lead at the top of each page, the facts beside it and the Portuguese
landing page are written for the site. The Markdown twin of a module page holds
the module file verbatim (without its first heading), and `llms-full.txt` holds
all of them.

## Site profile

`site-identity.mjs` holds three profiles. `KC_SITE=spec` switches the site URL,
the share-card manifest, the `llms.txt` title (`KaririCode Specification`) and
the help links (the spec site links to the portal's accessibility statement, which
covers it). The organization keeps one identity on every site
(`https://kariricode.org/#org`).

## Policy

The site runs no script: its Content-Security-Policy is `default-src 'none'` with
only `style-src`, `img-src` and `font-src` from the site itself, plus
`frame-ancestors 'none'` in the header. The JSON-LD block is data, not script.
Styles and fonts live under `/assets/` with a content hash in the name and are
cached for a year.

## Commands

```bash
npm run spec:og          # share cards (only when the card text changes; needs Chromium)
npm run spec:build       # dist-spec/
npm run spec:gate        # search gate and static accessibility gate (also in CI)
CHROME_PATH=/usr/bin/google-chrome npm run spec:browser   # every page: axe, keyboard, reflow, forced colors, CSP
npm run spec:indexnow    # after publishing: notify IndexNow of changed pages
```

## A new version of the specification

1. Replace the files in `spec/source/` with the new modules and update
   `spec/source/SOURCE.json` (version, commit, archive, hashes).
2. Update the facts and leads in `spec/content.mjs` that name the version or
   describe a module, and the card text in `spec/og-images.mjs` (then `npm run spec:og`).
3. `npm test`, `npm run spec:build`, `npm run spec:gate` and the browser gate.

## Publishing

The subdomain is its own website on the Hostinger account, so a portal deploy
never touches it. Package `dist-spec/` as a zip, upload it to the site's
`public_html`, verify the checksum and deploy the archive to
`spec.kariricode.org`, as for the portal and the ARFA site (see
[Search, answer engines and accessibility](SEARCH-AI-ACCESSIBILITY.md)).
