// Unit checks of the ARFA site: text limits, the two languages in step, the
// renderer's escaping and the policy promises (no script, no inline style).
// The structural gates (scripts/seo-gate.mjs, scripts/a11y-static.mjs) run on the
// built tree with KC_SITE=arfa; see `npm run arfa:gate`.
import { execFileSync } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FORBIDDEN_CLAIMS, LIMITS, words } from '../site-identity.mjs';
import en from './content.en.mjs';
import pt from './content.pt-br.mjs';
import { htmlPage, inline, markdown, plain } from './render.mjs';
import { arfaSummary } from './summary.mjs';
import { ARFA_LEVELS } from '../conformance.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const assets = { css: '/assets/arfa.css', logoDark: '/d.avif', logoLight: '/l.avif' };
const shape = page => page.sections.map(s => s.blocks.map(b => Object.keys(b)[0]).join(','));

for (const page of [en, pt]) {
  test(`${page.lang}: title, description, H1 and lead inside the search limits`, () => {
    assert.ok(page.title.length >= LIMITS.title[0] && page.title.length <= LIMITS.title[1], page.title);
    assert.ok(page.description.length >= LIMITS.description[0] && page.description.length <= LIMITS.description[1], `${page.description.length}`);
    assert.ok(page.h1.length <= LIMITS.h1[1]);
    const n = words(page.lede);
    assert.ok(n >= LIMITS.leadWords[0] && n <= LIMITS.leadWords[1], `${n} words`);
    for (const text of [page.title, page.description, page.lede]) assert.ok(!/—/.test(text), 'no em dash');
  });

  test(`${page.lang}: no absolute claim in the page's own copy`, () => {
    const copy = [page.title, page.description, page.h1, page.lede, page.eyebrow].join(' · ');
    for (const [rule, re] of FORBIDDEN_CLAIMS) assert.ok(!re.test(copy), rule);
  });

  test(`${page.lang}: the HTML runs no script and carries no inline style`, () => {
    const html = htmlPage({ ...page, assets }, { head: [] });
    assert.ok(!/<script\b/i.test(html), 'no script element');
    assert.ok(!/\sstyle=/i.test(html), 'no style attribute');
    assert.ok(!/\son[a-z]+=/i.test(html), 'no event handler attribute');
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, 'one H1');
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'unique ids');
    for (const s of page.sections) assert.ok(html.includes(`href="#${s.id}"`), `contents link to #${s.id}`);
  });

  test(`${page.lang}: the Markdown twin opens with the H1 and keeps every section`, () => {
    const md = markdown(page, { canonical: 'https://arfa.kariricode.org' + page.path, other: 'https://arfa.kariricode.org/' });
    assert.equal(md.split('\n')[0], `# ${page.h1}`);
    for (const s of page.sections) assert.ok(md.includes(`\n## ${s.heading}\n`), s.heading);
  });
}

test('both languages have the same sections and blocks in the same order', () => {
  assert.deepEqual(shape(pt), shape(en));
  assert.equal(pt.facts.length, en.facts.length);
  const tables = page => page.sections.flatMap(s => s.blocks.filter(b => b.table).map(b => [b.table.head.length, b.table.rows.length]));
  assert.deepEqual(tables(pt), tables(en));
});

test('inline syntax: code, links and strong; everything else escaped', () => {
  assert.equal(inline('a <b> & `x<y>` [k](https://k.org) **s**'), 'a &lt;b&gt; &amp; <code>x&lt;y&gt;</code> <a href="https://k.org">k</a> <strong>s</strong>');
  assert.equal(plain('`P1` [ARFA](/) **x**'), 'P1 ARFA x');
});

test('KC_SITE=arfa switches the shared identity to the subdomain', () => {
  const read = env => execFileSync(process.execPath, ['--input-type=module', '-e', "const i = await import('./site-identity.mjs'); console.log(JSON.stringify([i.SITE_ID, i.SITE_URL, i.ORGANIZATION.url, i.LLMS_TITLE, i.HELP_LINKS.accessibility[0]]))"], { cwd: repo, env: { ...process.env, ...env }, encoding: 'utf8' });
  assert.deepEqual(JSON.parse(read({ KC_SITE: 'arfa' })), ['arfa', 'https://arfa.kariricode.org', 'https://kariricode.org/', 'KaririCode ARFA', 'https://kariricode.org/accessibility/']);
  assert.deepEqual(JSON.parse(read({ KC_SITE: '' })), ['portal', 'https://kariricode.org', 'https://kariricode.org/', 'KaririCode', '/accessibility/']);
});

test('the portal summary points at anchors that exist, in both languages', () => {
  for (const [locale, page] of [['en', en], ['pt-BR', pt]]) {
    const summary = arfaSummary(locale);
    const html = htmlPage({ ...page, assets }, { head: [] });
    const base = 'https://arfa.kariricode.org' + page.path;
    assert.equal(summary.version, '1.3');
    assert.equal(summary.url, base);
    assert.deepEqual(summary.principles.items.map(p => p.code), ['P1', 'P2', 'P3', 'P4', 'P5']);
    assert.equal(summary.architecture.layers.length, 5);
    for (const href of [summary.principles.href, summary.architecture.href, summary.conformance.href, summary.packages.href, ...summary.principles.items.map(p => p.href)]) {
      assert.ok(href.startsWith(base + '#'), href);
      assert.ok(html.includes(`id="${href.slice(base.length + 1)}"`), href);
    }
    // Level names come from the specification table and match the declarations' labels.
    assert.deepEqual(summary.conformance.levels.map(l => [l.level, l.name]), Object.entries(ARFA_LEVELS).map(([n, name]) => [Number(n), name]));
    assert.ok(summary.packages.items.length > 0);
    for (const item of summary.packages.items) assert.match(item.package, /^kariricode\/[a-z0-9-]+$/);
    const texts = JSON.stringify(summary);
    assert.ok(!/\]\((?!https:\/\/)/.test(texts), 'every link in the summary is absolute');
  }
});

test('the summary makes relative links absolute to the specification page', () => {
  const summary = arfaSummary('pt-BR');
  assert.equal(summary.principles.items[0].href, 'https://arfa.kariricode.org/pt-br/#p1');
  assert.equal(arfaSummary('en').conformance.href, 'https://arfa.kariricode.org/#conformance');
});

test('the facts, principles and levels of both pages match the pinned ARFA text', async () => {
  const { loadSpecification } = await import('../scripts/specification.mjs');
  const { arfa } = loadSpecification();
  for (const page of [en, pt]) {
    const text = JSON.stringify(page);
    assert.ok(page.facts[0][1].startsWith(arfa.version + ','), `${page.lang}: version ${arfa.version}`);
    const names = [...text.matchAll(/"code":"(P\d)","name":"([^"]+)"/g)].map(m => ({ id: m[1], name: m[2] }));
    if (page.lang === 'en') assert.deepEqual(names, arfa.principles);
    for (const level of arfa.levels) assert.ok(text.includes(`${level.level}, ${level.name}`), `${page.lang}: level ${level.level} ${level.name}`);
  }
});
