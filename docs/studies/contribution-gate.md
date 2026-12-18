# Admit an example when it adds evidence

The Field Guide owns runnable business examples. Examples owns fixtures and
comparisons. Documentation owns the study index. The Journal continues to use
the existing Examples catalog; no new generator, command suite or runtime is needed.

## From candidate to publication

1. **Candidate:** name the operator, real business work, cost of failure, and a
   primary source. For a complaint, record the affected version and resolution.
   Define which library owns the concern and name a reviewer before promotion.
2. **Runnable:** freeze the contract. Include the ordinary path, one meaningful
   failure, an observable outcome, disposable data and a reproducible entry
   command. Add a negative control when appropriate. Use PHP and checked-in
   locks for PHP-facing examples.
3. **Verified:** record SHA, commands, environment, checks and limits. Reproduce
   from a clean install and run the appropriate DevKit/CI profile. Compare
   equivalent work, not lines of code; distinguish correctness, ergonomics and
   speed. Mark missing evidence as not evaluated. Comparative product claims
   need a separate review or independently reproduced measurement.
4. **Integrated:** review and merge the example, verify the affected checks on
   the integrated revision, then update the catalog. Green checks on a draft
   do not constitute publication approval.
5. **Journal-ready:** use the same executable revision in PT-BR and EN; check
   links, mobile/desktop, the path to running the example and no-JavaScript
   reading. Animate only when it clarifies a transition or sequence. Pin the
   actual merged revision before following the separate publication flow.

Required record: ID, maintainer/reviewer, business source, happy path, failure
and invariant, entry command, revision, evidence, limits and decision.

## When to move files or extract a component

- Make the examples discoverable first: start, business, libraries and evidence.
  Keep paths stable while PRs and published links still depend on them.
- Before moving one folder, list its CI, Composer, links and consumers; validate
  the remapping on a clean build and include a rollback plan.
- Do not extract a generic component from a single success. Wait for two real
  consumers with the same technical constraint, a reproducible gap in the
  simpler solution, and a small compatible fix. If the rule belongs to the
  domain or persistence boundary, keep it there.
- Do not grow the catalog with duplicate problems, obsolete unsupported reports,
  or scenario claims without an observable failure. Put them in triage instead.
