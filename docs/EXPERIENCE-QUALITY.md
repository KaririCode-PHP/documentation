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
