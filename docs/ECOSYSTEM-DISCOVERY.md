# Public ecosystem discovery

## Purpose

Separate discovery from admission. The observed public inventory has 54 repositories, six admitted components (three of them by signed release tags), four reviewed Composer candidates, one legacy namespace requiring review, one archived repository, three non-component repositories and 39 repositories requiring source inspection. Repository visibility was taken from GitHub metadata; no non-public repository names are recorded in the inventory or the report. This is a point-in-time observation, not a claim that every public repository is a working PHP library.

## Workflow

```sh
npm run ecosystem:discover -- /tmp/ecosystem-inventory.json
npm run ecosystem:report -- /tmp/ecosystem-inventory.json registry/components.json registry/reviewed-candidates.json /tmp/ecosystem-report.json
```

The public API discovery is paginated, bounded and read-only; an optional GITHUB_TOKEN is used only for the fixed GitHub API endpoint. No code or package scripts are executed. HTTP failures and visibility inconsistencies fail closed. Output files must not already exist. Refreshes do not update the checked-in inventory, reviewed identities or active registry automatically.

The first review wave reads composer.json at exact source commits, and records the Git blob identity, declared package and PHP requirement. Container is actually kariricode/modular-container; autoload is kariri/autoload and remains excluded by the existing namespace policy. Candidate means metadata reviewed, not exported, admitted or released. An archive is never automatically admitted, and a package collision requires review.

Before adding a candidate, review its public source, verify the Composer identity at the immutable revision, perform the full acquisition, DevKit export and artifact acceptance in an isolated candidate registry, and verify federation, routes, links and browser evidence. Promote only an explicitly reviewed registry change; do not silently replace or add dependencies based on GitHub discovery. Release mode still requires exact approved tags and the approved released DevKit.

The initial snapshot and report are versioned separately from the active registry. The API refresh does not automatically inspect Composer manifests; that remains a separate controlled review step.

## DevKit release gate

DevKit PR #29 was merged and released: the toolchain lock now pins DevKit v1.6.0. Contract 2.12.3 and exception 2.0.5, the first components that conform to Specification 4.5.0, are pinned by their signed tags, and the DevKit component by v1.6.0, now signed too. Framework, parser and processor-pipeline stay pinned by revision until each has a signed release tag.
