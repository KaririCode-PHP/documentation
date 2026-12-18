# KC-EX-R08 · Resumable settlement reconciliation

**State:** integrated in [Examples #56](https://github.com/KaririCode-PHP/examples/pull/56), merge `133c12202f3a614427a826a0ef8b2796dcae49db`.
**Original evidence revision:** `71c07f957cf799767f97f3c97563679923b92a3f`.

## Business question

Can a finance operator restart a failed settlement import without counting a
credit twice or turning a discrepancy into a match? This fixture covers one
synthetic report account in BRL. It neither checks a bank statement nor posts to
an accounting ledger.

The scenario draws on [Adyen’s transaction-level reconciliation guide](https://docs.adyen.com/reporting/settlement-reconciliation/transaction-level/)
and [Stripe’s itemized payout guidance](https://support.stripe.com/questions/find-what-transactions-were-included-in-or-impacted-a-payout-amount).
[Spring Batch’s ItemStream](https://docs.spring.io/spring-batch/reference/readers-and-writers/item-stream.html)
is a design reference for durable progress, not a measured competitor.

## What passed

Six records produced five unique entries, one duplicate excluded from totals,
two matches and three items for manual review: BRL 146.00 matched and BRL 330.50
for review in net amounts. Eight scenarios cover restart before/after commit,
immutable report identity, overlaps, invalid input and rollback of a conflicting
chunk. KaririCode DataFlow 8.1.0 reads the CSV. SQLite commits the cursor and
decisions together. Moving the cursor update outside the transaction made the
negative control fail. That establishes an application transaction boundary,
not a defect or an API requirement in DataFlow.

- [Runnable commands and read-only operator view](https://github.com/KaririCode-PHP/examples/blob/71c07f957cf799767f97f3c97563679923b92a3f/field-guide/labs/settlement-reconciliation/README.md).
- [Frozen contract](https://github.com/KaririCode-PHP/examples/blob/71c07f957cf799767f97f3c97563679923b92a3f/field-guide/labs/settlement-reconciliation/contract.json),
  SHA-256 `06a633a0ee036e0833ceb23ec411a1eec1e2ef377ac888bda38461934d6cb935`.
- [Raw results, lock audit and DevKit evidence](https://github.com/KaririCode-PHP/examples/tree/71c07f957cf799767f97f3c97563679923b92a3f/field-guide/labs/settlement-reconciliation/evidence).
- [Field Guide CI](https://github.com/KaririCode-PHP/examples/actions/runs/50281996646) passed on PHP 8.4 and 8.5 at this candidate revision.

A clean installation reproduced all eight results locally. The pilot does not
cover multicurrency, reissued provider reports, refunds, chargebacks, live
posting, bank statements or production load.
