# Automated knowledge generation

The toolchain lock pins the DevKit documentation implementation at the v1.6.0 release (`b099418`), 47 commits after the preview revision `69f53d5` it replaces, and marks it `release`. Release generation still needs release tags for every component and an explicit release approval. PHP 8.4 is required. No Composer install or project configuration is executed by the bridge.

Use isolated fresh checkouts and an explicitly trusted local cache. First run the acquisition command in preview mode, then independently obtain the exact locked DevKit commit from its official HTTPS repository into a clean checkout with origin set to https://github.com/KaririCode-PHP/devkit.git.

~~~sh
npm run knowledge:generate -- --preview /tmp/components /tmp/trusted-devkit /tmp/new-knowledge /tmp/trusted-knowledge-cache
~~~

The bridge directly invokes documentation core classes from the pinned DevKit source. It does not invoke the generic CLI, load component devkit.php, install component dependencies or execute examples/tests. The host, PHP runtime and toolchain must be trusted; use an isolated account without secrets and immutable checkouts. Git checkout itself is not a sandbox.

Every component is checked for exact revision, origin, clean status and scoped provenance before extraction. Cache keys include package, repository, revision, tag, toolchain revision, PHP version, bridge digest and mode. Only knowledge exports are cached; independent inspection and fresh source hydration run for every cache hit. Cache digest mismatches fail closed. The cache is trusted local storage, not a signature or secure shared cache. A new output directory is required; discard partial outputs on error.

After all components pass, federation binds exact export digests and the output manifest records source revisions, artifact hashes and cache hits. Use only the completed manifest. No automatic deployment. The pinned registry is a pilot; actual component gate failures must be corrected in their canonical repositories, never suppressed.

## Authoring component introductions

The source of a library's README is its own repository. Use the
[DevKit README standard](https://github.com/KaririCode-PHP/devkit/blob/main/docs/README-STANDARD.md)
and KaririCode Specification §17, not a second portal-only template.
Present the problem, capabilities, supported integrations and representative
application scenarios in the source; preserve runnable Usage, explicit
limits, maturity and links to the detailed guides. The portal renders this
material from the pinned source, not from a conjecture based on package
names or descriptions. Keep English and any Portuguese translation aligned
with the same source revision.

The proposed [E-101](https://github.com/KaririCode-PHP/specification/issues/55)
formalizes capability-first introductions for implemented libraries.
Until the revised specification is released, it is a proposed requirement.
Manual G2 review determines semantic coverage and accuracy; a generated
page or a successful extraction is not proof of capability, example
execution or admission. Do not compensate for a weak component README
by inventing portal copy or changing admission criteria.

## Validation

The automated generator requires real acquired components and the pinned toolchain. The synthetic build workflow remains independent. Unit tests cover identity and cache policy. The portal verification workflow also fetches the pinned DevKit into a separate checkout and runs check-knowledge.mjs with a synthetic Git component, checking that executable project configuration is not loaded and a second generation reuses identical export bytes while rehydrating pages. Real component acquisition and admission remain separate acceptance gates.

## Real component acceptance

~~~sh
npm run components:accept -- /tmp/new-acceptance-workspace
npm run components:prepare -- /tmp/new-acceptance-workspace
npm run build
node scripts/check-real-build.mjs /tmp/new-acceptance-workspace
~~~

The acceptance runner checks each registry entry independently in a fresh Git checkout, retaining a bounded diagnostic on failure. Only if all components pass does it replay generation through the shared cache and require matching knowledge/page digests, then produce the aggregate federation. The final acceptance manifest is required before preparing the real preview; no partial catalog is silently published. Preparation verifies the manifest and file digests again. The CI uses the same single job after the synthetic regression and clears only the known generated directories in its disposable checkout. Real output is a preview, not an approved release or deployment. Failed canonical documentation gates must be corrected in the source component or in the DevKit if the gate itself is defective.
