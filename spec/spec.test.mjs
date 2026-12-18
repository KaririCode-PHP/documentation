// Unit checks of spec.kariricode.org: the published text is the pinned source,
// the site's own words fit the search limits, the HTML runs no script and
// carries no inline style, every link inside the site lands on a page and an
// anchor that exist, and the Markdown twins keep each module verbatim. The
// structural gates (scripts/seo-gate.mjs, scripts/a11y-static.mjs) run on the
// built tree with KC_SITE=spec; see `npm run spec:gate`.
//
// CI runs these after `npm ci`. Without the installed packages, the checks of
// the text and the source still run, and the ones that parse Markdown or build
// the site are skipped.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FORBIDDEN_CLAIMS, LIMITS, words } from '../site-identity.mjs';
import { MODULES, OVERVIEW, OVERVIEW_PT, RELEASE, RELEASED, SOURCE, SPEC_DIR, STATUS, VERSION, effectiveStatus } from './content.mjs';

const installed = name => { try { import.meta.resolve(name); return true; } catch { return false; } };
// The parser packages, and the self-hosted fonts the build copies.
const hasDeps = ['mdast-util-from-markdown', 'mdast-util-gfm-table', 'micromark-extension-gfm-table'].every(installed) && existsSync(fileURLToPath(new URL('../node_modules/@fontsource-variable/mulish/index.css', import.meta.url)));
const needsDeps = { skip: !hasDeps && 'needs the installed packages (npm ci)' };
const md = hasDeps ? await import('./markdown.mjs') : null;
const siteRefs = hasDeps ? (await import('./refs.mjs')).siteRefs : null;

const repo = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(SPEC_DIR, 'spec', file), 'utf8');
const sources = Object.fromEntries(Object.keys(SOURCE.files).map(f => [f, read(f)]));

test('the source is the pinned specification, byte for byte', () => {
  assert.match(SOURCE.version, /^\d+\.\d+\.\d+$/);
  assert.match(SOURCE.commit, /^[0-9a-f]{40}$/);
  const files = readdirSync(join(SPEC_DIR, 'spec')).filter(f => f.endsWith('.md')).sort();
  assert.deepEqual(files, Object.keys(SOURCE.files).sort());
  for (const [file, sha256] of Object.entries(SOURCE.files)) {
    assert.equal(createHash('sha256').update(readFileSync(join(SPEC_DIR, 'spec', file))).digest('hex'), sha256, file);
  }
  for (const m of MODULES) assert.ok(SOURCE.files[m.file], m.file);
  for (const file of files) assert.ok(sources[file].includes('V' + VERSION), `${file} carries the version`);
});

for (const page of [OVERVIEW, OVERVIEW_PT, ...MODULES]) {
  const name = page.path;
  test(`${name}: title, description, H1 and lead inside the search limits, no em dash, no absolute claim`, () => {
    assert.ok(page.title.length >= LIMITS.title[0] && page.title.length <= LIMITS.title[1], `${page.title.length}: ${page.title}`);
    assert.ok(page.description.length >= LIMITS.description[0] && page.description.length <= LIMITS.description[1], `${page.description.length}: ${page.description}`);
    assert.ok(page.h1.length <= LIMITS.h1[1]);
    const n = words(page.lede);
    assert.ok(n >= LIMITS.leadWords[0] && n <= LIMITS.leadWords[1], `${n} words`);
    for (const text of [page.title, page.description, page.lede]) assert.ok(!/—/.test(text), 'no em dash');
    assert.ok(page.title.split('KaririCode').length <= 2, 'the brand once');
    const copy = [page.title, page.description, page.h1, page.lede].join(' · ');
    for (const [rule, re] of FORBIDDEN_CLAIMS) assert.ok(!re.test(copy), rule);
  });
}

test('titles and descriptions are unique across the site', () => {
  const pages = [OVERVIEW, OVERVIEW_PT, ...MODULES];
  assert.equal(new Set(pages.map(p => p.title)).size, pages.length);
  assert.equal(new Set(pages.map(p => p.description)).size, pages.length);
  assert.equal(new Set(MODULES.map(m => m.path)).size, MODULES.length);
});

test('heading ids: sections, subsections, errata and slugs', needsDeps, () => {
  const { headingId, slug } = md;
  assert.equal(headingId('1. Philosophy'), 's1');
  assert.equal(headingId('29.3 Production-readiness gates'), 's29-3');
  assert.equal(headingId('E-040 [CRITICAL] — Property hooks on readonly'), 'e-040');
  assert.equal(headingId('How the modules fit together'), 'how-the-modules-fit-together');
  assert.ok(slug('a'.repeat(30) + ' ' + 'b'.repeat(40)).length <= 60);
});

test('every section from §1 to §33 has exactly one anchor, and every detailed erratum one', needsDeps, () => {
  const refs = siteRefs(sources);
  for (let n = 1; n <= 33; n++) assert.ok(refs.sections.has(String(n)), `§${n}`);
  assert.equal(refs.sections.get('8.2'), '/type-system/#s8-2');
  assert.equal(refs.sections.get('29.3'), '/process-and-governance/#s29-3');
  for (let n = 23; n <= 47; n++) assert.ok(refs.errata.has(`E-0${n}`), `E-0${n}`);
});

test('references become links outside code and headings; raw HTML stays text', needsDeps, () => {
  const { escape, linkRefs, renderModule } = md;
  const refs = siteRefs(sources);
  assert.equal(linkRefs('see §8.2 and §23.6', refs), 'see <a href="/type-system/#s8-2">§8.2</a> and <a href="/security/#s23">§23.6</a>');
  assert.equal(linkRefs('E-040, E-012 and E-099', refs), '<a href="/changelog-and-errata/#e-040">E-040</a>, <a href="/changelog-and-errata/#carried-forward">E-012</a> and E-099');
  const rendered = renderModule('# T\n\n## 1. A\n\nA <State> and `§4` and §4 and `01-Foundations.md`.\n\n### 1.1 B §4\n', { refs, ui: { tableRegion: 'Table' } });
  const html = rendered.sections[0].blocks.join('');
  assert.match(html, /A &lt;State&gt; and <code>§4<\/code> and <a href="\/foundations\/#s4">§4<\/a> and <a href="\/foundations\/"><code>01-Foundations\.md<\/code><\/a>\./);
  assert.match(html, /<h3 id="s1-1">1\.1 B §4<\/h3>/);
  assert.equal(escape('<a href="x">'), '&lt;a href=&quot;x&quot;&gt;');
});

test('every module renders all its headings, tables and code blocks', needsDeps, () => {
  const { parse, renderModule } = md;
  const refs = siteRefs(sources);
  for (const m of MODULES) {
    const tree = parse(sources[m.file]);
    const rendered = renderModule(sources[m.file], { refs, ui: { tableRegion: 'Table' } });
    const html = [rendered.intro, ...rendered.sections.flatMap(s => s.blocks), rendered.colophon].join('\n');
    const h2 = tree.children.filter(n => n.type === 'heading' && n.depth === 2).length;
    const h3 = tree.children.filter(n => n.type === 'heading' && n.depth === 3).length;
    // Tables and code blocks also appear inside list items (4.8.1 nests a table in the E-092 item of 05-Aesthetics.md).
    const nested = (node, type) => (node.type === type ? 1 : 0) + (node.children ?? []).reduce((sum, child) => sum + nested(child, type), 0);
    assert.equal(rendered.sections.length, h2, m.file);
    assert.equal((html.match(/<h3 /g) ?? []).length, h3, m.file);
    assert.equal((html.match(/<table /g) ?? []).length, nested(tree, 'table'), m.file);
    assert.equal((html.match(/<pre>/g) ?? []).length, nested(tree, 'code'), m.file);
    assert.ok(rendered.colophon.includes('V' + VERSION), `${m.file}: colophon`);
  }
});

// ---------- the built site ----------
let out;
before(() => {
  if (!hasDeps) return;
  out = mkdtempSync(join(tmpdir(), 'kc-spec-'));
  execFileSync(process.execPath, ['spec/build.mjs', out], { cwd: repo, env: { ...process.env, KC_SITE: 'spec' }, stdio: 'pipe' });
});
after(() => out && rmSync(out, { recursive: true, force: true }));

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* htmlFiles(p);
    else if (name.endsWith('.html')) yield p;
  }
}
const ALLOWED = new Set(['html', 'head', 'meta', 'title', 'link', 'script', 'body', 'a', 'header', 'div', 'picture', 'source', 'img', 'nav', 'ul', 'ol', 'li', 'main', 'p', 'h1', 'h2', 'h3', 'h4', 'span', 'dl', 'dt', 'dd', 'article', 'section', 'blockquote', 'strong', 'em', 'code', 'pre', 'table', 'caption', 'thead', 'tbody', 'tr', 'th', 'td', 'footer', 'small', 'figure', 'figcaption', 'br', 'del']);

test('built pages: no script but JSON-LD, no inline style, one H1, unique ids, only known elements', needsDeps, () => {
  for (const file of htmlFiles(out)) {
    const html = readFileSync(file, 'utf8');
    const scripts = html.match(/<script\b[^>]*>/gi) ?? [];
    assert.ok(scripts.every(s => s === '<script type="application/ld+json">'), file);
    assert.ok(!/\sstyle=/i.test(html), `${file}: style attribute`);
    assert.ok(!/\son[a-z]+=/i.test(html), `${file}: event handler`);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, file);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], `${file}: duplicate ids`);
    for (const m of html.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)\b/g)) assert.ok(ALLOWED.has(m[1].toLowerCase()) || m[1] === '!doctype', `${file}: <${m[1]}>`);
  }
});

test('every link inside the site lands on a page and an anchor that exist', needsDeps, () => {
  const idsOf = new Map();
  const pageFor = path => join(out, path.endsWith('/') ? path + 'index.html' : path);
  const ids = path => {
    if (!idsOf.has(path)) idsOf.set(path, new Set([...readFileSync(pageFor(path), 'utf8').matchAll(/\sid="([^"]+)"/g)].map(m => m[1])));
    return idsOf.get(path);
  };
  let checked = 0;
  for (const file of htmlFiles(out)) {
    const here = '/' + file.slice(out.length + 1).replace(/index\.html$/, '');
    const html = readFileSync(file, 'utf8');
    const body = html.slice(html.indexOf('<body'));
    for (const [, href] of body.matchAll(/\shref="([^"]+)"/g)) {
      if (/^https?:/.test(href)) continue;
      const [path, hash] = href.startsWith('#') ? [here, href.slice(1)] : href.split('#');
      assert.ok(existsSync(pageFor(path)), `${here}: ${href} (no page)`);
      if (hash && pageFor(path).endsWith('.html')) assert.ok(ids(path).has(hash), `${here}: ${href} (no anchor)`);
      checked++;
    }
  }
  assert.ok(checked > 500, `${checked} links checked`);
});

test('the Markdown twin of each module opens with the H1 and holds the module verbatim', needsDeps, () => {
  for (const m of MODULES) {
    const md = readFileSync(join(out, m.path.slice(1), 'index.html.md'), 'utf8');
    assert.equal(md.split('\n')[0], `# ${m.h1}`);
    assert.ok(md.includes(sources[m.file].replace(/^# .*\n+/, '').trim()), m.file);
  }
  const full = readFileSync(join(out, 'llms-full.txt'), 'utf8');
  for (const m of MODULES) assert.ok(full.includes(sources[m.file].replace(/^# .*\n+/, '').trim()), `llms-full: ${m.file}`);
});

test('KC_SITE=spec switches the shared identity to the subdomain', () => {
  const run = env => execFileSync(process.execPath, ['--input-type=module', '-e', "const i = await import('./site-identity.mjs'); console.log(JSON.stringify([i.SITE_ID, i.SITE_URL, i.ORGANIZATION.url, i.LLMS_TITLE, i.HELP_LINKS.accessibility[0]]))"], { cwd: repo, env: { ...process.env, ...env }, encoding: 'utf8' });
  assert.deepEqual(JSON.parse(run({ KC_SITE: 'spec' })), ['spec', 'https://spec.kariricode.org', 'https://kariricode.org/', 'KaririCode Specification', 'https://kariricode.org/accessibility/']);
});

test('the status and the date come from the pinned manifest and its signed tag, in both languages', () => {
  const status = effectiveStatus(SOURCE.status, RELEASE);
  const expected = { 'release-candidate': ['Release candidate', 'Versão candidata'], final: ['Final release', 'Versão final'] }[status];
  assert.ok(expected, 'a status the site can name: ' + status);
  assert.deepEqual([STATUS.en, STATUS['pt-BR']], expected);
  const date = RELEASE?.date ?? SOURCE.released;
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(OVERVIEW.eyebrow.endsWith(STATUS.en) && OVERVIEW_PT.eyebrow.endsWith(STATUS['pt-BR']));
  assert.deepEqual(OVERVIEW.facts.find(([label]) => label === 'Status'), ['Status', STATUS.en]);
  assert.deepEqual(OVERVIEW.facts.find(([label]) => label === 'Date'), ['Date', RELEASED.en.month]);
  assert.deepEqual(OVERVIEW_PT.facts.find(([label]) => label === 'Data'), ['Data', RELEASED['pt-BR'].month]);
  assert.match(RELEASED.en.day, new RegExp('^' + Number(date.slice(8)) + ' [A-Z][a-z]+ ' + date.slice(0, 4) + '$'));
});

test('a release candidate pinned through its verified, signed tag is the release', () => {
  assert.equal(effectiveStatus('release-candidate', null), 'release-candidate');
  assert.equal(effectiveStatus('release-candidate', { tag: 'v4.5.0', date: '2026-12-11' }), 'final');
  assert.equal(effectiveStatus('final', null), 'final');
  if (!RELEASE) return;
  assert.equal(RELEASE.tag, 'v' + VERSION, 'the tag names the version of the pinned manifest');
  assert.match(RELEASE.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(OVERVIEW.facts.some(([label, value]) => label === 'Tag' && value.includes('`' + RELEASE.tag + '`') && value.endsWith('signed by the author')));
  assert.ok(OVERVIEW_PT.facts.some(([label, value]) => label === 'Tag' && value.includes('`' + RELEASE.tag + '`') && value.endsWith('assinada pelo autor')));
  assert.ok(OVERVIEW.about.blocks[0].p.includes('the signed tag `' + RELEASE.tag + '`'));
});
