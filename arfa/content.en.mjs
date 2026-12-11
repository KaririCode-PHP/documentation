// English page of arfa.kariricode.org: a reading of the ARFA 1.3 specification
// (February 2026, final release, with its two review errata applied).
//
// Inline syntax in text: `code` and [label](url). Blocks are rendered to HTML and
// to the Markdown twin by arfa/render.mjs, so both always say the same thing.

export default {
  lang: 'en',
  path: '/',
  title: 'ARFA: Adaptive Reactive Flow Architecture | KaririCode',
  description: 'ARFA 1.3 specifies immutable state, composable pipelines, rule-based adaptive control and three conformance levels, with a PHP reference implementation.',
  ui: {
    skip: 'Skip to content',
    mainNav: 'Main',
    nav: [
      ['#principles', 'Principles'],
      ['#architecture', 'Architecture'],
      ['#conformance', 'Conformance'],
      ['https://kariricode.org/', 'Documentation'],
    ],
    otherLanguage: { href: '/pt-br/', label: 'Português', lang: 'pt-BR' },
    toc: 'On this page',
    helpNav: 'Help',
    help: [
      ['https://github.com/KaririCode-PHP', 'Source on GitHub'],
      ['https://kariricode.org/accessibility/', 'Accessibility'],
      ['https://github.com/KaririCode-PHP/documentation/issues', 'Report an issue'],
    ],
    footer: 'ARFA 1.3, Adaptive Reactive Flow Architecture. Specification editor: Walmir Silva. Part of the [KaririCode documentation](https://kariricode.org/).',
    logoAlt: 'KaririCode',
    breadcrumb: 'Breadcrumb',
    crumbs: [['https://kariricode.org/', 'KaririCode'], ['/', 'ARFA']],
    tableRegion: 'Table',
  },
  eyebrow: 'ARFA 1.3 · Architecture specification',
  h1: 'Adaptive Reactive Flow Architecture',
  lede: 'ARFA is the architecture specification behind the KaririCode Framework. It defines how data enters a system, is prepared at the boundary, moves through immutable states and composable processors, and is measured and adjusted by explicit rules. Version 1.3 sets three conformance levels, so a synchronous PHP-FPM application and a long-lived worker can both conform.',
  facts: [
    ['Version', '1.3, February 2026'],
    ['Status', 'Final release'],
    ['Editor', 'Walmir Silva'],
    ['Reference implementation', 'KaririCode Framework, PHP 8.4 and later'],
    ['Scope', 'Independent of programming language'],
    ['Full text', '[ARFA-1.3-SPECIFICATION.md](/ARFA-1.3-SPECIFICATION.md), from the specification repository'],
  ],
  cta: [
    ['#principles', 'Read the five principles'],
    ['#conformance', 'See the conformance levels'],
  ],
  sections: [
    {
      id: 'scope',
      heading: 'What ARFA defines',
      blocks: [
        { p: 'ARFA is a pattern with formal rules. It fixes the behaviour a conforming implementation has to reproduce, in any language, and leaves the code to the implementation. The KaririCode Framework is the reference implementation, in PHP 8.4 and later.' },
        { columns: [
          { heading: 'ARFA defines', ul: [
            'A state model built on immutable transformations.',
            'A pipeline model that composes processors, synchronously or asynchronously.',
            'A feedback loop that reconfigures later executions from measured metrics and explicit rules.',
            'A protocol layer that keeps business logic apart from transport.',
            'A data preparation pattern that validates input at the system boundary.',
          ] },
          { heading: 'ARFA leaves out', ul: [
            'Wire protocols and serialization formats.',
            'Database access and ORM behaviour.',
            'User interface rendering and templating.',
            'Deployment topology and container orchestration.',
          ] },
        ] },
        { h3: 'Design goals' },
        { ol: [
          'Correctness over raw throughput: the measured cost of immutability must stay under 20% of a mutable equivalent in the same benchmark.',
          'Explicit over implicit: every state transition can be audited, and nothing changes behind the caller.',
          'Composable over monolithic: every processing unit can be tested and replaced on its own.',
          'Resilient over optimistic: the system assumes failure and degrades gracefully.',
          'Observable over opaque: every operation produces metrics that can be traced.',
        ] },
      ],
    },
    {
      id: 'principles',
      heading: 'The five principles',
      blocks: [
        { p: 'Each principle has a formal statement and a plain reading. In ARFA the `∘` operator is a pipe: `(f ∘ g)(x) = g(f(x))`, so the left processor runs first. This differs from function composition in mathematics.' },
        { principles: [
          { code: 'P1', name: 'Immutable State Transformation', formal: "∀s ∈ States, ∀t ∈ Transformations:\n  t(s) = s′ where s ≠ s′ ∧ immutable(s) ∧ immutable(s′)", text: 'Every transformation returns a new state and leaves the original as it was. Any number of readers can read a state at once without locks, because it never changes after construction.' },
          { code: 'P2', name: 'Reactive Flow Composition', formal: "Pipeline = p₁ ∘ p₂ ∘ … ∘ pₙ\n  where pᵢ: PayloadState → PayloadState          (Core)\n     or pᵢ: PayloadState → Future<PayloadState>  (Reactive)", text: 'Processors compose in sequence, and the composition is associative: `(p₁ ∘ p₂) ∘ p₃ ≡ p₁ ∘ (p₂ ∘ p₃)`. At the Core level the pipeline runs synchronously; at the Reactive level each step may return a Future.' },
          { code: 'P3', name: 'Metric-Driven Adaptive Control', formal: 'Control(t) = {metrics(t), thresholds, rules} → Reconfiguration(t+1)', text: 'The system measures latency, error rates and throughput, compares them with thresholds written by operators and reconfigures the next executions. It is a feedback control loop with explicit, auditable rules, without machine learning.' },
          { code: 'P4', name: 'Protocol Independence', formal: "∀protocol ∈ {HTTP, gRPC, GraphQL, WebSocket, SSE, CLI}:\n  ARFA(data, protocol) → Result\n  where business logic is independent of protocol", text: 'Business logic works on abstract requests and responses. Adapters translate HTTP, gRPC, GraphQL, WebSocket, SSE or the command line into that form and back, so one handler can serve several entry points.' },
          { code: 'P5', name: 'Continuous Observability', formal: "∀operation ∈ System:\n  ∃trace(operation) ∧ ∃metrics(operation) ∧ ∃log(operation)", text: 'Every operation leaves a trace, metrics and a structured log entry. Observability is part of the structure, with an overhead budget and redaction of sensitive fields.' },
        ] },
      ],
    },
    {
      id: 'architecture',
      heading: 'Architecture',
      blocks: [
        { p: 'ARFA arranges its components in strict layers. Data moves in one direction, from the protocol to the pipeline and back to the protocol; measurements move apart from it and only change how later executions run.' },
        { flow: {
          label: 'ARFA layers, from the incoming request to the adaptive control',
          layers: [
            { name: 'Protocol abstraction layer', detail: 'HTTP, gRPC, GraphQL, WebSocket, SSE, CLI', role: 'Decodes the input into an abstract request and encodes the response.' },
            { name: 'Data Preparation Object (DPO)', detail: 'Sanitize → Validate → Transform', role: 'Rejects invalid input before any processing starts.' },
            { name: 'PayloadState', detail: 'data, metadata, errors, history, version, hash', role: 'Carries the prepared data as an immutable state.' },
            { name: 'ProcessorPipeline', detail: 'processors with resilience decorators', role: 'Runs the business logic; every processor returns a new state.' },
            { name: 'Adaptive control', detail: 'metrics → thresholds → reconfiguration', role: 'Adjusts the configuration of the next executions.' },
          ],
          feedback: 'Feedback path: metrics → adaptive control → pipeline configuration. It never touches a state that is already in flight. Observability covers every layer.',
        } },
        { h3: 'Separation of concerns' },
        { table: {
          caption: 'What each component is responsible for, and what it never does',
          head: ['Component', 'Responsible for', 'Never'],
          rows: [
            ['DPO', 'Input sanitization, validation and transformation', 'Runs business logic'],
            ['PayloadState', 'Immutable container with history', 'Validates or transforms data'],
            ['ProcessorPipeline', 'Business logic composition with resilience', 'Handles protocol encoding'],
            ['Adaptive control', 'Metric collection and threshold evaluation', 'Changes a state in flight'],
            ['Protocol adapter', 'Transport encoding and decoding', 'Holds business rules'],
          ],
        } },
        { p: 'Two constraints hold the layers together: dependencies between layers are acyclic, and data flows one way (`Protocol → DPO → PayloadState → Pipeline → Protocol`). The DPO sits before the PayloadState on purpose: invalid data is rejected before expensive work, validation runs once at the boundary instead of in every processor, and only prepared data enters the immutable state.' },
      ],
    },
    {
      id: 'flow',
      heading: 'The canonical flow',
      blocks: [
        { p: 'One execution, from the incoming message to the response:' },
        { ol: [
          'The protocol adapter decodes the input into raw data.',
          'A DPO is built from the raw data and processed: sanitize, validate, transform.',
          'When the DPO holds errors, the adapter encodes them as the response and the execution ends.',
          'Otherwise the prepared data becomes the first PayloadState.',
          'The pipeline runs its processors in the declared order; each one returns a new state.',
          'Adaptive control records the pipeline metrics and, when a rule matches, changes the configuration of later executions.',
          'The adapter encodes the final state as the response.',
        ] },
      ],
    },
    {
      id: 'payload-state',
      heading: 'PayloadState',
      blocks: [
        { p: 'The immutable container that carries the data of one execution through the pipeline.' },
        { table: {
          caption: 'Fields of a PayloadState',
          head: ['Field', 'Meaning'],
          rows: [
            ['`data`', 'The payload; never modified after construction'],
            ['`metadata`', 'Protocol context and correlation identifiers'],
            ['`errors`', 'Errors accumulated so far'],
            ['`history`', 'Transitions kept under the retention policy; each one stores a snapshot of the data'],
            ['`retentionPolicy`', 'How much history is kept'],
            ['`version`', 'Monotonic counter of data transformations'],
            ['`timestamp`', 'Creation time, in nanoseconds'],
            ['`hash`', 'SHA-256 of the serialized data'],
          ],
        } },
        { h3: 'Retention policies' },
        { table: {
          caption: 'Retention policies of the state history',
          head: ['Policy', 'Keeps'],
          rows: [
            ['`Full`', 'Every transition: the complete history'],
            ['`Bounded N`', 'The last N transitions'],
            ['`Sampled`', 'Transitions whose metadata (version, timestamp, revert flag) match a predicate'],
            ['`Disabled`', 'No history; the version still increases'],
          ],
        } },
        { p: 'History is complete only under `Full`. Versions 1.0 to 1.2 promised a complete history and compression at the same time; version 1.3 ties completeness to the configured policy, and an implementation has to document which policy is active.' },
        { h3: 'Invariants' },
        { ul: [
          '**I1, immutability**: no field changes after construction.',
          '**I2, version monotonicity**: each transformation adds exactly 1 to the version; a version is never reused, not even after a revert.',
          '**I3, history consistency**: the history holds at most `version − 1` transitions, exactly that many under `Full`.',
          '**I4, hash integrity**: the hash covers the serialized data only; metadata and errors stay outside it.',
        ] },
        { h3: 'Operations' },
        { ul: [
          '`transform` applies a function to the data and returns a new state with the next version and a new transition.',
          '`addError` returns a new instance with the same data, version and hash: collecting an error enriches the state without transforming it.',
          '`revertToVersion` returns a new state with the data of a retained version. The version still increases, and the operation returns nothing under `Disabled` or when the version is no longer retained.',
        ] },
        { h3: 'PayloadState and event sourcing' },
        { table: {
          caption: 'PayloadState compared with event sourcing',
          head: ['Dimension', 'PayloadState', 'Event sourcing'],
          rows: [
            ['Unit stored', 'State snapshot', 'Event (delta)'],
            ['Current state', 'O(1), read directly', 'O(k), replay of k events'],
            ['Earlier state', 'O(h), search in the history', 'O(k), replay up to that point'],
            ['Storage per transition', 'O(s), one snapshot', 'O(δ), one event'],
            ['Audit trail', 'The state at each version', 'The events that changed it'],
            ['Suited to', 'Request-scoped pipelines with 5 to 20 transformations', 'Long-lived aggregates with thousands of events'],
          ],
        } },
        { p: 'Where s is the state size, δ the event size, h the history length and k the number of events. The two can coexist: DPO results record what was validated, and the PayloadState history records what the pipeline did.' },
      ],
    },
    {
      id: 'pipeline',
      heading: 'ProcessorPipeline',
      blocks: [
        { p: 'An ordered list of processors, an error strategy and optional middleware. At the Core level a processor takes a state and returns a new one; at the Reactive level it returns a Future of the new state. Running n processors costs O(n × p), where p is the average cost of a processor.' },
        { h3: 'Error strategies' },
        { table: {
          caption: 'How the pipeline reacts to a processor error',
          head: ['Strategy', 'Behaviour'],
          rows: [
            ['`FailFast`', 'Stops at the first error and raises it together with the state that records it'],
            ['`Accumulate`', 'Records every error in the state and keeps going'],
            ['`Custom`', 'A handler decides per error: `Continue` records it and goes on, `Halt` stops, `Skip` keeps the state and moves to the next processor'],
          ],
        } },
        { p: 'Every error is handled by exactly one handler, with a default handler for anything unmatched. A `Custom` strategy without a handler is rejected when the pipeline is built.' },
        { h3: 'Resilience' },
        { p: 'Resilience patterns are decorators around a processor, so they combine without touching the processor logic and keep the processor interface:' },
        { ul: [
          '**Circuit breaker**: `Closed` opens after the failure threshold, `Open` moves to `HalfOpen` after a timeout, and `HalfOpen` closes on success or opens again on failure.',
          '**Rate limiter**: token bucket, leaky bucket, fixed window, sliding window or sliding log, at the protocol layer or around specific processors.',
          '**Retry**: exponential backoff with 10% jitter, so clients do not retry in step and overload a recovering service.',
          '**Timeout**: a deadline per processor.',
        ] },
      ],
    },
    {
      id: 'dpo',
      heading: 'Data Preparation Object',
      blocks: [
        { p: 'A DPO gathers input handling at the boundary of the system, in a fixed order. Sanitizing first means validators see clean input; transforming last means only valid data becomes domain types.' },
        { ol: [
          '**Sanitize**: clean the raw input (trim, strip HTML, normalize Unicode).',
          '**Validate**: check constraints (required, format, range, custom rules) and collect every error.',
          '**Transform**: convert to domain types (dates, enumerations, hashing), only when there is no error.',
        ] },
        { code: {
          label: 'Declaring a DPO with PHP attributes (illustrative)',
          lang: 'php',
          text: "final readonly class CreateUserDPO\n{\n    #[Sanitize(processors: ['trim', 'strip_tags'])]\n    #[Validate(processors: ['required', 'length:2,100'])]\n    public string $name;\n\n    #[Sanitize(processors: ['trim', 'lowercase'])]\n    #[Validate(processors: ['required', 'email'])]\n    public string $email;\n\n    #[Validate(processors: ['required', 'min:8', 'password_strength'])]\n    #[Transform(processors: ['hash_password'])]\n    public string $password;\n}",
        } },
        { table: {
          caption: 'DPO compared with DTO',
          head: ['Aspect', 'DPO (Data Preparation Object)', 'DTO (Data Transfer Object)'],
          rows: [
            ['Behaviour', 'Active: sanitizes, validates, transforms', 'Passive: carries data'],
            ['Validation', 'Built in and declarative', 'A separate concern'],
            ['Where', 'System boundary (input)', 'Between processes'],
            ['Immutability', 'Immutable structure; processing works on an internal copy', 'Usually immutable'],
            ['Errors', 'Accumulates validation errors', 'No error concept'],
          ],
        } },
        { p: 'The DPO is the gate of the pipeline: only prepared data becomes a PayloadState, so every processor can rely on the declared constraints. Processing a DPO costs O(f × v) for f fields and v validators.' },
      ],
    },
    {
      id: 'adaptive-control',
      heading: 'Adaptive control',
      blocks: [
        { p: 'A feedback loop in the sense of control theory: measure, compare with a set point, act. The pipeline reports metrics, an evaluator checks threshold rules, and the matching rules change the configuration used by later executions.' },
        { table: {
          caption: 'Metrics collected for every pipeline execution',
          head: ['Metric', 'Type', 'Unit'],
          rows: [
            ['`pipeline.duration`', 'Histogram', 'milliseconds'],
            ['`processor.{name}.duration`', 'Histogram', 'milliseconds'],
            ['`processor.{name}.success`, `processor.{name}.failure`', 'Counters', 'executions'],
            ['`pipeline.state.version`', 'Gauge', 'version of the final state'],
            ['`pipeline.errors.count`', 'Counter', 'accumulated errors'],
          ],
        } },
        { code: {
          label: 'Threshold rules written by operators (examples from the specification)',
          lang: 'text',
          text: 'IF processor.enrichment.duration P95 > 200 ms  THEN AdjustTimeout "enrichment" 300 ms\nIF processor.payment.failure_rate > 0.05       THEN EnableCircuitBreaker "payment"\nIF pipeline.duration P99 > 500 ms              THEN SkipProcessor "analytics"',
        } },
        { p: 'The available actions are `EnableCircuitBreaker`, `AdjustTimeout`, `SkipProcessor`, `ScaleWorkerPool`, `SwitchCacheStrategy` and `EmitAlert`. Evaluating r rules costs O(r). At the Core level rules are evaluated after each request; at the Full level, over a time window inside a worker process.' },
        { note: {
          title: 'What adaptive control is not',
          ul: [
            'Not machine learning: nothing is trained; operators write the rules.',
            'Not self-healing: it applies predefined mitigations and does not diagnose causes.',
            'Not autonomous: it creates no rules of its own.',
            'Not real-time optimization: changes apply to later executions, never to the current one.',
          ],
        } },
      ],
    },
    {
      id: 'observability',
      heading: 'Observability',
      blocks: [
        { ul: [
          '**Traces** follow the OpenTelemetry conventions: one trace per execution, one span per stage and per processor.',
          '**Metrics** are the ones listed under adaptive control.',
          '**Logs** are structured JSON with correlation identifiers that link them to the traces.',
        ] },
        { code: {
          label: 'Trace of one execution',
          lang: 'text',
          text: 'pipeline-execution-{correlationId}\n├── protocol.decode\n├── dpo.process\n│   ├── sanitize\n│   ├── validate\n│   └── transform\n├── pipeline.execute\n│   ├── processor.authentication\n│   ├── processor.authorization\n│   ├── processor.business-logic\n│   └── processor.persistence\n├── adaptive-control.evaluate\n└── protocol.encode',
        } },
        { table: {
          caption: 'Overhead targets of observability (design targets, measured by A/B comparison)',
          head: ['Level', 'Target', 'Why'],
          rows: [
            ['Core', 'At most 8% of the P50 latency', 'Metrics are collected and exported inside the request'],
            ['Reactive', 'At most 5%', 'Export runs on a separate fiber'],
            ['Full', 'At most 3%', 'Buffered collection with a periodic flush in the worker'],
          ],
        } },
        { p: 'The comparison runs the same workload with observability on and off, on the same hardware and runtime. Sensitive data stays out of telemetry: passwords, tokens and personal data are redacted per field, logs are sanitized before export and trace attributes are filtered.' },
      ],
    },
    {
      id: 'conformance',
      heading: 'Conformance levels',
      blocks: [
        { p: 'An implementation claims one of three levels, each containing the one before. The level decides which runtime and dependencies it needs.' },
        { table: {
          caption: 'The three ARFA conformance levels',
          head: ['Level', 'Adds', 'Runtime', 'Typical use'],
          rows: [
            ['1,\u00a0Core', 'PayloadState and its invariants, synchronous pipeline, DPO, protocol abstraction for request and response; no external dependency', 'Any PHP 8.4 runtime: PHP-FPM, mod_php, CLI', 'Request and response applications'],
            ['2,\u00a0Reactive', 'Future or Promise, a non-blocking event loop, concurrent pipeline execution, non-blocking I/O drivers; the event loop is a declared dependency', 'Revolt with Fibers (Amp v3), Swoole or OpenSwoole; elsewhere Project Reactor, Vert.x, Tokio or async/await', 'Concurrent I/O within one request'],
            ['3,\u00a0Full', 'Worker mode, WebSocket, SSE and streaming, metrics kept across requests, adaptation across requests', 'Swoole, RoadRunner, FrankenPHP in worker mode, Amp HTTP Server', 'Long-lived processes and streaming'],
          ],
        } },
        { table: {
          caption: 'Features by conformance level',
          head: ['Feature', 'Core', 'Reactive', 'Full'],
          rows: [
            ['Immutable PayloadState, DPO, synchronous pipeline', 'Yes', 'Yes', 'Yes'],
            ['Asynchronous pipeline', 'No', 'Yes', 'Yes'],
            ['HTTP, CLI, gRPC unary, GraphQL query and mutation', 'Yes', 'Yes', 'Yes'],
            ['gRPC streaming, GraphQL subscriptions, WebSocket, SSE', 'No', 'No', 'Yes'],
            ['Metrics per request', 'Yes', 'Yes', 'Yes'],
            ['Adaptation across requests', 'No', 'No', 'Yes'],
            ['Observability with asynchronous export', 'No', 'Yes', 'Yes'],
            ['Zero external dependencies', 'Yes', 'No', 'No'],
            ['Non-blocking I/O required', 'No', 'Yes', 'Yes'],
            ['Worker mode required', 'No', 'No', 'Yes'],
          ],
        } },
        { note: {
          title: 'Blocking I/O at the Reactive level',
          text: 'Under cooperative concurrency (PHP Fibers, coroutines) one blocking call stalls every fiber on the thread. A Reactive implementation uses non-blocking drivers for every external call (database, HTTP, filesystem, Redis), documents the blocking functions to avoid and detects accidental blocking calls.',
        } },
        { h3: 'Declaring a level' },
        { p: 'A KaririCode package declares the version and level in `composer.json`, and its conformance tests read that declaration:' },
        { code: {
          label: 'composer.json of a package at level 1',
          lang: 'json',
          text: '{\n  "extra": {\n    "kariricode": {\n      "arfa": { "version": "1.3", "level": 1 }\n    }\n  }\n}',
        } },
        { p: 'An implementation also documents the runtime dependencies of its level, the blocking functions to avoid (Reactive and Full), its benchmarks under the method below and its retention policy. The specification also notes that the PHP True Async RFC, discussed in 2025, could change how the Reactive level is built in PHP, so the asynchronous layer should stay replaceable.' },
      ],
    },
    {
      id: 'formal',
      heading: 'Formal core',
      blocks: [
        { p: 'Requirement words follow RFC 2119 (MUST, SHOULD, MAY). The specification states three axioms, four invariants of the PayloadState, five theorems and seven algorithms.' },
        { h3: 'Axioms' },
        { ul: [
          '**4.1.1, immutable state transformation**: transformations are pure functions from state to state, with no effect on the input state. Immutability has to be enforced by the language (`readonly`, `final`), by freezing at run time or by write protection.',
          '**4.1.2, reactive flow composition**: pipeline composition is associative; at the Reactive level this depends on the Future `flatMap` propagating values and errors correctly, which integration tests have to check.',
          '**4.1.3, error accumulation**: adding an error appends it and keeps the data, so processing may continue after non-fatal errors.',
        ] },
        { h3: 'Theorems' },
        { table: {
          caption: 'The five theorems of ARFA 1.3 and when each one holds',
          head: ['Theorem', 'States', 'Holds when'],
          rows: [
            ['4.4.1, concurrent read safety', 'Every reader of a state sees the same data, without synchronization', 'Always, by invariant I1, for threads, fibers, coroutines or processes'],
            ['4.4.2, pipeline determinism', 'The same input gives the same output', 'Only for pure processors; side effects such as writes or calls are not covered'],
            ['4.4.3, error accumulation preservation', 'Every error raised is in the final state', 'Under the `Accumulate` strategy'],
            ['4.4.4, version monotonicity', 'Versions strictly increase', 'Across `transform` and `revertToVersion`; `addError` keeps the version'],
            ['4.4.5, hash chain integrity', 'Each transition input hash equals the previous output hash', 'Only under `Full` retention'],
          ],
        } },
        { h3: 'Algorithms' },
        { table: {
          caption: 'The seven algorithms of ARFA 1.3 and their cost',
          head: ['#', 'Algorithm', 'Cost'],
          rows: [
            ['1', 'Pipeline execution, Core', 'O(n × p), n processors of average cost p'],
            ['2', 'Pipeline execution, Reactive', 'O(n × p)'],
            ['3', 'DPO processing', 'O(f × v), f fields and v validators'],
            ['4', 'Route matching on an adaptive radix tree', 'O(k), k path segments, whatever the number of routes'],
            ['5', 'Exponential backoff with jitter', 'O(r), r retries'],
            ['6', 'Threshold evaluation', 'O(r), r rules'],
            ['7', 'State version revert', 'O(h), h retained transitions, less with an indexed history'],
          ],
        } },
      ],
    },
    {
      id: 'performance',
      heading: 'Performance and limits',
      blocks: [
        { p: 'ARFA 1.3 publishes no absolute throughput figures. A performance claim has to state its method:' },
        { ul: [
          'The hardware: processor, memory and operating system.',
          'The runtime configuration: PHP version, extensions, OPcache settings and worker count.',
          'The workload: number of stages, payload size and I/O.',
          'The measurement tool and its settings, such as wrk, k6 or ab.',
          'A baseline with the same logic and no ARFA abstraction.',
        ] },
        { table: {
          caption: 'Expected overhead of the immutability model (estimates of the specification)',
          head: ['Source', 'Estimate', 'Mitigation'],
          rows: [
            ['State copy per transformation', '1% to 5%', 'Copy-on-write of the runtime'],
            ['SHA-256 per state', '2% to 8%', 'Turn hashing off for pipelines that are not audited'],
            ['Full history', 'O(n × s) memory', '`Bounded` or `Sampled` retention'],
            ['Metric collection', '1% to 3%', 'Buffered collection'],
            ['Trace spans', '1% to 2%', 'Sampling'],
          ],
        } },
        { p: 'The specification estimates 5% to 18% in total against a mutable implementation, depending on the configuration. These are estimates of the specification, not measurements of the KaririCode packages. In PHP 8.4, arrays are copy-on-write, so unchanged data is shared between states without user-level persistent structures; an implementation must not claim memory savings without published benchmarks.' },
      ],
    },
    {
      id: 'security',
      heading: 'Security considerations',
      blocks: [
        { ul: [
          'The DPO is a defence in depth at the boundary: sanitization, validation, then conversion to typed domain objects.',
          'Immutability prevents corrupted state and data races without locks.',
          'Under `Full` retention, a change to an intermediate state breaks the hash chain.',
          'Error responses hide stack traces and internal state; validation messages name fields and constraints, not code paths.',
          'Rate limiting protects against abuse, credential stuffing and costly executions.',
          'The state history may hold personal data: sensitive entries are encrypted, retention laws such as the GDPR and the LGPD are respected, and the history of an entity can be purged.',
        ] },
      ],
    },
    {
      id: 'kariricode',
      heading: 'ARFA in KaririCode',
      blocks: [
        { p: 'Each KaririCode package declares the ARFA version and level it conforms to, and a conformance suite (`ArfaConformanceTest`, or `SpecConformanceTest` in kariricode/exception) checks the rules automatically, together with the rules of the [KaririCode Specification](https://spec.kariricode.org/): final concrete classes, readonly value objects, no mutable static state, typed constants and the declared levels, among others. The packages published on [kariricode.org](https://kariricode.org/) declare level 1:' },
        { table: {
          caption: 'Packages on kariricode.org that declare ARFA 1.3 conformance',
          head: ['Package', 'Level', 'How the principles appear'],
          rows: [
            ['[kariricode/contract](https://github.com/KaririCode-PHP/contract)', '1,\u00a0Core', 'Interfaces only, with synchronous signatures; contracts carry no transport data (P4); changes are applied to a copy, so readonly DPOs work (P1)'],
            ['[kariricode/exception](https://github.com/KaririCode-PHP/exception)', '1,\u00a0Core', 'Code blocks and the code table are readonly values (P1); six families name the failure and carry no status code, which the HTTP edge maps (P4); every failure carries a stable code from its component\'s block, printed with its prefix, as EX_1504, and control characters in the message are escaped so it cannot forge a log line (P5)'],
            ['[kariricode/framework](https://github.com/KaririCode-PHP/framework)', '1,\u00a0Core', 'Application, kernel and values are final and readonly (P1); the application knows no protocol (P4); a boot report records environment, providers and duration (P5)'],
            ['[kariricode/processor-pipeline](https://github.com/KaririCode-PHP/processor-pipeline)', '1,\u00a0Core', 'The pipeline and its decorators are readonly (P1); no transport types (P4); one stage identity across exceptions, observer, trace and error keys (P5)'],
            ['[kariricode/parser](https://github.com/KaririCode-PHP/parser)', '1,\u00a0Core', 'All five, read in its domain: immutable trees (P1), a token generator (P2), passes chosen by the caller and memoised trees (P3), a grammar registry (P4), diagnostics and timings per pass (P5)'],
          ],
        } },
        { p: 'The portal lists the packages published so far, with their API reference, architecture and decisions; the list grows as more packages are released.' },
      ],
    },
    {
      id: 'history',
      heading: 'Version history',
      blocks: [
        { table: {
          caption: 'Versions of the ARFA specification',
          head: ['Version', 'Date', 'Changes'],
          rows: [
            ['1.0', 'November 2025', 'Initial specification'],
            ['1.1', 'November 2025', 'Errata: history retention policies, revert terminology'],
            ['1.2', 'November 2025', 'Data Preparation Object, REST API guide, resilience patterns'],
            ['1.3', 'February 2026', 'Three conformance levels; heuristic control in place of "ML-based optimization"; copy-on-write in place of claimed memory savings; history completeness tied to the retention policy; a benchmark method in place of throughput figures; only the algorithms and theorems that can be checked (seven and five)'],
          ],
        } },
        { p: 'Version 1.3 went through two review rounds before its final release. They fixed the order of the DPO phases in the overview, defined `∘` as a pipe, separated `addError` from the version counter, stored a snapshot in each transition so a revert can restore data, aligned `FailFast` between the algorithm and the reference code, and listed five rate-limiting algorithms instead of three.' },
      ],
    },
    {
      id: 'prior-work',
      heading: 'Relationship to prior work',
      blocks: [
        { ul: [
          '[Event sourcing](https://martinfowler.com/eaaDev/EventSourcing.html) (Fowler, 2005): ARFA stores state snapshots instead of events, trading storage for direct access to every retained version.',
          '[Reactive Streams](https://www.reactive-streams.org/) (2014): similar composition; ARFA does not require backpressure at the specification level.',
          'Circuit breaker (Nygard, Release It!, 2nd edition, 2018): adopted directly for resilience.',
          'Persistent data structures (Okasaki, Purely Functional Data Structures, 1999): the theory of structural sharing; ARFA relies on the copy-on-write of the runtime instead.',
          'Pipes and Filters (Hohpe and Woolf, Enterprise Integration Patterns, 2003): extended with adaptive reconfiguration.',
          'Normative references: [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) for requirement words and the [OpenTelemetry specification](https://opentelemetry.io/docs/specs/otel/) for traces.',
        ] },
      ],
    },
    {
      id: 'faq',
      heading: 'Frequently asked questions',
      blocks: [
        { faq: [
          { q: 'Is ARFA a framework?', a: 'No. ARFA is an architecture specification. The KaririCode Framework is its reference implementation in PHP 8.4 and later, and any language with immutable values and first-class functions can implement it.' },
          { q: 'Does ARFA require asynchronous PHP?', a: 'Only from level 2. Level 1 (Core) runs synchronously on PHP-FPM, mod_php or the command line, with no extension and no external dependency.' },
          { q: 'Is the adaptive control machine learning?', a: 'No. It evaluates threshold rules written by operators and changes the configuration of later executions; nothing is trained and no rule is generated.' },
          { q: 'How does ARFA differ from event sourcing?', a: 'ARFA keeps state snapshots, so the current state is read in constant time and a retained version is restored directly. Event sourcing keeps events and rebuilds state by replaying them, which uses less storage over long histories.' },
          { q: 'How does a package show that it conforms?', a: 'It declares the ARFA version and level in composer.json and runs a conformance test suite. At the Reactive and Full levels it also documents the event loop it depends on and the blocking functions to avoid.' },
        ] },
      ],
    },
  ],
};
