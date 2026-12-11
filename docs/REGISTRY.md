# Component acquisition

The registry contains six explicitly selected components. Contract 2.12.3, exception 2.0.5 and DevKit 1.6.0 are pinned by their signed release tags; framework, parser and processor-pipeline are preview snapshots, pinned by the main commits whose Composer identities were checked against GitHub on 2026-12-07, until each has a signed release. The registry intentionally does not enumerate or publish every organization repository.

~~~sh
npm run registry:plan -- --preview registry/components.json
npm run registry:acquire -- --preview registry/components.json /tmp/new-component-checkouts
~~~

Release mode requires an exact version tag and pinned revision for every entry. For a reviewed release, update both fields. Acquisition uses HTTPS Git, checks the remote exact tag (including annotated tag peeling), fetches the pinned revision or tag into a fresh checkout, verifies HEAD and Composer identity, then writes acquisition.json only after all components succeed. An entry pinned by tag is a release, and a release is a signed tag (Specification §32.2): the tag must be annotated, sit on the pinned revision and carry an SSH signature that `git verify-tag` accepts against `registry/allowed_signers` (`scripts/signed-tag.mjs`, the same check the specification pin passes). A lightweight or unsigned tag is refused, even on the right commit; a revision pin without a tag is a preview snapshot. No package scripts or component code are executed. No submodule acquisition. No automatic latest-tag promotion. Run in an isolated workspace; discard partial output on failure.

This is the acquisition stage only. DevKit export, independent admission and page hydration will consume the verified checkouts in the next stage. The required DevKit commands are not released yet. Keep the approved DevKit toolchain separate from component source. A Git revision and hash identify bytes, not who published them. The signature of a tagged entry shows that a key in `registry/allowed_signers` released that revision; it does not show that the code was reviewed.

## Ecosystem discovery

See [Public ecosystem discovery](ECOSYSTEM-DISCOVERY.md) for the separate public inventory, reviewed Composer identities and candidate report. Discovery does not modify the active registry or approve a release.
