# Engineering study catalog

This catalog tracks reproducible engineering studies, not product rankings. Each
study identifies the problem, the exact example revision, the checks, and what
the evidence does not support. Journal discovery is still driven by the existing
Examples catalog; this index does not add another publishing mechanism.

| Study | Business problem | Status |
| --- | --- | --- |
| [KC-EX-R03: checkout confirmation recovery](checkout-recovery.md) | Recover the receipt after the server commits but fails before responding | Integrated in Examples; Journal prepared for portal validation |
| [KC-EX-R08: resumable settlement reconciliation](settlement-reconciliation.md) | Resume a settlement import without double counting or hiding differences | Integrated in Examples; locally reproduced and checked in CI |

## Discovery rounds

- [KC-JRN-R01: source baseline and capability census](journal-capability-baseline-r01.md): immutable repository inventory and evidence crosswalk for checkout, stock and settlement. Discovery only; not a release approval.

## Triage decisions

- [KC-EX-TEL-01: telemetry gap replay (Português)](telemetry-triage.pt-BR.md):
  the current Field Guide already handles a late missing sequence after a fresh
  process opens the same database. Nine checked steps matched on Examples main
  and the Framework 6.1 migration candidate. Do not open a duplicate lab.
  Revisit only if a distinct event-time, permanently missing event or delivery
  requirement is documented.

Apply the [admission and release gate](contribution-gate.md) to each new study.
