# Coordinated security disclosure

This policy covers vulnerabilities in official KaririCode code, packages and
tutorials. It explains how to report a concern and what the maintainers can
coordinate. It is not a licence, a service-level agreement, or permission to
test any system.

## Report privately

Use the private channel listed in the affected repository's `SECURITY.md` or
GitHub Security tab. Use GitHub's **Report a vulnerability** when it is enabled.
If the repository has no private channel, ask for one without publishing
technical details. Ordinary questions and non-security bugs belong in the
project's usual support or issue channel.

Include the package, version or commit, affected feature or configuration,
observed impact, and the smallest reproducible description you can share
safely. Use synthetic data. Do not send credentials, customer data, production
database dumps, or raw production logs. Do not use this policy as authorization
to test KaririCode-hosted services or a third party's infrastructure.

## Scope and maintained versions

Each component's `SECURITY.md` identifies the release lines its maintainers
currently assess for security fixes; a downloadable tag alone is not a support
commitment. Reports about official examples or the generator are in scope
when they identify an unsafe default or a defect in published material.
Ordinary incident handling for downstream deployments, local forks and
third-party packages is outside the project's support scope. If such a report
also points to a defect in official KaririCode code, report that part to us
privately. This boundary is not a reason to discard a valid upstream report.

## Triage and disclosure

Maintainers assess reports according to impact, affected versions and the
available evidence. When an issue is confirmed, we aim to work with the
reporter on mitigation and a practical disclosure date, and to publish an
advisory with affected versions and upgrades or workarounds when appropriate.
Please allow time to coordinate before publishing sensitive details. This
policy sets no fixed acknowledgment or patch deadline, promises no backport
for retired versions, and does not establish a bug bounty.

## Licences, deployments and support

The licence that ships with each component governs its use and distribution.
Examples and scaffolds demonstrate specific designs; they are not an
assessment of the application or environment that adopts them. Application
developers and operators review integrations, deployment configuration, access
controls, updates and incident response for the systems they operate. A
KaririCode security check is not an attestation of a downstream deployment.
This policy does not change the applicable licence, any separate written
agreement, or any rights or obligations under applicable law.

## Maintainer checklist before announcing a shared inbox

1. Provision the dedicated inbox and limit access to people who handle reports.
2. Verify inbound mail and replies with a harmless test. Maintain a backup
   private route, and do not retire the current routes before the new one works.
3. Verify each component's maintained versions before updating its policy.
   Leave component-specific threat models and release security gates intact.
4. Update links together, keep general support separate, and avoid asking for
   unnecessary personal data. Specify handling and retention internally.
