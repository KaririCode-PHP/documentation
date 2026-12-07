# Publication readiness and deployment boundary

The existing verification job remains read-only. The publication readiness check binds the actual static output inventory, lockfile bytes, knowledge manifest, component admission, link audit and sampled browser acceptance to the same build. Preview acceptance requires all integrity, route, anchor, budget, runtime and interaction gates to pass. Static and browser evidence record the actual site digest. A readiness report is emitted into the existing evidence artifact.

~~~sh
npm run publication:check -- /tmp/accepted-components /tmp/build-evidence dist
~~~

The pure release policy additionally requires a committed clean lockfile, approved released DevKit, explicit release tags, no automated accessibility findings and an approval bound to exact portal revision, site digest and knowledge manifest digest. No preview can be promoted. The current CLI deliberately evaluates preview only; production acquisition and an independently authorized release approval mechanism are not implemented. A policy boolean or hash is not a signature or authorization.

Deployment target, credentials, environment approval, staged immutable release directories, atomic activation and rollback are separate infrastructure concerns. No provider is contacted and no site is deployed by this change. The official visual identity remains outstanding.
