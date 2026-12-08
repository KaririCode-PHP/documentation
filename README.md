# KaririCode Engineering Portal

**Trust, where skill meets purpose.**

Brazilian roots. Global engineering.

The dedicated documentation presentation and publication layer for the KaririCode PHP ecosystem. Component repositories remain the canonical sources; [KaririCode DevKit](https://github.com/KaririCode-PHP/devkit) performs extraction, verification, provenance and federation. This portal consumes admitted, disclosure-reviewed artifacts rather than reimplementing PHP analysis.

## Development

Node.js 22.12+ is required. Generate each component's page bundle using the DevKit documentation commands from its own checkout. Write artifacts outside the inventoried paths.

~~~sh
kcode docs:export --release=v1.2.3 > /tmp/knowledge.json
kcode docs:portal:content /tmp/knowledge.json > /tmp/pages.json
~~~

From this repository:

~~~sh
npm install
npm test
npm run prepare:docs -- /tmp/pages.json
npm run build
npm run preview
~~~

Preparation must run against a fresh generated-content directory. Unreleased bundles require the explicit preview option. Optional federation input must match the component artifact identities. See [architecture and publication contracts](docs/ARCHITECTURE.md).

## Independent build verification

The Portal verification workflow runs one job: dependency-free Node tests, npm installation, synthetic preview preparation, full Astro build and static output smoke checks. It has no deployment permissions. To reproduce the preview locally in a clean checkout:

~~~sh
node scripts/fixture.mjs /tmp/kariricode-fixture.json
npm run prepare:docs -- --preview /tmp/kariricode-fixture.json
npm run build
node scripts/check-build.mjs
~~~

The fixture is synthetic and must never be published as real documentation. The lockfile is still required for reproducible production builds.

## Component registry

See [registry and immutable acquisition](docs/REGISTRY.md). The initial registry is a preview-only pilot; no snapshot is automatically promoted to a release.

~~~sh
npm run registry:plan -- --preview registry/components.json
npm run registry:acquire -- --preview registry/components.json /tmp/new-component-checkouts
~~~

## Knowledge automation

See [automated knowledge generation](docs/KNOWLEDGE.md). The pinned DevKit toolchain is preview-only until a compatible release is approved. The generator verifies acquisition identity, scoped provenance, export admission, fresh page hydration and federation. A trusted local cache reuses exports without bypassing source checks.

## Real component preview

Run the real-component acceptance pipeline from a clean workspace with PHP 8.4, Git and Node. It attempts all five registry entries, reports failures without bypassing gates and builds only when the entire set is admitted.

~~~sh
npm run components:accept -- /tmp/new-acceptance-workspace
npm run components:prepare -- /tmp/new-acceptance-workspace
npm run build
node scripts/check-real-build.mjs /tmp/new-acceptance-workspace
~~~

## Build integrity

The real preview workflow records the complete static output inventory, build context and npm lockfile candidate, then rebuilds and compares every byte. See [build integrity](docs/BUILD-INTEGRITY.md). No release publication is authorized by preview success.

## Experience quality

Static link, budget and Chromium acceptance gates run against the admitted real preview. See [experience quality](docs/EXPERIENCE-QUALITY.md) for browser scope, provisional budgets and accessibility reporting limits.

## Publication readiness

The preview pipeline verifies the evidence against the exact static output and records release blockers. See [publication policy](docs/PUBLICATION.md). No deployment is enabled.

## Local preview deployment

A preview-only POSIX filesystem adapter supports staging, integrity verification, atomic symlink activation and explicit rollback. CI exercises the adapter against the accepted real site. See [publication and deployment](docs/PUBLICATION.md). This is not a remote hosting integration.

## Project status

Initial application migrated from DevKit PR #29, source commit [69f53d5](https://github.com/KaririCode-PHP/devkit/commit/69f53d52157c4463f3cec0a97a4551b273a2d286). The required DevKit documentation commands are still in that pull request; do not assume an existing released version contains them.

The preparation pipeline, data projections and isolated security checks have been tested in the original repository. Dependency installation, lockfile, full Astro build, browser acceptance, official visual identity and deployment remain outstanding. No production site is published.

## License

MIT. See [LICENSE](LICENSE).

## Engineering experience

The institutional Astro homepage and four engineering centers use a source-projected portal model, not synthetic quality metrics. The Starlight document layout, native search, pinned source routes and existing admission gates remain intact. A Portuguese landing page links to Portuguese component guides where available; the full interface and centers remain English. The geometric monogram and emerald/brass palette are provisional, pending approval of the official KaririCode identity. CI captures the actual new pages.
