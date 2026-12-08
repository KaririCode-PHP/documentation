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

The embedded water lily is identical in both HTML prototypes. Its original
PNG bytes are committed at public/brand/vitoria-regia-fallback.png
(SHA-256 8d32daf6c98402f3db77b16b71bc6fcc6d416f8cb96f21fd8e1189e69b00f3b9).
The other four images reference remote Google-hosted URLs unavailable in
the editing environment. Existing local vectors remain the fallback.
A standalone panorama can be derived from the screenshot by cropping
pixels (620, 122) to (1595, 366) from the exact 1600 × 900 reference,
without UI text or controls. Place the recovered 975 × 244 WebP at
`public/brand/` as a complete, hash-verified set of five original optimized WebP images (see H.7.10). The earlier recovered crop is superseded.
The crop is not the original remote hero source and is not yet committed.
Keep the existing panorama SVG and other vectors for provenance and fallback.

## Functional constraints

One Astro/Starlight portal, one real component catalog, one native Pagefind
search, and real admitted routes. No mock notifications, fake release
announcements, profile controls or fabricated package inventory. The design
system is an implementation target, not a claim of exact pixel parity.
Full build and browser acceptance are required before merge.
