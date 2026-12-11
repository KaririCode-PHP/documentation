# Architecture and publication contracts

## Responsibilities

| Layer | Repository | Responsibility |
| --- | --- | --- |
| Canonical sources | Component repositories | README, specifications, ADRs, source and tests |
| Engineering knowledge | KaririCode-PHP/devkit | Inventory, extraction, quality checks, provenance, federation and page bundles |
| Presentation | KaririCode-PHP/documentation | Navigation, search, Markdown rendering, API reference, architecture visualization, localization and static site output |

The portal consumes schema 1.0 page bundles and optional federation schema 1.1 reports. It does not execute component code, derive new dependency claims or authenticate release publishers. Admission and matching source hashes are consistency checks; publishing requires independent trust and disclosure review.

## Content flow

1. Resolve an explicitly approved component repository and immutable release revision.
2. Run the compatible DevKit export and hydration commands.
3. Independently verify admitted exports.
4. Generate portal content with prepare.mjs. API pages come from `api-pages.mjs`, which reads each docblock through `docblock.mjs`: the description as Markdown, the paragraphs §17 of the specification asks for (preconditions, thread-safety, side effects, example, references) and the tags; code gets a language so it is highlighted, and references to classes, methods and decision records become links. Documents keep their text; their repository-relative links become links to the pages they resolve to, a source file's to the API page of its declaration, and the component home lists guides by kind (tutorials, how-to guides, explanations).
5. Validate the generated content, install locked presentation dependencies, test and build.
6. Publish only an approved, validated build.

The current application supports version-scoped navigation, API candidate and explicit API classification, engineering tables, interactive SVG declaration/namespace graphs, optional identity-matched federation, source-relative Markdown links and bounded raster assets. Locale variant links pair explicitly named English and Brazilian Portuguese documents; they are not machine translation.

## Registry and acquisition

The explicit registry pins Composer package identity, approved organization repository, exact commit and optional reviewed version tag. Preview is required for snapshots. Release acquisition verifies both the remote tag and fetched commit, checks that the tag is annotated and signed by a key in `registry/allowed_signers` (Specification §32.2), and checks the local Composer package name. Acquisition does not execute component code or automatically select a latest release. See [REGISTRY.md](REGISTRY.md).

## Knowledge generation

The pinned preview toolchain is isolated from component checkouts. A narrow PHP bridge invokes only documentation core classes, avoiding the generic CLI's executable project configuration. Cache reuse requires the exact source/toolchain/runtime/mode identity and digest; every hit is independently inspected and hydrated against current source. Federation and a completed output manifest bind the exported artifacts. See [KNOWLEDGE.md](KNOWLEDGE.md).

## Build integrity

A static output inventory binds every relative path, size and SHA-256. The preview gate repeats the build and rejects added, removed or changed output bytes. Build context records the portal revision, knowledge manifest and lockfile digests. Production reproducibility requires the reviewed committed lockfile and released toolchain. See [BUILD-INTEGRITY.md](BUILD-INTEGRITY.md).

## Experience acceptance

The static audit and sampled Chromium acceptance run after the repeatability check. They measure local link reachability, page interaction, responsive overflow, local navigation and automated accessibility findings. See [EXPERIENCE-QUALITY.md](EXPERIENCE-QUALITY.md).

## Publication policy

The preview readiness check binds the artifact inventory, dependency lock, knowledge manifest and static/browser evidence. Release admission is a distinct policy requiring a released toolchain, exact tags and independent approval; the current pipeline does not deploy. See [PUBLICATION.md](PUBLICATION.md).

## Security boundaries

- Accept trusted and disclosure-reviewed artifacts only.
- Recheck Markdown and asset SHA-256 digests; raster signature validation is not full decoding.
- Render raw HTML as text; omit remote images and SVG hydration.
- Reject unsafe generated paths, duplicate routes and unadmitted preview bundles in release builds.
- Do not publish raw evidence payloads or private source files.
- Graphs represent declared dependencies; traceability links and evidence hashes do not certify runtime correctness.
- Generated files must not be committed as canonical sources.

## Development and closure

The original DevKit reference application remains available as a migration baseline until this repository passes its own complete build. Subsequent presentation changes belong here, not in DevKit's PHP core. H.6 will add the explicit component registry, immutable acquisition, reproducible build lockfile, publication gates and deployment/rollback controls. Branding tokens remain provisional pending the official logo and design approval.
