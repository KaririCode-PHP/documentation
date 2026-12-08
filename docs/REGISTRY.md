# Component acquisition

The initial registry contains five explicitly selected preview components, with Composer identities and main commit IDs checked against GitHub on 2026-12-07. These are snapshots, not approved releases. The registry intentionally does not enumerate or publish every organization repository.

~~~sh
npm run registry:plan -- --preview registry/components.json
npm run registry:acquire -- --preview registry/components.json /tmp/new-component-checkouts
~~~

Release mode requires an exact version tag and pinned revision for every entry. For a reviewed release, update both fields. Acquisition uses HTTPS Git, checks the remote exact tag (including annotated tag peeling), fetches the pinned revision or tag into a fresh checkout, verifies HEAD and Composer identity, then writes acquisition.json only after all components succeed. No package scripts or component code are executed. No submodule acquisition. No automatic latest-tag promotion. Run in an isolated workspace; discard partial output on failure.

This is the acquisition stage only. DevKit export, independent admission and page hydration will consume the verified checkouts in the next stage. The required DevKit commands are not released yet. Keep the approved DevKit toolchain separate from component source. A Git revision and hash identify bytes, not publisher authenticity or authorization.

## Ecosystem discovery

See [Public ecosystem discovery](ECOSYSTEM-DISCOVERY.md) for the separate public inventory, reviewed Composer identities and candidate report. Discovery does not modify the active registry or approve a release.
