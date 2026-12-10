# Stitch design system integration

Source: user-supplied `stitch_kariricode_framework_documentation_portal.zip`.
The package contains one 1600 × 900 design reference, two HTML prototypes and
`kariricode_portal_design_system.md`. It does not contain the referenced
components/ sticker sheet directory, font binaries, or four remote image
binaries. Treat prototype package names, counts, versions, snippets,
installation steps, tutorial durations and release notes as illustrative.

## Implemented palette

| Role | Dark | Light |
|---|---|---|
| Canvas | #0C1515 | #F1FBFB |
| Low surface | #141D1D | #ECF6F5 |
| Card | #182121 | #E6F0EF |
| Hover | #232C2C | #E0EAE9 |
| Text | #DBE4E4 | #141D1D |
| Secondary text | #A3ADAD | #504537 |
| Primary | #FFC671 | #815600 |
| Primary button | #E5A94C | #E5A94C |
| Primary button text | #442B00 | #442B00 |
| Ecosystem accent | #95D4B3 | #2C694E |
| Architecture metadata | #AAD3FF | #186297 |

Maintain the Sertão heritage accents and illustration richness. Low-contrast
tonal outlines are decorative; actionable links and focus retain distinct
high-contrast treatment. Apply 12px cards, 8px buttons, 4/8px-based spacing,
150ms state changes and reduced motion. Desktop permits a wider institutional
canvas with horizontal pipeline stages when sufficient width exists; mobile
retains single-column cards, full-width CTAs and native navigation. The
specified Mulish, Instrument Sans and Spline Sans Mono are not bundled in the
ZIP, so existing local/system font stacks remain until reviewed font assets
are available. No Google Fonts or Tailwind CDN is introduced.

## Artwork

The five illustrations (hero panorama, water lily, Brasília cathedral,
mandacaru and Cariri horizon) come from the project's Stitch export of
2026-12-10. The archive stores them as PNG files named `screen.jpeg`; the
water lily is pixel-identical to the image embedded in both HTML prototypes.

They are committed under `public/brand/` as AVIF (AV1 still image, 4:4:4
chroma) at the sizes the portal renders: 1200 × 670 for the hero and
640 × 478 for the workspace cards, at quality 60. The water lily fallback is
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

## Functional constraints

One Astro/Starlight portal, one real component catalog, one native Pagefind
search, and real admitted routes. No mock notifications, fake release
announcements, profile controls or fabricated package inventory. The design
system is an implementation target, not a claim of exact pixel parity.
Full build and browser acceptance are required before merge.
