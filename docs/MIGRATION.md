# Migration record

Source: KaririCode-PHP/devkit, pull request #29, commit 69f53d52157c4463f3cec0a97a4551b273a2d286.

The Starlight reference application was copied from examples/engineering-portal/starlight into this repository root. The original PHP implementation and tests are not moved. The package name, README and architecture documentation have been adapted to this repository. The MIT license and copyright notice are preserved.

No generated content, credentials, production configuration or deployment assets were transferred. The DevKit branch remains unchanged. This migration is not a claim that the entire Astro build has passed.

## Acceptance checklist

- [x] Validate the copied JavaScript test suite in this repository.
- [x] Resolve package versions and produce package-lock.json.
- [x] Run a real Astro build with an admitted component bundle.
- [x] Validate rendered links, images, API references, search and explorer in a browser.
- [x] Apply the official logo and favicon (brand owner's Canva designs, 2026-12-10; see ENGINEERING-EXPERIENCE H.7.13).
- [x] Complete preview acquisition, local publication acceptance and rollback.
- [ ] Complete approved release publication and remote rollback.

Evidence: portal PR #4, workflow 48017967977 (33 tests, 554 HTML pages, 22,105 valid internal links, 54 browser samples, zero automated Axe findings). Preview only.
