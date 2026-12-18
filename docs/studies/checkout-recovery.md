# KC-EX-R03 · Checkout confirmation recovery

**Study:** 0.1.0 · **State:** integrated in Examples; Journal not yet published in production.
**Example revision:** `d31c447535000a177280984f9d299069a0656d8a` · **Contract:** `72ca9291e9a412367c33de4d624e7d3caede9fa7c6988abbb9f96f08ca5c7`.

**Integrated example:** [Examples #55](https://github.com/KaririCode-PHP/examples/pull/55), merge `18b7ede1e5930625df6a72ef491a1c1f9dac91c6`. The evidence links below deliberately keep the tested candidate revision.

**Journal source pin:** `65652f36ec621f7b3badbab320654a41bb6498fc`, the merged [Portuguese title fix](https://github.com/KaririCode-PHP/examples/pull/58). This pin does not publish the site.

## Business question

A merchant already has a payment confirmation. The application released the
order, but its HTTP acknowledgment was interrupted. If the same payment arrives
again, can the application return the same receipt without decrementing stock
or recording a second outbox event?

The test fixture is inspired by
[Shopify’s resilient payment APIs](https://shopify.engineering/building-resilient-graphql-apis-using-idempotency),
[Stripe’s duplicate events guidance](https://docs.stripe.com/webhooks#handle-duplicate-events),
and the [AWS Builders’ Library on idempotent retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
These sources motivate the scenario; this fixture does not implement their APIs.

## Evidence at one immutable revision

- [Executable PHP example and operator steps](https://github.com/KaririCode-PHP/examples/tree/d31c447535000a177280984f9d299069a0656d8a/field-guide/labs/checkout-recovery).
- [Contract and invariants](https://github.com/KaririCode-PHP/examples/blob/d31c447535000a177280984f9d299069a0656d8a/field-guide/labs/checkout-recovery/contract.json).
- [Measurement protocol](https://github.com/KaririCode-PHP/examples/blob/d31c447535000a177280984f9d299069a0656d8a/field-guide/labs/checkout-recovery/protocol.md)
  and [raw trials, test output and review](https://github.com/KaririCode-PHP/examples/tree/d31c447535000a177280984f9d299069a0656d8a/field-guide/labs/checkout-recovery/results).
- Journal sources: [English](https://github.com/KaririCode-PHP/examples/blob/d31c447535000a177280984f9d299069a0656d8a/journal/articles/en/checkout-recovery.md)
  and [Português (Brasil)](https://github.com/KaririCode-PHP/examples/blob/d31c447535000a177280984f9d299069a0656d8a/journal/articles/pt-br/checkout-recovery.md).

## What passed

The first valid request produces 201, one receipt, one outbox row and a stock
change from five to three. Replay produces 200 with the identical receipt and no
state change. A different delivery ID for the same payment replays; a different
value, currency, order or second payment for a paid order conflicts. Killing the
worker after commit yields zero HTTP bytes and a recoverable receipt. Killing it
before commit yields no committed side effects. A two-process barrier proves
overlap, and a separate lock-timeout test proves 503, then recovery. All three
adapters passed the same functional contract.

KaririCode 6.1.0 recorded the lowest median HTTP latency in this specific minimal,
sequential, loopback run, against Laravel 13.48.0 and Symfony 8.2.2. It measured
one CLI runtime with OPcache off and 24 counterbalanced blocks. This is **not
capacity or production evidence**. Recovery is implemented by the common
application service and SQLite transaction, not a framework-exclusive feature.

## Component decision

[KC-EX-R03-D01 (Português)](checkout-recovery-decision.pt-BR.md) keeps checkout recovery outside the core. A native PHP transport reproduced all six contract cases and the lock-timeout case without Composer. The diagnostic adapter, patch and raw logs are [archived with this study](evidence/checkout-recovery-r7/).

## Editorial and release gates

The Journal article starts with a business problem, follows with executable
commands, and links the code, contract and measured evidence. It does not load a
diagram runtime of its own. A link to the existing checkout animation helps
readers who want to see the concept before running the failure tests.

Pin only a merged Examples revision in `registry/journal.json`, including any
editorial fixes required by the portal gates. Keep the tested evidence SHA
separate from the publication pin, as described in the repository README. Verify both locale routes, their language
switch, stable source links and no-JavaScript reading. The portal preview is
not a Hostinger release; publication requires the separate deployment flow.
