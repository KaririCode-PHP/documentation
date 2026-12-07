# Experience quality engineering

The real five-component preview is the acceptance input. Static audit parses all HTML using parse5, resolves same-origin hyperlinks without making network requests, checks target membership and records unresolved anchors. Missing routes and malformed local targets fail the gate; anchor findings are reported for remediation. Explorer fragment state is not interpreted as an element ID.

Chromium acceptance samples the homepage, explorer and up to four route types for each admitted component at desktop and mobile viewports. It checks HTTP success, visible headings, document horizontal overflow, uncaught JavaScript errors, federation graph selection/filtering and a real Pagefind search result. Browser requests outside the local test server are blocked. Axe-core runs WCAG 2/2.1 A/AA rules on these samples and records violation IDs, impacts and counts. Findings are diagnostic in this initial preview gate, not a claim of WCAG conformance. Manual keyboard, screen reader, contrast and visual review remain required. Release gates must eventually enforce an approved remediation policy.

Initial provisional budgets are in registry/experience-budgets.json: 160 MiB total output, 12 MiB per HTML file, 15 seconds for local navigation and two pixels of document overflow. The baseline was 121,169,377 output bytes; these limits are operational guardrails rather than Core Web Vitals or field performance targets. Browser timing is runner-specific. Both reports are preserved in the existing build evidence artifact.

~~~sh
npm run site:audit -- dist /tmp/link-audit.json
npx playwright install chromium
npm run site:browser -- /tmp/accepted-components /tmp/browser-report.json
~~~

No production deployment or automatic release approval follows from preview acceptance.

## Navigation scaling and browser environment

The initial full-site audit checked 303,526 distinct page/link pairs across 549 HTML files, with no broken routes or anchors. Global sidebar generation now includes only component/version entry points and engineering sections; each version overview and API index retains its full document links. This avoids repeating every declaration on every page. The size reduction must be measured by the next real build, not assumed. Tables and long identifiers use bounded overflow; explorer table regions have labels, keyboard focus and column headers. Chromium installation previously failed on ubuntu26.04-x64, so the single workflow is pinned to Ubuntu 24.04 for Playwright compatibility. Browser acceptance and axe findings remain pending.

## Lab performance instrumentation

Each sampled Chromium navigation now records local resource failures, TTFB, FCP, observed LCP, session-window CLS, resource count and transfer bytes after page load. Unavailable observations remain null; no INP or real-user Core Web Vitals are claimed. Axe findings now retain bounded target selectors for remediation. The current local navigation/overflow gate remains in place. The measurements are diagnostic until an approved performance budget is established. Workflow concurrency queues the next run instead of cancelling an active acceptance run.

## Keyboard scroll remediation

The first successful Chromium run (47945801823) covered 44 samples. Axe identified 17 occurrences of the same rule, scrollable-region-focusable, affecting 95 node instances. The portal now identifies genuinely overflowing Markdown scroll regions after layout and makes them keyboard-focusable without changing native table/code semantics or adding unnecessary tab stops to non-overflowing elements. The observed rule is a blocking browser regression gate. Other WCAG findings remain diagnostic. The remediation must pass the next Chromium run before it is considered verified.

The optimized real site measured 32,781,772 bytes versus 121,169,377 previously, with 546 component routes, 549 HTML files, 19,715 audited internal links, zero broken targets/anchors, and exact same-run repeatability. The first browser acceptance passed graph interaction and search, with no runtime or overflow gate failures; its longest measured local navigation was 365 ms. These figures are runner-specific.
