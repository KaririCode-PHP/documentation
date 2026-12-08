# Build integrity and reproducibility

The real preview acceptance produces a complete static tree. The integrity command records each regular file's relative path, byte count and SHA-256, rejects symlinks and unexpected file types, and computes a combined digest. Keep the inventory outside the static site. Verification checks exact file membership and content, not just the presence of expected routes.

~~~sh
npm run site:integrity -- record dist /tmp/site-integrity.json
npm run site:integrity -- verify dist /tmp/site-integrity.json
~~~

CI records the accepted real preview's inventory and build context, removes only generated dist and .astro in its disposable checkout, rebuilds from the same prepared input and installed dependencies, and compares every output byte. A mismatch fails the gate; no timestamp or search index exceptions are silently applied. This is a same-run repeatability test, not yet cross-machine reproducibility.

The build evidence includes the effective npm lockfile candidate, its digest, the knowledge manifest digest and the portal revision. A tracked clean lockfile switches CI to npm ci. Until the candidate is reviewed and committed, installation remains unlocked and release mode is not approved. The release context validator requires an explicitly approved release, a released DevKit toolchain and a tracked lockfile; this structural policy is not authentication and is not yet connected to deployment. The evidence artifact contains no generated component content, only inventories and build metadata plus the lockfile candidate.

No publication workflow is enabled. Browser, accessibility, performance, cross-machine reproducibility and explicit release admission remain required before production.

## Lockfile closure

The lock policy checks lockfile v3, exact direct versions, official HTTPS npm registry URLs and strong integrity metadata for every installed dependency entry. A committed lockfile is validated before npm ci. For the temporary bootstrap without a committed lockfile, the validated candidate is preserved as build evidence and emitted in ordered base64 records with its byte length, SHA-256 and Git blob identity, allowing exact transfer to the repository without granting the CI write permissions. Remove the transfer branch once the lockfile is committed. The policy checks metadata, not vulnerability status or package publisher trust.

## Locked installation

The committed package-lock.json is the exact npm candidate recovered from the successful optimized preview run 47945801823. Its SHA-256 is 3c0107fd83381bacd4b91e2da9353ced5672c2791e0a0eb8eab4239de91df723; Git blob df876eef239edb3d532d03182c2da9e2330902e2. The workflow now requires the lockfile and uses npm ci exclusively. The bootstrap log transfer is removed. Dependency updates must change the reviewed manifest and lockfile together. The first locked full CI remains an acceptance gate.
