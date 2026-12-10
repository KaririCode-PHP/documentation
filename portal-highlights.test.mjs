import test from 'node:test';
import assert from 'node:assert/strict';
import { plain, firstSentence, sections, markdownTitle, markdownSummary, docSummary, docExample, decisionMeta, readingMinutes, commentLines, componentIndex, projectHighlights } from './portal-highlights.mjs';

const route = (pkg, extra) => ({ package: pkg, version: 'a'.repeat(40), path: '/components/' + pkg + '/' + (extra.source ?? extra.name ?? 'x') + '/', kind: 'document', source: null, line: null, locale: null, ...extra });
const md = (pkg, source, text, kind = 'document') => ({ route: route(pkg, { source, kind }), content: { format: 'markdown', text } });
const decl = (pkg, name, phpDoc, methods = []) => ({ route: route(pkg, { kind: 'api-candidate', source: 'src/' + name.split('\\').pop() + '.php', line: 10, name }), content: { format: 'api-reference', name, kind: 'interface', phpDoc, methods } });

test('markdown helpers ignore code fences, badges and navigation lines', () => {
  assert.equal(plain('**Bold** `code` [link](x) _em_'), 'Bold code link em');
  assert.equal(firstSentence('Use e.g. this one. Then that.'), 'Use e.g. this one.');
  assert.equal(firstSentence('boot() runs first. Then boot.'), 'boot() runs first.');
  const text = '# Title\n\n[Handbook](README.md)\n\n```bash\n# not a heading\n```\n\nFirst sentence here. Second.\n\n## Usage\n\nBody.';
  assert.deepEqual(sections(text).map(s => s.title), [null, 'Title', 'Usage']);
  assert.equal(markdownTitle(text), 'Title');
  assert.equal(markdownSummary(text), 'First sentence here.');
  assert.equal(readingMinutes('word '.repeat(450)), 2);
  assert.equal(commentLines('one two three', 6), '# one\n# two\n# three');
});

test('phpDoc summary and example come only from the declaration documentation', () => {
  const doc = '/**\n * Boots the application. More text.\n *\n * Example:\n *\n *     $app = Application::create();\n *     $app->boot();\n *\n * References: ADR-001.\n */';
  assert.equal(docSummary(doc), 'Boots the application.');
  assert.equal(docExample(doc), '$app = Application::create();\n$app->boot();');
  assert.equal(docExample('/** No example here. */'), null);
});

test('decision metadata requires an ISO date in the header', () => {
  const text = '# ADR-002: Release\n\n- **Status:** Accepted; amended later\n- **Date:** 2026-09-30\n- **Component:** kariricode/contract 2.9.0\n\n## Context\n\nThe date is in the header.';
  assert.deepEqual(decisionMeta(text), { date: '2026-09-30', status: 'Accepted', version: '2.9.0' });
  assert.equal(decisionMeta('# ADR\n\n## Context\n\nDate: 2026-01-01 appears too late.').date, null);
});

test('component index derives the namespace and keeps the curated primary declaration when admitted', () => {
  const pages = [decl('kariricode/contract', 'KaririCode\\Contract\\DI\\BindableContainer', ''), decl('kariricode/contract', 'KaririCode\\Contract\\Log\\Logger', '')];
  const index = componentIndex('kariricode/contract', pages, { nodes: [{ name: 'KaririCode\\Contract\\Log\\Logger', incoming: 9 }] });
  assert.equal(index.namespace, 'KaririCode\\Contract');
  assert.equal(index.primaryApi, 'KaririCode\\Contract\\DI\\BindableContainer');
  assert.equal(componentIndex('acme/demo', pages.map(p => ({ ...p, route: { ...p.route, package: 'acme/demo' } })), { nodes: [{ name: 'KaririCode\\Contract\\Log\\Logger', incoming: 9 }] }).primaryApi, 'KaririCode\\Contract\\Log\\Logger');
  assert.deepEqual(componentIndex('acme/empty', [], null), { namespace: null, primaryApi: null, primaryApiRoute: null });
});

test('highlights are projected from admitted pages and stay empty without them', () => {
  const example = name => `/**\n * ${name} summary.\n *\n * Example:\n *\n *     $x->run();\n */`;
  const pages = [
    decl('kariricode/framework', 'KaririCode\\Framework\\Application\\Application', example('Application'), [{ name: 'run', signature: 'function run(): void' }]),
    decl('kariricode/framework', 'KaririCode\\Framework\\Http\\HttpKernel', example('Kernel'), [{ name: 'run', signature: 'function run(): void' }]),
    decl('kariricode/contract', 'KaririCode\\Contract\\DI\\BindableContainer', example('Container'), [{ name: 'run', signature: 'function run(): void' }]),
    md('kariricode/framework', 'README.md', '# KaririCode Framework\n\nThe kernel.\n\n## Requirements\n\n- PHP ^8.4\n\n## Installation\n\n```bash\ncomposer require kariricode/framework\n```\n\nThen a container.\n\n## Usage\n\nUse it.\n\n## License\n\n[MIT](LICENSE)', 'overview'),
    md('kariricode/devkit', 'README.md', '# Devkit\n\nTooling.\n\n## Requirements\n\nPHP 8.4+, Composer 2.x.\n\n## Installation\n\nVerify first:\n\n```bash\ncurl -fsSLo kcode.phar https://example.invalid/kcode.phar\n```\n\n## Usage\n\n```bash\nkcode up\nkcode --docker quality\n```', 'overview'),
    md('kariricode/contract', 'docs/adr/ADR-001.md', '# ADR-001: Scope\n\n- **Status:** Accepted\n- **Date:** 2026-09-30\n- **Component:** kariricode/contract 2.9.0\n\n## Context\n\nWhy it matters.\n\n## Decision\n\nWhat we do.', 'decision'),
    md('kariricode/contract', 'docs/adr/ADR-000.md', '# ADR-000: Undated\n\n## Context\n\nNo date.', 'decision'),
  ];
  const h = projectHighlights(pages);
  assert.deepEqual(h.api.map(a => a.short), ['Application', 'BindableContainer', 'HttpKernel']);
  assert.equal(h.api[0].member, 'run');
  assert.equal(h.api[0].example, '$x->run();');
  assert.deepEqual(h.decisions.map(d => [d.title, d.version, d.items.map(i => i.label)]), [['ADR-001: Scope', '2.9.0', ['Context', 'Decision']]]);
  assert.equal(h.guides[0].title, 'KaririCode Framework');
  assert.deepEqual(h.install.tabs.map(t => t.id), ['composer', 'docker', 'phar']);
  assert.equal(h.install.tabs[0].code, 'composer require kariricode/framework\n\n# Then a container.');
  assert.ok(h.install.tabs[2].code.startsWith('# Verify first:\n\ncurl'));
  assert.deepEqual([h.install.php, h.install.composer, h.install.license], ['8.4', '2.x', 'MIT']);
  assert.deepEqual(projectHighlights([]), { api: [], guides: [], decisions: [], install: null });
});
