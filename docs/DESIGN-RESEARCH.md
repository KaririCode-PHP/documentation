# Evidence-informed engineering experience

## Decision and scope

KaririCode Framework is the product; the Engineering Portal is its documentation and engineering knowledge surface. Brazilian and Northeastern identity differentiates the brand, while developer tasks determine information architecture. This is an evidence-informed design rationale, not a controlled study of KaririCode users. Existing artwork remains available in the repository; only a compact, desaturated, decorative panorama is used on the institutional landing pages. Technical pages and workspace cards use functional icons only.

## Literature and translation into requirements

| Source | Finding or method | Portal decision |
|---|---|---|
| Mayer (2014), Multimedia Learning, coherence and signaling principles | Reduce irrelevant material and cue essential relationships in instructional content. | No decorative illustration behind code, metrics, tables or technical cards. Reserve one visual accent for institutional pages. |
| Sundararajan & Adesope (2020), Educational Psychology Review 32, 707–734, doi:10.1007/s10648-020-09522-4 | Meta-analysis of seductive details; effects depend on the learning context. | Avoid recurring non-instructional artwork. Test comprehension and task completion before asserting an improvement. |
| Noetel et al. (2022), Review of Educational Research, doi:10.3102/00346543211052329 | Review of multimedia design reviews supports several cognitive-load reducing principles. | Use graphics for architecture when they convey relationships; distinguish them from brand ornament. |
| Nielsen Norman Group, Visual Hierarchy in UX and 10 Usability Heuristics Applied to Complex Applications | Hierarchy and minimalist design focus attention on the most important task. | One primary framework action, predictable link hierarchy, neutral cards and restrained accent. |
| Diátaxis | Distinguish tutorials, how-to guides, reference and explanation by user need. | Offer canonical guide, reference, architecture and traceability links using admitted routes. Do not claim a complete tutorial/how-to taxonomy before authoring and classifying the source documents. |
| WCAG 2.2, 1.4.3 and 1.4.11 | Minimum 4.5:1 normal text, 3:1 large text and relevant non-text boundaries. | Check palette pairs, native control focus, responsive geometry and sampled Axe rules. Automated checks do not establish full conformance. |

## Reference portals

Symfony organizes entry points by newcomer needs, architecture and everyday development. Laravel exposes installation, architecture concepts, version and search in a persistent documentation hierarchy. Spring provides topic-based reference navigation and direct paths to core technologies. Adopt their task-first organization, not their branding. KaririCode adds source provenance and federation as differentiators, not competing dashboard ornament.

## Design system

Dark mode: night slate (#111821) as base, raised slate (#19212a) for reading surfaces, sandstone (#f2e7d5) for primary text, solar gold (#e7b76f) for actionable accents, cactus green (#8eb99a) for status, restrained clay (#ba7858) as a decorative heritage tone. Keep light mode and semantic status distinctions. Avoid multi-colored section fills, glow, textures behind text, color-only meaning and repeated species illustrations. Existing fauna, flora, Christ the Redeemer and Brazilian architecture are retained in the panorama.

Order the landing page by task: framework introduction, task shortcuts, workspaces, canonical component catalog with knowledge pipeline, secondary knowledge inventory, footer. Metrics are measured source counts, not quality scores. Task links derive from the admitted framework projection; omit unavailable API shortcuts rather than invent URLs. Language fallback is explicit in implementation and does not assert full localization.

## Acceptance and future evaluation

The model tests cover canonical routes and translation fallback. Static smoke and Chromium verify task order, the exact framework primary action, available direct references, responsive non-overlap and search. Existing provenance, deterministic build and accessibility gates remain. Palette tests cover specific text and accent pairs; inspect actual browser states and all screenshots before approval.

A future moderated task study should compare the earlier layout and this version with representative PHP developers, including keyboard and mobile users. Proposed tasks: find framework setup guidance, locate an API declaration, inspect a dependency, trace evidence and identify the pinned version. Record completion, time, errors, perceived ease (SEQ), and preference; use the same source content, counterbalance task order and avoid interpreting subjective preference as engineering effectiveness. No usability results are claimed until participants are observed.

## References

- https://doi.org/10.1017/CBO9781139547369.015
- https://doi.org/10.1007/s10648-020-09522-4
- https://doi.org/10.3102/00346543211052329
- https://www.nngroup.com/articles/visual-hierarchy-ux-definition/
- https://www.nngroup.com/articles/usability-heuristics-complex-applications/
- https://www.nngroup.com/articles/characteristics-minimalism/
- https://diataxis.fr/
- https://www.w3.org/TR/WCAG22/
- https://symfony.com/doc/
- https://laravel.com/docs
- https://docs.spring.io/spring-framework/reference/index.html

## H.7.6 — User-directed correction to the visual policy

The preceding art-isolation decision is superseded on the institutional landing page. The user supplied an HTML design reference with a full Brazilian panorama and illustrated Ecosystem (vitória-régia), Architecture (Brasília cathedral), Engineering (mandacaru) and Observatory (Cariri ridges) cards. The intent is to retain richness, not remove visual identity. Reduce competing contrast, use neutral consistent surfaces, and keep decorative images in separate bounded slots alongside readable technical copy. The hero retains the Brazilian panorama with Christ, Sugarloaf, Copacabana and biomechanical fauna/flora, at a larger scale and moderate saturation; the footer retains small jaguar and macaw motifs. Existing local SVGs are reused, with two new original vectors for Brasília and Cariri. These are not the exact remote raster assets of the supplied HTML. The HTML uses four remotely hosted images and one embedded PNG; remote access was unavailable in the editing environment. No external runtime dependency, prototype placeholder packages/versions/commands, profile, notifications, or mock search is imported. Real routes and data, task-first links and native Pagefind remain canonical. Browser gates assert presence, loading, distinct art and non-overlap instead of prohibiting card imagery. No user-study findings are claimed.

## H.7.8 — Consolidated design reference

The supplied Stitch ZIP supersedes the earlier provisional palette with obsidian-teal, warm amber and botanical emerald, while retaining the heritage art and task-first functional routing. See STITCH-DESIGN-SYSTEM.md for the precise integration and limitations.
