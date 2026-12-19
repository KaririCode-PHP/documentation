# KC-JRN-R01: source baseline and capability census

**Status:** engineering discovery, not a release gate or benchmark. **Observed:** 2026-12-19.

## Frozen inputs

The [public repository baseline](evidence/journal-r01/repository-baseline.csv) records the 67 public default-branch commits and trees observed on GitHub, including one archived repository. The 61 active Composer libraries in the discovery set were checked out at their exact SHAs. The published versions of focal dependencies are kept separate from their default branches.

| Boundary | Revision or release |
| --- | --- |
| CLI latest published version used as control | [v5.3.1](https://github.com/KaririCode-PHP/cli/releases/tag/v5.3.1), `45b55e1` |
| CLI candidate, held | [`59c2a0da134d373a1942477e8b7331bec48bdbf6`](https://github.com/KaririCode-PHP/cli/commit/59c2a0da134d373a1942477e8b7331bec48bdbf6) |
| Current Example labs | [`e4376546a7af4b9f7edd2152283f5bdd49948391`](https://github.com/KaririCode-PHP/examples/tree/e4376546a7af4b9f7edd2152283f5bdd49948391) |
| Published Journal source; checkout experiment | [`6f16e0e7ba3b87fc09767a0450154bf1755b0caa`](https://github.com/KaririCode-PHP/examples/tree/6f16e0e7ba3b87fc09767a0450154bf1755b0caa) |
| Documentation / Journal contract | [KC-JRN-SPEC-001 v0.3.0](https://github.com/KaririCode-PHP/documentation/blob/7b7d33fe2990040adb869f6cd2aa5be535913735/docs/journal/KC-JRN-SPEC-001.md) and [registry](https://github.com/KaririCode-PHP/documentation/blob/7b7d33fe2990040adb869f6cd2aa5be535913735/registry/journal.json) |
| Specification | [v4.8.1](https://github.com/KaririCode-PHP/specification/releases/tag/v4.8.1), portal commit `9bc7283` |
| ORM used by stock lab | [v8.1.2](https://github.com/KaririCode-PHP/examples/blob/e4376546a7af4b9f7edd2152283f5bdd49948391/labs/orm-stock-reservation/composer.lock), `53b4b06`, distinct from ORM main `f16740b` |
| Framework used by the historical checkout experiment | [lock](https://github.com/KaririCode-PHP/examples/blob/6f16e0e7ba3b87fc09767a0450154bf1755b0caa/field-guide/labs/checkout-recovery/composer.lock), v6.1.0 `87c347f` |
| DataFlow used by reconciliation | [lock](https://github.com/KaririCode-PHP/examples/blob/e4376546a7af4b9f7edd2152283f5bdd49948391/field-guide/labs/settlement-reconciliation/composer.lock), v8.1.0 `b34bd5c` |

## Discovery counts

PHP 8.4.29, using `PhpToken::tokenize(..., TOKEN_PARSE)` on source data rather than loading package code, parsed **4,340 PHP files** in `src/` from the 61 checkouts. GitHub tree counts matched all checkouts. The census produced **18,211 candidate declarations**: 12,396 public/implicit methods, 1,475 interface methods, 3,512 classes, 557 interfaces, 254 enums, 16 traits and 1 namespace function. There were zero parse errors and zero duplicate rows for the composite key repository/revision/file/symbol/line. The scanner's five synthetic controls passed. The per-component [scan summary](evidence/journal-r01/scan-summary.csv) is versioned here.

These are **not** 18,211 stable APIs or coverage claims. The lexical pass does not infer API support, trait adaptation, inheritance/overrides, attribute contracts, visibility of PHP 8.4 property hooks, Composer recipes, command behavior, implementation guarantees or declarations outside `src/`. Annotation detection is best effort. The semantic pass admits contracts using declared APIs, docs, callers and tests, and links covered behavior to individual evidence. It begins with the [pilot crosswalk](evidence/journal-r01/pilot-crosswalk.csv). No component admission or publish registry changed.

## Verified boundaries of existing evidence

| Journey | What we could verify at the pinned revision | What is still unproved |
| --- | --- | --- |
| Checkout | The two published JSONL collections are byte-identical; 15 observed-as-expected cases across 3 policies. The HTTP lab exercises Framework Application, Router, HttpKernel, DI, and a local PDO transaction. Only the policy returning the same receipt through the POST does so without a separate operator path. | It does not exercise Framework Flow/Preparation, ORM or Queue. A durable outbox row is not broker delivery. No benchmark or external provider claim. |
| Stock | The PostgreSQL lab uses one ORM transaction and a row lock, with an independent observer of durable state. Existing verification covers reservation, replay, changed intent, invalid input, rollback after flush and retry. Sequential process runs are not concurrent runs. | The verifier does not exercise `out_of_stock` or two simultaneous reservations. No optimistic-lock result, multibank equivalence, relay, or performance claim. |
| Settlement | SHA-256 of the recorded contract and both fixtures rechecked; B01–B08 report pass and the recorded amounts reconcile: 47,650 = 14,600 matched + 33,050 to review (minor units). The run covers a cursor before/after commit, restart, duplicates and boundary failures. | It exercises DataFlow's CSV source, not the complete pipeline or its checkpoint class. The application owns the transaction and cursor. Not proof of constant memory, additional engines or workload capacity. |

This round rechecked stored evidence and its source; it did **not** rerun those three application scenarios or execute fresh load tests. The scope is evidence identity and source coverage, not functional re-certification.

## Next round: two narrow experiments

1. **Stock:** add a valid request for two units with only one remaining, assert `out_of_stock` and no change in stock/reservations/outbox. Then race two independent connections with distinct intents for one remaining unit, verify overlap and enforce exactly one reservation, one refusal and one durable outbox row. Give each attempt and the harness bounded time. Separate duplicate-intent concurrency. Only compare the ORM lock against a Database control after the same contract and effects pass. Reuse existing kcli migration delegation when building the teaching path; no new CLI command justified.
2. **Settlement Journal:** reproduce B01–B08 from the lock and preregister the episode experiment. Admit a second manifesto or the smallest deterministic admission adapter allowed by KC-JRN-SPEC-001, with a mapping from the original protocol/JSONL to the new episode-format evidence. Do not recast old evidence by hand. Verify failure controls (wrong digest, absent case, missing language). Visualize cursor position, durable rows and restart boundaries. Defer competing persistence or streaming claims until equivalence is tested.

The kcli v5.4.0 tag remains on hold. No examples were modified and no portal deploy was performed.

## Follow-up: one scheduled last-unit race

[Examples #73](https://github.com/KaririCode-PHP/examples/pull/73), candidate `99041a352a3431e581198705080542766aaa901b`, adds two cases without changing the stock rule or ORM. The baseline above remains unchanged.

- An otherwise valid request for two units when only one remains was refused; the observer still saw one unit, two prior reservations, and two prior outbox rows.
- For an independent fresh schema with one unit, PostgreSQL reported the second PHP process blocked by the first reservation's backend before commit. After commit the outcomes were `reserved` and `out_of_stock`. A separate connection verified [0 units, 1 reservation, 1 outbox row] and checked the winner's identity and payload.
- The [PostgreSQL 17 CI run](https://github.com/KaririCode-PHP/examples/actions/runs/50542421544) also passed separate console runs, negative DevKit adoption control, and untouched manual inventory. All seven workflows dispatched on that candidate passed.

The mechanism is observed blocking, not a sleep-based inference. One controlled schedule does not establish capacity, fairness, other databases, exactly-once delivery, or win rates. A simultaneous repeat of the same intent and a controlled performance comparison remain separate cases.

## Follow-up: two commands, one intent

The same barrier was reused with the contender's request ID set to the winner's request ID and the quantity unchanged. The lab does not change the stock rule: the contender resolves the already committed reservation before checking the depleted stock.

| Frame | First process | Second process | State visible to the observer |
| --- | --- | --- | --- |
| Before the commit | Reservation and outbox inserted in its transaction | PostgreSQL reports it waiting on the first process | One unit, no committed reservation or outbox row |
| After the commit | Reports `reserved` | Different intent: `out_of_stock`; same intent and quantity: `replayed` | Zero units, one reservation, one outbox row in either run |

**Reader decision:** pause before releasing the first commit and ask whether the duplicate should be treated as sold out. In the second frame, show that the durable request identity, not the current stock count, settles the answer. Expose both paths in equivalent text before adding animation. Keep same-key/different-quantity concurrency and a second implementation outside this claim; the earlier sequential verifier covers the conflict. This is not an exactly-once delivery claim or a performance benchmark.

Reproduced on [Examples CI run 50542797726](https://github.com/KaririCode-PHP/examples/actions/runs/50542797726/job/155954201922) at `db0f0431a8b4d5af0d26604e52e042be1da5bda6`; both result rows were recorded in the verified job log. Do not substitute this result for the historical candidate above.

## Follow-up: editing a stale price

[Examples #75](https://github.com/KaririCode-PHP/examples/pull/75), candidate `191d30e88d76ba65255e062425d005b9b07bc258`, exercises real HTTP against the local REST example. [Job evidence](https://github.com/KaririCode-PHP/examples/actions/runs/50544061259/job/155958154911) captured both controls:

| Second editor's policy | Stale response | Price observed by GET after the attempt | After explicit refresh and retry |
| --- | --- | --- | --- |
| No precondition | 200 | 4,900 | The earlier price of 4,500 was overwritten |
| `If-Match` with the originally read ETag | 412 | 4,500 | 200 with the new ETag; price becomes 4,900 |

Those values are integer minor units. The published PATCH operation exists, but the generated OpenAPI document advertises neither the `If-Match` request header nor the 412 response at this revision. The export exactly matches its checked-in copy, which only proves reproducibility, not that outcomes are documented. [HTTP Semantics, If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#name-if-match) distinguishes the HTTP precondition from a storage mechanism.

Next: describe the behavior at the example's application boundary, regenerate with its official OpenAPI command, then assert the documented header and status using the same probe. Do not add a CLI command for a gap in the example's operation metadata. This is a sequential stale-client comparison, not atomic overlap, throughput or an ORM/database benchmark.
