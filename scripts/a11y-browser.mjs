#!/usr/bin/env node
// ACCESSIBILITY GATE, browser layer: one page of every type, in a real browser,
// under the site's own Content-Security-Policy. Ported from the Cifra & Braço
// site generator gate (scripts/a11y-full.mjs), WCAG 2.2 levels A and AA:
//
//   axe-core   wcag2a/aa, wcag21a/aa, wcag22aa and the experimental 2.5.3 rule
//              (label-content-name-mismatch), on desktop in the dark and light
//              themes (contrast 1.4.3/1.4.11) and on a phone (target size 2.5.8)
//   keyboard   Tab through the page: focus always visible (2.4.7) and not hidden
//              behind the sticky header (2.4.11); never stuck on one element (2.1.2);
//              Shift+Tab walks back the same path (2.4.3)
//   reflow     at 320 px wide (400% zoom) the document never scrolls sideways (1.4.10)
//   motion     with reduced motion requested, no endless or longer than 5 s animation (2.2.2, 2.3.3)
//   forced     forced colors (Windows high contrast): every focus stop shows an outline
//   csp        no resource or script blocked by the security policy, no script error
//   search     the search dialog opens from the keyboard and returns results (Pagefind, WebAssembly),
//              when the tree has a search index
//
// What no robot certifies (real screen reader use, the meaning of text
// alternatives, perceived reading order) stays with people; see /accessibility/.
//
// Usage: node scripts/a11y-browser.mjs [dist] [--report file.json] [--only /path/,/path/]
//        CHROME_PATH=/usr/bin/google-chrome node scripts/a11y-browser.mjs dist
// Exit 1 on any violation.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { inventory, compareInventories } from './site-integrity.mjs';

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const reportFile = args.includes('--report') ? args[args.indexOf('--report') + 1] : null;
// --only /a/,/b/ measures just those pages (to debug a fix); the publication runs the whole sample.
const only = args.includes('--only') ? (args[args.indexOf('--only') + 1] ?? '').split(',') : null;
const root = resolve((args.find((a, i) => !a.startsWith('--') && !['--report', '--only'].includes(args[i - 1])) ?? 'dist').replace(/\/$/, ''));
if (!existsSync(root)) { console.error('a11y-browser: missing tree ' + root); process.exit(2); }
if (args.includes('--report')) {
  if (!reportFile || reportFile.startsWith('--')) throw Error('Missing accessibility report path');
  const reportRelative = relative(root, resolve(reportFile));
  if (reportRelative === '' || (!reportRelative.startsWith('../') && reportRelative !== '..' && !isAbsolute(reportRelative))) {
    throw Error('Accessibility report must be outside the site');
  }
}

const TAB_STOPS = 60;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const failures = [];
const fail = (check, page, detail) => failures.push({ check, page, detail });
const stats = { pages: 0, axeRuns: 0, tabStops: 0, backChecks: 0, forcedStops: 0 };

// ---------- the sample: one page of every type ----------
const SMALL_SITE = 30;
function* htmlPages(dir, base = '/') {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* htmlPages(p, base + name + '/');
    else if (name === 'index.html') yield base;
    else if (name.endsWith('.html')) yield base + name;
  }
}
function sample() {
  // A small site without component pages (arfa.kariricode.org, spec.kariricode.org) is checked whole.
  const all = [...htmlPages(root)];
  if (!existsSync(join(root, 'components')) && all.length <= SMALL_SITE) return all;
  const pages = ['/', '/pt-br/', '/ai/', '/pt-br/ai/', '/centers/ecosystem/', '/centers/architecture/', '/centers/engineering/', '/centers/observatory/', '/accessibility/', '/pt-br/acessibilidade/', '/architecture-explorer/', '/404.html',
    '/journal/', '/pt-br/journal/', '/journal/bookshop/', '/journal/bookshop/first-rule/', '/pt-br/journal/bookshop/orders/', '/journal/checkout-recovery/', '/pt-br/journal/workspace/'];
  const components = join(root, 'components');
  if (existsSync(components)) {
    for (const vendor of readdirSync(components)) {
      for (const name of readdirSync(join(components, vendor))) {
        for (const version of readdirSync(join(components, vendor, name))) {
          const base = `/components/${vendor}/${name}/${version}/`;
          const dir = join(root, base);
          if (!statSync(dir).isDirectory()) continue;
          pages.push(base);
          for (const section of ['api', 'architecture', 'traceability', 'evidence']) if (existsSync(join(dir, section, 'index.html'))) pages.push(base + section + '/');
          const first = sub => (existsSync(join(dir, sub)) ? readdirSync(join(dir, sub)).filter(d => existsSync(join(dir, sub, d, 'index.html'))).sort()[0] : null);
          const api = first('api');
          if (api) pages.push(base + 'api/' + api + '/');
          const document = first('documents');
          if (document) pages.push(base + 'documents/' + document + '/');
          // The README of the component too: badge rows and long upstream text live there.
          const readme = existsSync(join(dir, 'documents')) ? readdirSync(join(dir, 'documents')).find(d => existsSync(join(dir, 'documents', d, 'index.html.md')) && /\*\*Source:\*\* README\.md/.test(readFileSync(join(dir, 'documents', d, 'index.html.md'), 'utf8'))) : null;
          if (readme && readme !== document) pages.push(base + 'documents/' + readme + '/');
        }
      }
    }
  }
  return pages.filter(p => existsSync(join(root, p.endsWith('/') ? p + 'index.html' : p)));
}

// Inventory every generated file; standalone specification sites need no explorer.
const artifact = await inventory(root, { portal: false });
const available = new Set(artifact.files.filter(file => file.path.endsWith('.html'))
  .map(file => '/' + file.path.replace(/(^|\/)index\.html$/, '$1')));
const pages = only ?? sample();
if (pages.length === 0 || new Set(pages).size !== pages.length || pages.some(path => !available.has(path))) {
  throw Error('Empty, duplicate or missing accessibility sample route');
}

// ---------- static server (no headers: the <meta> CSP is what the browser enforces here) ----------
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.xml': 'application/xml' };
const server = createServer(async (req, res) => {
  try {
    let target = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname));
    if (relative(root, target).startsWith('..')) throw new Error('outside');
    if ((await stat(target)).isDirectory()) target = join(target, 'index.html');
    res.writeHead(200, { 'Content-Type': mime[extname(target)] ?? 'application/octet-stream' });
    res.end(await readFile(target));
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise((ok, no) => { server.once('error', no); server.listen(0, '127.0.0.1', ok); });
const origin = 'http://127.0.0.1:' + server.address().port;
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

async function open(browser, path, { width = 1280, height = 800, theme = 'dark', reducedMotion = 'no-preference', forcedColors = 'none' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, forcedColors, colorScheme: theme });
  await context.route('**/*', route => (route.request().url().startsWith(origin + '/') ? route.continue() : route.abort()));
  await context.addInitScript(t => {
    try { localStorage.setItem('starlight-theme', t); } catch {}
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || 'inline')));
  }, theme);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const response = await page.goto(origin + path, { waitUntil: 'networkidle' });
  if (!response || response.status() !== 200) throw Error('Accessibility route did not return HTTP 200: ' + path);
  await page.evaluate(() => document.fonts?.ready);
  return { context, page, errors };
}

async function axe(page, path, label, extraRules = {}) {
  await page.evaluate(axeSource);
  const result = await page.evaluate(async rules => window.axe.run(document, { runOnly: { type: 'tag', values: rules.tags }, rules: rules.extra }), { tags: AXE_TAGS, extra: { 'label-content-name-mismatch': { enabled: true }, ...extraRules } });
  stats.axeRuns++;
  for (const v of result.violations) fail('axe:' + v.id, path, `${label}: ${v.nodes.length} node(s), e.g. ${JSON.stringify(v.nodes[0]?.target)} ${v.help}`);
}

/** Tab through the page; checks visible focus, focus not obscured, no trap, and Shift+Tab symmetry. */
async function keyboard(page, path, { forced = false } = {}) {
  const trail = [];
  let ended = false;
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  for (let i = 0; i < (forced ? 20 : TAB_STOPS); i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      el.dataset.kcTab = el.dataset.kcTab ?? String(Math.random()).slice(2);
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const drawn = node => { const s = getComputedStyle(node); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none'); };
      const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      // The ring may be drawn on a wrapper (a card with a stretched link, a search field): up to six levels up.
      let ring = false;
      for (let node = el, level = 0; node && level < 7 && !ring; node = node.parentElement, level++) ring = drawn(node);
      let wrapperOutline = outline;
      for (let node = el.parentElement, level = 1; node && level < 7 && !wrapperOutline; node = node.parentElement, level++) { const s = getComputedStyle(node); wrapperOutline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0; }
      const x = Math.min(Math.max(rect.left + rect.width / 2, 0), innerWidth - 1);
      const y = Math.min(Math.max(rect.top + Math.min(rect.height / 2, 10), 0), innerHeight - 1);
      const hit = document.elementFromPoint(x, y);
      const covered = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight && hit && !el.contains(hit) && !hit.contains(el) && hit.closest('header, [class*="sticky"], dialog');
      return { id: el.dataset.kcTab, tag: el.tagName.toLowerCase(), name: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40), visible: rect.width > 0 && rect.height > 0, outline: wrapperOutline, ring, covered: Boolean(covered), inDialog: !!el.closest('dialog') };
    });
    if (!info || info.inDialog) { ended = true; break; }
    stats[forced ? 'forcedStops' : 'tabStops']++;
    if (trail.length && trail.at(-1).id === info.id) { fail('keyboard-trap', path, `focus stays on <${info.tag}> "${info.name}"`); break; }
    if (!info.visible) fail('focus-invisible', path, `<${info.tag}> "${info.name}" has no visible box`);
    else if (forced ? !info.outline : !info.ring) fail(forced ? 'forced-colors-focus' : 'focus-indicator', path, `<${info.tag}> "${info.name}" shows no focus ring`);
    if (info.covered) fail('focus-obscured', path, `<${info.tag}> "${info.name}" is covered by the header`);
    trail.push(info);
  }
  if (forced || trail.length < 6) return;
  const offset = ended ? 0 : 1;
  for (let back = 1; back <= 5; back++) {
    await page.keyboard.press('Shift+Tab');
    const id = await page.evaluate(() => document.activeElement?.dataset?.kcTab ?? null);
    const expected = trail[trail.length - back - offset];
    stats.backChecks++;
    if (expected && id !== expected.id) { fail('keyboard-order', path, `Shift+Tab ${back} does not return to "${expected.name}"`); break; }
  }
}

let browser;
let browserVersion;
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  browserVersion = browser.version();
  for (const path of pages) {
    stats.pages++;
    // Desktop, dark: axe, keyboard, policy and script errors.
    {
      const { context, page, errors } = await open(browser, path, { theme: 'dark' });
      await axe(page, path, 'desktop dark');
      await keyboard(page, path);
      for (const v of await page.evaluate(() => window.__csp)) fail('csp', path, v);
      for (const e of errors) fail('script-error', path, e);
      await context.close();
    }
    // Desktop, light: contrast in the other theme.
    {
      const { context, page } = await open(browser, path, { theme: 'light' });
      await axe(page, path, 'desktop light');
      await context.close();
    }
    // Phone: axe (target size), then reflow at 320 px.
    {
      const { context, page } = await open(browser, path, { width: 390, height: 844, theme: 'dark' });
      await axe(page, path, 'phone');
      await page.setViewportSize({ width: 320, height: 640 });
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 1) fail('reflow-320', path, `${overflow}px of horizontal scrolling at 320px`);
      await context.close();
    }
    // Reduced motion: nothing endless or longer than 5 s.
    {
      const { context, page } = await open(browser, path, { reducedMotion: 'reduce' });
      const long = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => a.effect?.getTiming?.() ?? {}).filter(t => t.iterations === Infinity || (Number(t.duration) || 0) * (t.iterations || 1) > 5000).length);
      if (long) fail('reduced-motion', path, `${long} endless or long animation(s) with reduced motion`);
      await context.close();
    }
    // Forced colors: every focus stop keeps an outline (box-shadow is erased there).
    {
      const { context, page } = await open(browser, path, { forcedColors: 'active' });
      await keyboard(page, path, { forced: true });
      await context.close();
    }
  }
  // Search: opens from the keyboard and answers (Pagefind runs WebAssembly under the policy).
  // Only where the site has a search index (the ARFA page has none).
  if (existsSync(join(root, 'pagefind'))) {
    const { context, page, errors } = await open(browser, '/');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('dialog[open]', { timeout: 5000 }).catch(() => fail('search', '/', 'Ctrl+K does not open the search dialog'));
    await page.keyboard.type('Application');
    const found = await page.waitForSelector('.pagefind-ui__result', { timeout: 8000 }).then(() => true).catch(() => false);
    if (!found) fail('search', '/', 'the search returned no result');
    for (const v of await page.evaluate(() => window.__csp)) fail('csp', '/ (search)', v);
    for (const e of errors) fail('script-error', '/ (search)', e);
    await context.close();
  }
} finally {
  await browser?.close();
  server.close();
}

if (stats.pages !== pages.length || stats.axeRuns !== pages.length * 3) throw Error('Incomplete accessibility measurements');
if (!compareInventories(artifact, await inventory(root, { portal: false })).passed) throw Error('Site changed during accessibility audit');

const byCheck = new Map();
for (const f of failures) byCheck.set(f.check, [...(byCheck.get(f.check) ?? []), f]);
console.log(`ACCESSIBILITY (browser) · ${stats.pages} pages · ${stats.axeRuns} axe runs · ${stats.tabStops} tab stops · ${stats.backChecks} Shift+Tab checks · ${stats.forcedStops} forced-colors stops`);
for (const [check, list] of [...byCheck].sort()) console.log(`- ${check}: ${list.length} · e.g. ${list[0].page} · ${list[0].detail.slice(0, 220)}`);
console.log(failures.length ? `${failures.length} violation(s)` : 'no violations');
if (reportFile) {
  mkdirSync(dirname(reportFile), { recursive: true });
  writeFileSync(reportFile, JSON.stringify({ schemaVersion: '1.0', scope: only === null ? 'sample' : 'diagnostic',
    siteSha256: artifact.sha256, htmlFiles: available.size, routes: pages, browserVersion, stats,
    violations: failures.length, failures }, null, 2), { flag: 'wx' });
}
process.exitCode = failures.length ? 1 : 0;
