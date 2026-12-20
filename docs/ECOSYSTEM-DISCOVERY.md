# Public ecosystem review · 2026-12-20

The [repository inventory](../registry/ecosystem-inventory.json) covers all 67 public repositories returned by GitHub for KaririCode-PHP. The [classification](../registry/ecosystem-report.json) separates six components with accepted API exports, 54 additional library candidates, one legacy vendor, one archive and five other repositories. The last five are the organization profile, documentation, examples, specification and the reserved validation repository. Use validator for validation rules.

The [62 individual reviews](../registry/library-guide.json) identify each task, representative declaration, direct KaririCode requirements, recipe targets and test locations. Join on the repository basename to the [Composer identities](../registry/reviewed-candidates.json) for the full revision and manifest blob. This snapshot includes the current source of the six admitted repositories. Their older reference revisions remain pinned independently in [components.json](../registry/components.json).

Each package has a guide in English and Brazilian Portuguese. The guides link to 189 selected method declarations and 180 test cases across the source snapshots. These are reading aids. Test links identify examples in the package suite, without asserting that each test covers the selected declaration. The archived query repository has no matching test file.

## Findings for adopters

- The runtime dependency graph contains 118 direct KaririCode requirements and no cycles. No other package in this snapshot requires the framework at runtime. This makes selective adoption possible. Check PHP, extensions and third-party dependencies in each manifest before choosing a version.
- The kernel requires contract and exception plus PSR interfaces for clock and HTTP. Application registers every provider before booting them. Flow prepares the input before constructing state. A preparation error skips the business stages. Adapters own decoding and encoding. Keep the flow returned in FlowResult within the request unless the application explicitly manages cross-request adaptation.
- The framework's optional console, GraphQL, gRPC, observability, queue and WebSocket adapters reference separate packages. They are development requirements with version conflicts outside the 6.x family. Installing the kernel alone does not install those transports. The CLI generator covers HTTP and console. Other integrations require application wiring.
- The starter uses dependency-injection. The repository called container declares kariricode/modular-container. Autoload declares kariri/autoload. Query is archived. Its presence in the catalog does not make it a recommended database layer.
- Only cache, i18n, openapi, orm, queue and rest-api declare recipes in the reviewed manifests. Check the recipe targets before changing existing configuration. CLI add and remove manage recipes. The application console owns four migration commands and openapi:export.
- CLI 5.3.1 creates static factories for the stock example. The development revision d4393ba also generates a provider and uses class registrations. Do not mix the instructions. The home walkthrough pins the released CLI.
- The CLI descriptions for check:arfa and check:ecosystem still reference Specification 4.3.3. The default ARFA engine is regex-based. Neither command establishes conformance with the portal's signed Specification 4.8.1. Preserve the [publication gates](PUBLICATION.md).
- The [command inventory](../registry/command-guide.json) covers 26 listed CLI commands including help, completion and list, five delegated commands, 56 registered DevKit commands and security:doctor intercepted before autoload. Help and version flags are options. DevKit migrate removes older development configuration. CLI migrate applies database changes.

## Evidence and limits

PHP 8.4.28 parsed all 4,483 files under src with PhpToken and TOKEN_PARSE. The review counted 2,184 files named *Test.php under tests. These counts describe the source tree. They do not measure coverage. The dependency graph uses the require section only. The review did not execute every library suite or each operational command.

The walkthrough was exercised with Composer, CLI 5.3.1 and Framework 6.3.1. The subscription command and endpoint returned the same email and name, an invalid address returned HTTP 422, and both stock adapters returned the same SKU and quantity after registration. The generated suite passed 10 tests with 22 assertions. The generated stock handler echoes input. For persistence, retries and recovery, consult the [engineering studies](studies/README.md) and their stated evidence boundaries.

## Refresh and acceptance

```sh
npm run ecosystem:discover -- /tmp/ecosystem-inventory.json
npm run ecosystem:report -- /tmp/ecosystem-inventory.json registry/components.json registry/reviewed-candidates.json /tmp/ecosystem-report.json
node --test directory.test.mjs scripts/ecosystem-discovery.test.mjs
```

Use new output paths. Public discovery never promotes a package. For each public checkout, verify the repository, HEAD, HEAD:composer.json, name, type and PHP constraint. Review src, tests, require and extra.kariricode.recipe.files. Verify every recipe source exists. Check kcli list and kcode --help --json against ProjectConsole, CliServiceProvider, bin/kcode and StartupTrust. Update the two language fields, source links and tests together.

For API admission, use an isolated candidate registry and run acquisition, DevKit export, acceptance, federation, route, link and browser checks. Release mode still requires approved tags and an approved DevKit. The public directory changes neither those pins nor the release decision.

## Navigation and command reference

- [Diátaxis: Reference](https://diataxis.fr/reference/): use a consistent structure. The catalog keeps command identity, prerequisites, the copyable invocation and expected effects distinct. An output tree is evidence about an example, not a default to show for read-only commands.
- [Command Line Interface Guidelines](https://clig.dev/): give examples that show what to run and how to discover options. Copy only the command, never its output or a shell prompt. Examples that require local inputs name the inputs instead of inventing a result or a digest.
- [W3C APG: Disclosure Navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/): use ordinary navigation links and indicate current context. The component sidebar shows the active documentation area, not all package and version combinations. The snapshot and version remain part of the page identity and source links.
- [Symfony component index](https://symfony.com/doc/current/components/index.html): browse by human-readable component name. Composer identifiers and namespace details belong in package guides and references, not in repeated navigation labels.
