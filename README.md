# KaririCode Engineering Portal

[Start here](https://github.com/KaririCode-PHP/examples/blob/main/adoption/README.md) to try a local app, standalone Sanitizer or isolated Devkit. All three paths use public resources. See the guide for the tested environment and upgrade steps.

[![CI](https://github.com/KaririCode-PHP/documentation/actions/workflows/portal.yml/badge.svg)](https://github.com/KaririCode-PHP/documentation/actions/workflows/portal.yml)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.12-339933)](package.json)
[![PHP](https://img.shields.io/badge/PHP-8.4-777BB4)](registry/toolchain.json)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Source-driven documentation, architecture exploration and engineering evidence for the KaririCode PHP ecosystem.

The Engineering Portal presents versioned knowledge extracted from canonical
component repositories by [KaririCode DevKit](https://github.com/KaririCode-PHP/devkit).
It combines an institutional Astro experience with Starlight documentation,
API references, architecture graphs and traceability. Component repositories
remain the source of truth; the portal does not execute their application code.

[Português](README.pt-br.md)

## Contents

- [Status](#status)
- [Overview](#overview)
- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Engineering Journal](#engineering-journal)
- [Usage](#usage)
- [Engineering workspaces](#engineering-workspaces)
- [Component registry](#component-registry)
- [Architecture](#architecture)
- [Ecosystem](#ecosystem)
- [Development](#development)
- [Documentation](#documentation)
- [Security](#security)
- [Contributing](#contributing)
- [License](#license)

## Status

The portal is in preview. The required documentation toolchain is pinned to the
KaririCode DevKit v1.6.0 release in [registry/toolchain.json](registry/toolchain.json).
The registry pins contract 2.12.3, exception 2.0.5 and DevKit 1.6.0 by their
signed release tags, and framework, parser and processor-pipeline by reviewed
source snapshots. Preview acceptance does not authorize production publication.

The dependency lockfile is committed. The verification workflow exercises the
real component build, repeatability, static links, browser acceptance and local
preview activation and rollback. The current workflow result is the source of
truth for the latest candidate; historical results are not a guarantee of the
current revision. The official KaririCode logo and favicon are applied. The
portal is published at https://kariricode.org from a static build uploaded
manually; complete interface localization, released toolchain integration and
automated remote deployment with rollback remain outside the accepted preview
scope.

## Overview

The portal separates knowledge extraction from its presentation. DevKit extracts
and verifies structured artifacts; the portal admits those artifacts and
renders a searchable, static, versioned knowledge base.

Each component retains its canonical source paths, revision and content
identities. Declared relationships and evidence identities are not a
certification of runtime behavior, test execution or contractual compliance.

## Features

- **Versioned documentation**: canonical Markdown, API declarations and
  component-specific language variants.
- **Architecture exploration**: declaration and namespace dependency graphs,
  cross-component federation, cycles and static metrics.
- **Engineering traceability**: explicitly declared relationships among
  specifications, implementations, tests and evidence sources.
- **Engineering workspaces**: a filterable component catalog, architecture
  center, engineering center and source-derived observatory.
- **Knowledge automation**: immutable Git acquisition, provenance checks,
  pinned PHP toolchain and independently admitted exports.
- **Verified builds**: locked npm installation, SHA-256 inventories,
  same-environment repeatability and static/browser acceptance.
- **Preview deployment**: local POSIX staging, atomic pointer activation,
  health-check failure restoration and explicit rollback.

## Requirements

- Node.js 22.12 or later and npm.
- Git and network access for initial dependency installation and source acquisition.
- PHP 8.4 for real knowledge generation through the pinned DevKit toolchain.
- Chromium, provisioned by Playwright, for browser acceptance and visual evidence.
- A POSIX filesystem supporting symbolic links for the local deployment adapter.

Docker and Kubernetes are not required.

## Installation

```bash
git clone https://github.com/KaririCode-PHP/documentation.git
cd documentation
npm run lock:verify
npm ci
```

The repository is a static-site project, not a Composer or published npm package.
The exact JavaScript dependency graph is in [package-lock.json](package-lock.json).

## Engineering Journal

The Journal ([English](https://kariricode.org/journal/), [Português do
Brasil](https://kariricode.org/pt-br/journal/)) teaches with the code of
[Examples](https://github.com/KaririCode-PHP/examples), read at one pinned commit:

- **Build.** The [tutorial](https://github.com/KaririCode-PHP/examples/tree/main/tutorials)
  is a page for the application and one for each chapter. The CI of Examples follows
  the text from an empty folder and compares every answer, and the home shows blocks
  of the same record. [tutorials.mjs](tutorials.mjs) admits it, and the build stops
  when a page asks for a block that is gone.
- **Run.** [runnable.json](docs/journal/runnable.json) lists the applications and labs
  to present. Each command must be a line of the README of its project.
- **Study.** The articles compare two ways of solving a production problem.
  [KC-JRN-SPEC-001](docs/journal/KC-JRN-SPEC-001.md) defines them, and the prebuild
  admits them only if [the checkout journey](docs/journal/checkout-journey.json) and
  [the other cases](docs/journal/field-guide-journeys.json) match their evidence:
  cited files, protocol SHA-256 and observed results. The
  [engineering study catalog](docs/studies/README.md) has the evidence behind some.

Edit the lessons, the demonstrations and the translations in Examples, never here.

After merging examples, review the change to its build script, lockfile, HTML and
browser assets before pinning the merge SHA in `registry/journal.json` by PR.
The prebuild and predev steps fetch that exact commit, run its generator using
locked dependencies and discard the checkout. The resulting static portal includes
the local diagrams, transcripts, fonts and licenses. Publish the verified portal
dist directory as a unit. Hosting needs no Node process or runtime GitHub access.

## Usage

Build and open the real component preview from a clean checkout:

```bash
workspace="$(mktemp -d)"
npm run components:accept -- "$workspace/acceptance"
npm run components:prepare -- "$workspace/acceptance"
npm run build
npm run preview
```

Open the local URL printed by Astro. The acceptance command acquires the
configured source revisions and pinned DevKit toolchain, checks the artifacts
and federates the admitted components. Preparation requires a fresh generated
content directory. Start a new clean checkout or remove only the documented
generated outputs before preparing another build.

For a dependency-independent knowledge fixture (not real documentation):

```bash
workspace="$(mktemp -d)"
node scripts/fixture.mjs "$workspace/fixture.json"
npm run prepare:docs -- --preview "$workspace/fixture.json"
npm run build
npm run preview
```

Do not combine the two preparation examples in the same generated workspace.

## Engineering workspaces

| Workspace | Purpose |
|---|---|
| Ecosystem Explorer | Discover component versions, guides and API surfaces |
| Architecture Center | Read the ARFA principles, layers and conformance levels, the level each component declares, and its declared dependencies, cycles and namespace metrics |
| Engineering Center | Navigate specifications, contracts, traceability and evidence |
| Engineering Observatory | Inspect observed knowledge inventory and its limitations |
| API reference | Read each declaration's docblock as its contract, example and references, with highlighted code, linked decision records and source lines |
| Guides | Find a component's tutorials, how-to guides and explanations under their own headings, with links to the API pages of the classes they name, in the page and in its Markdown twin |
| Knowledge search | Search generated documentation through Pagefind |

The English and Portuguese landing pages link to available language variants.
The full documentation shell and engineering centers are not yet fully localized.

## Component registry

[registry/components.json](registry/components.json) selects the components and
pins their exact Git revisions; a component with a release also names its signed
tag. An explicit preview flag is required for snapshots.

```bash
npm run registry:plan -- --preview registry/components.json
```

Acquisition checks repository, revision, tag (when supplied) and Composer identity;
a supplied tag must be annotated and signed by a key in `registry/allowed_signers`.
It never chooses the latest tag automatically. See [Registry](docs/REGISTRY.md)
and [Knowledge generation](docs/KNOWLEDGE.md) for the separate acquisition and
export commands.

## Architecture

```mermaid
flowchart LR
    R["Canonical repositories"] --> A["Pinned Git acquisition"]
    A --> K["DevKit knowledge export"]
    K --> V["Provenance and admission"]
    V --> F["Knowledge federation"]
    F --> P["Astro / Starlight"]
    P --> Q["Build and experience gates"]
    Q --> E["Verified preview artifact"]
    E --> D["Local atomic activation"]
```

The cache reuses exports only; artifact admission and source hydration are
repeated. Static output inventories bind relative paths, byte counts and SHA-256
digests. Preview readiness binds the site to the accepted knowledge manifest,
lockfile and quality evidence. Production remains a separate authorization
boundary.

## Ecosystem

| Repository | Responsibility |
|---|---|
| [Contract](https://github.com/KaririCode-PHP/contract) | Shared contracts |
| [DevKit](https://github.com/KaririCode-PHP/devkit) | Reusable extraction and verification mechanisms |
| [Framework](https://github.com/KaririCode-PHP/framework) | Application kernel |
| [Parser](https://github.com/KaririCode-PHP/parser) | PHP parsing and analysis infrastructure |
| [Processor Pipeline](https://github.com/KaririCode-PHP/processor-pipeline) | Composable processing pipelines |
| Documentation (this repository) | Knowledge presentation and publication infrastructure |

## Development

```bash
npm run lock:verify
npm ci
npm test
node scripts/check-knowledge.mjs
```

After preparing and building the real preview as shown in Usage, run:

```bash
node scripts/check-real-build.mjs "$workspace/acceptance"
npm run site:audit -- dist "$workspace/link-audit.json"
npx playwright install chromium
npm run site:browser -- "$workspace/acceptance" "$workspace/browser-report.json"
```

| Gate | Scope |
|---|---|
| Node tests | Model, registry, policy, integrity and deployment regressions |
| Knowledge integration | Pinned PHP bridge, provenance, fresh hydration and cache reuse |
| Static build | Synthetic and real component outputs, route existence and exact repeated build |
| Experience | Internal links, byte budgets, Chromium interactions, sampled accessibility |
| Publication | Evidence identity and preview readiness |
| Deployment | Local filesystem staging, activation and rollback |

The [Portal verification workflow](.github/workflows/portal.yml) is the complete
acceptance sequence and preserves build reports and screenshots. Same-run byte
repeatability is not a cross-machine reproducibility guarantee. Sampled Axe
results do not certify WCAG compliance. Performance measurements are local
laboratory observations, not real-user Core Web Vitals.

## Documentation

| Guide | Purpose |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Boundaries and lifecycle |
| [Registry](docs/REGISTRY.md) | Component selection and immutable acquisition |
| [Knowledge generation](docs/KNOWLEDGE.md) | Toolchain, exports, cache and real acceptance |
| [Build integrity](docs/BUILD-INTEGRITY.md) | Lockfile, inventories and repeatability |
| [Engineering experience](docs/ENGINEERING-EXPERIENCE.md) | Institutional interface and workspaces |
| [Experience quality](docs/EXPERIENCE-QUALITY.md) | Browser, links, accessibility and budgets |
| [Search, answer engines and accessibility](docs/SEARCH-AI-ACCESSIBILITY.md) | SEO, GEO, llms.txt, structured data, WCAG 2.2 gates, CSP and IndexNow |
| [ARFA specification site](docs/ARFA-SITE.md) | arfa.kariricode.org: the ARFA 1.3 page, its build, gates and publication |
| [KaririCode Specification site](docs/SPEC-SITE.md) | spec.kariricode.org: the Specification, rendered from a pinned, signed release of KaririCode-PHP/specification, its build, gates and publication |
| [Publication](docs/PUBLICATION.md) | Readiness policy and local deployment |
| [Migration](docs/MIGRATION.md) | Separation from DevKit |
| [README standard](https://github.com/KaririCode-PHP/devkit/blob/main/docs/README-STANDARD.md) | KaririCode editorial conventions |

## Security

Use trusted source and toolchain checkouts, isolated workspaces and trusted local
evidence. Component configuration and package scripts are not executed by the
knowledge bridge. The filesystem preview adapter is not a remote deployment
mechanism; hashes establish content identity, not publisher authenticity.

Report vulnerabilities privately through
[GitHub security advisories](https://github.com/KaririCode-PHP/documentation/security/advisories/new);
please do not open a public issue.

## Contributing

Questions and bug reports go to
[GitHub issues](https://github.com/KaririCode-PHP/documentation/issues).
Use English prose and Conventional Commits, follow the linked README standard,
and validate the exact candidate before submitting a pull request. Component
introductions should show the actual capabilities and representative use cases;
see [authoring component introductions](docs/KNOWLEDGE.md#authoring-component-introductions). Changes to
canonical component knowledge belong in the component repository; reusable
extraction mechanisms belong in DevKit. Pull requests must pass the applicable
verification gates.

## License

[MIT](https://github.com/KaririCode-PHP/devkit/blob/main/LICENSE) © Walmir Silva / KaririCode Framework
