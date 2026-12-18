# Engineering study catalog

This catalog tracks reproducible engineering studies, not product rankings. Each
study identifies the problem, the exact example revision, the checks, and what
the evidence does not support. Journal discovery is still driven by the existing
Examples catalog; this index does not add another publishing mechanism.

| Study | Business problem | Status |
| --- | --- | --- |
| [KC-EX-R03: checkout confirmation recovery](checkout-recovery.md) | Recover the receipt after the server commits but fails before responding | Verified in a local fixture; Journal awaiting review and pinning |
| [KC-EX-R08: resumable settlement reconciliation](settlement-reconciliation.md) | Resume a settlement import without double counting or hiding differences | Verified candidate; awaiting Examples integration |

## Next candidate, not an approved lab

Start from the **existing telemetry guide**. Ask what happens to a late or
out-of-order reading after restart. Review the existing implementation and a
primary source before proposing anything new. Do not add a lab if the guide
already proves the same invariant.

Apply the [admission and release gate](contribution-gate.md) to each new study.
