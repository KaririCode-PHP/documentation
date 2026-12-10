# Stitch design system integration

Source: the Google Stitch project "KaririCode Framework Documentation Portal"
(project 14709309870255514117), exported by the owner on 2026-12-10 as
`stitch_kariricode_framework_documentation_portal*.zip`. The exports contain the
desktop and mobile home screens as HTML prototypes (`code.html`) and the five
illustrations. The prototypes load Tailwind and Google Fonts from CDNs and hold
sample package names, counts, versions, snippets, installation steps, tutorial
durations and release notes; none of those are imported.

## What is implemented

The home page reproduces the Stitch layout section by section, desktop and
mobile, in native Astro inside the Starlight shell:

| Stitch section | Portal implementation | Data source |
|---|---|---|
| Top bar (brand, menus, search, actions) | Starlight `Header` override (`PortalHeader.astro`) on every route | Official logo; admitted routes; Pagefind search stays Starlight's; a sun and moon switch sets Starlight's stored theme |
| Hero over the Brazilian panorama | Starlight `Hero` override (`PortalHero.astro`); the national flag precedes "Born in Brazil" | Panorama from `public/brand/`; flag from `public/flags/`; actions open the framework guide and architecture route |
| Four pillar cards | Cards with the pillar art as background | Engineering workspaces at `/centers/*` |
| Component Catalog with filters | First four cards under "All", every match under a category | Admitted components; descriptions and keywords summarized from each package's `composer.json` |
| Knowledge Pipeline | Three stages | Static description of the DevKit pipeline |
| API Reference & Code Examples | Declaration list and code viewer (example, signatures, source) | Admitted declarations and the `Example:` block of their own phpDoc |
| Getting Started & Installation | Three steps and a terminal (Composer, Docker, DevKit Phar) | Code blocks of the framework and DevKit READMEs, with the README sentences around them as comments |
| Tutorials & Step-by-Step Guides | "Guides & Handbooks": three guide cards | Admitted documents: title, first sentence, section headings, reading time |
| Release Notes & Changelog | "Decision Records": latest dated ADRs | ADR header (status, date, component version) and the first sentence of Context, Decision and Consequences |
| API Reference & Component Index | Filterable table (cards on mobile) | Namespace shared by each component's declarations, primary declaration, pinned revision |
| Footer | Brand line and the four values; "Built in Brazil" shows the national flag | Static, plus GitHub and language links |

`portal-highlights.mjs` projects the API, guide, decision and installation data
from the admitted knowledge pages at build time; a section with no data is not
rendered. Mock notifications, the profile button and the "new release" badge are
not implemented: the action buttons are help (framework guide), a light/dark switch
and the GitHub organization.

## Tokens

The exported Tailwind configuration is translated into CSS custom properties in
`src/styles/stitch.css`: the dark and light color roles, the type scale
(display 48/54, headline 22/28, title 18/24 and 16/22, body 16/24 to 12/18,
labels 14/20 to 11/14, mono 12/16), spacing (4, 8, 12, 16, 24, 32 px), radii
(6, 8, 12 px) and the 150 ms state transition. Two light-theme chip colors are
darker than the export (`on-secondary-container` #12533A, `tertiary-container`
#CEE5FF with #004975 text) so every text and chip pair meets 4.5:1; the dark
theme uses the exported values unchanged. `scripts/stitch-theme.test.mjs`
verifies the contrast of each pair in both themes.

| Role | Dark | Light |
|---|---|---|
| Canvas | #0C1515 | #F1FBFB |
| Lowest surface (header, hero, footer, code) | #071010 | #FFFFFF |
| Low surface (section panels) | #141D1D | #ECF6F5 |
| Card | #182121 | #E6F0EF |
| High surface (selected) | #232C2C | #E0EAE9 |
| Text | #DBE4E4 | #141D1D |
| Secondary text | #A3ADAD | #504537 |
| Outline (cards) | #293232 | #D4C4B1 |
| Primary | #FFC671 | #815600 |
| Gold accent and primary button | #E5A94C | #E5A94C |
| Primary button text | #442B00 | #442B00 |
| Emerald accent | #2C694E | #2C694E |
| Secondary | #95D4B3 | #2C694E |

## Fonts and icons

Mulish (display and headings), Instrument Sans (body and labels) and Spline Sans
Mono (code) are bundled from the Fontsource packages
`@fontsource-variable/mulish`, `@fontsource-variable/instrument-sans` and
`@fontsource-variable/spline-sans-mono` (SIL Open Font License 1.1) and served
from the portal's own origin. The icons are the Material Symbols Outlined paths
used by the design, copied into `src/components/StitchIcon.astro` from
`@material-symbols/svg-400` (Apache License 2.0); no icon font is loaded. No
Google Fonts, Tailwind CDN or remote image is requested at runtime.

## Artwork

The five illustrations (hero panorama, water lily, Brasília cathedral,
mandacaru and Cariri horizon) come from the project's Stitch export of
2026-12-10. The archive stores them as PNG files named `screen.jpeg`; the
water lily is pixel-identical to the image embedded in both HTML prototypes.

They are committed under `public/brand/` as AVIF (AV1 still image, 4:4:4
chroma) at the sizes the portal renders: 1200 × 670 for the hero and
640 × 478 for the pillar cards, at quality 60. The water lily fallback is
`public/brand/vitoria-regia-fallback.avif`, 1200 × 896 at quality 80.

All embedded metadata was removed during conversion: the C2PA Content
Credentials store, the XMP digital source type (`trainedAlgorithmicMedia`)
and the EXIF block. Each file holds a single `av01` image item. Source and
output SHA-256 values are recorded in `public/brand/manifest.json`; the
resolver in `brand-assets.mjs` verifies the five hero and card files before
using them, and the unit tests and `scripts/check-build.mjs` reject any brand
image that is not AVIF or that carries those metadata blocks. Google's SynthID
watermark is part of the pixels, not metadata, and is not affected. Keep the
panorama SVG and the other vectors for fallback.

As in the design, the panorama is the hero background and each pillar
illustration is its card background, always under a gradient that keeps the
copy legible; the images are decorative (empty alternative text). Workspace and
documentation pages carry no illustration.

## National flag

`public/flags/brazil.svg` is the Wikimedia Commons file "Flag of Brazil.svg"
(public domain), unchanged: 1000 × 700, the 20 by 14 module proportion of
Lei nº 5.700/1971 (art. 5º), with the 27 stars and the motto as drawn there.
Lei nº 5.700/1971, art. 31, II, forbids changing the flag's form, colors,
proportions or motto, so the portal only scales it: no recoloring, cropping,
rounded corners, opacity or overlay. It is decorative (empty alternative text)
next to the words "Born in Brazil" and "Built in Brazil".

## Functional constraints

One Astro/Starlight portal, one real component catalog, one native Pagefind
search, and real admitted routes. No mock notifications, fake release
announcements, profile controls or fabricated package inventory. Full build and
browser acceptance are required before merge.
