# Publication readiness and deployment boundary

The existing verification job remains read-only. The publication readiness check binds the actual static output inventory, lockfile bytes, knowledge manifest, component admission, link audit and sampled browser acceptance to the same build. Preview acceptance requires all integrity, route, anchor, budget, runtime and interaction gates to pass. Static and browser evidence record the actual site digest. A readiness report is emitted into the existing evidence artifact.

~~~sh
npm run publication:check -- /tmp/accepted-components /tmp/build-evidence dist
~~~

The pure release policy additionally requires a committed clean lockfile, approved released DevKit, explicit release tags, no automated accessibility findings and an approval bound to exact portal revision, site digest and knowledge manifest digest. No preview can be promoted. The current CLI deliberately evaluates preview only; production acquisition and an independently authorized release approval mechanism are not implemented. A policy boolean or hash is not a signature or authorization.

Deployment target, credentials, environment approval, staged immutable release directories, atomic activation and rollback are separate infrastructure concerns. No provider is contacted and no site is deployed by this change. The official visual identity remains outstanding.

## Local POSIX preview adapter

The adapter initializes a dedicated preview-only directory with releases/<identity>/site and a relative current symlink. It accepts a trusted locked preview context, readiness report and full inventory, recomputes integrity before and after copying, and stages by content-and-context identity. Staging is idempotent; existing release directories are never overwritten by the adapter. Activation verifies both previous and candidate deployments and atomically renames a temporary symlink on the same filesystem. An in-process health failure restores the previous pointer (or removes the pointer on a failed first activation). Explicit rollback reactivates a chosen previously staged identity. A mkdir lock serializes operations; stale locks after abrupt termination require operator inspection. There is no automatic deletion, remote server, HTTP routing, crash-durable journal or production support. Storage must be exclusively controlled by the operator; files are immutable by adapter policy, not by OS enforcement. Local checks verify filesystem integrity and nonempty entry points, not external HTTP availability.

~~~sh
npm run deploy:preview -- init /tmp/portal-preview-store
npm run deploy:preview -- stage /tmp/portal-preview-store dist /tmp/build-evidence
npm run deploy:preview -- activate /tmp/portal-preview-store DEPLOYMENT_ID
npm run deploy:preview -- status /tmp/portal-preview-store
npm run deploy:preview -- rollback /tmp/portal-preview-store PREVIOUS_ID
~~~

The verification job exercises this adapter with the real accepted static output and a simulated second build identity. No deployment credentials or production endpoint are used. Evidence is trusted local CI output; the adapter does not authenticate signatures or independently re-run the entire publication policy. A server-specific adapter and independent approval are still required.
