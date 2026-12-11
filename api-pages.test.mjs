import test from 'node:test';
import assert from 'node:assert/strict';
import { apiCatalog, apiIndexBody, apiReferenceBody, componentHomeBody, referencedBy, signatureOf } from './api-pages.mjs';

const prefix = '/components/kariricode/demo/v1.0.0/';
const hex = c => c.repeat(64);
const doc = lines => '/**\n' + lines.map(l => (l ? ' * ' + l : ' *')).join('\n') + '\n */';

function api(name, kind, phpDoc, methods = [], members = [], c = 'b') {
  const route = { path: prefix + 'api/' + hex(c) + '/', package: 'kariricode/demo', version: 'v1.0.0', kind, title: name, source: 'src/' + name.split('\\').pop() + '.php', line: 12 };
  return { route, content: { format: 'api-reference', name, kind: 'class', phpDoc, methods, members } };
}

function fixture() {
  const runner = api('KaririCode\\Demo\\Runner', 'api-explicit-api', doc([
    'Runs a pipeline of steps, one after another.', '',
    'It never retries; see {@see Step} for what one step may do.', '',
    'Preconditions: steps are immutable.',
    'Side effects: none.',
    'Example: $runner->run($input).',
    'References: ADR-001.', '',
    '@api', '@since 1.0.0',
  ]), [
    { name: '__construct', line: 20, status: 'candidate', signature: 'function __construct(\n        Step ...$steps,\n    )', phpDoc: null },
    { name: 'run', line: 30, status: 'candidate', signature: 'function run(mixed $input): mixed', phpDoc: doc(['Feeds the input through every step.', '', '@param mixed $input the value to process', '@return mixed the output of the last step', '@throws StepFailed when a step throws']) },
  ], [{ name: 'LIMIT', kind: 'constant', line: 14, status: 'candidate', signature: 'int', phpDoc: '/** Most steps a runner accepts. */' }]);
  const step = api('KaririCode\\Demo\\Step', 'api-candidate', doc(['One step of a runner; called by {@see Runner::run()}.']), [], [], 'c');
  const adrRoute = { path: prefix + 'documents/' + hex('a') + '/', package: 'kariricode/demo', version: 'v1.0.0', kind: 'decision', title: 'docs/adr/ADR-001-steps.md', source: 'docs/adr/ADR-001-steps.md' };
  const adr = { route: adrRoute, content: { format: 'markdown', text: '# ADR-001: Steps\n\nSteps run in the order the runner received them, and none is retried.' } };
  const home = { route: { path: prefix, package: 'kariricode/demo', version: 'v1.0.0', kind: 'overview', title: 'Demo' }, content: { format: 'navigation' } };
  const index = { route: { path: prefix + 'api/', package: 'kariricode/demo', version: 'v1.0.0', kind: 'api', title: 'API' }, content: { format: 'navigation' } };
  return { runner, step, adr, home, index, pages: [home, index, runner, step, adr] };
}

test('an API page shows the docblock as text, a contract, an example and linked references', () => {
  const { runner, pages } = fixture();
  const catalog = apiCatalog(pages);
  const body = apiReferenceBody(runner, catalog, { said: 'Runs a pipeline of steps, one after another.' });
  assert.doesNotMatch(body, /Runs a pipeline of steps/, 'the lead already says it');
  assert.match(body, /^It never retries; see \[`Step`\]\(\/components\/kariricode\/demo\/v1\.0\.0\/api\/c{64}\/\) for what one step may do\.$/m);
  assert.match(body, /^- \*\*Since:\*\* 1\.0\.0$/m);
  assert.match(body, /## Contract\n\n- \*\*Preconditions:\*\* Steps are immutable\.\n- \*\*Side effects:\*\* None\./);
  assert.match(body, /## Example\n\n```php\n\$runner->run\(\$input\)\n```/);
  assert.match(body, /## References\n\n\[ADR-001\]\(\/components\/kariricode\/demo\/v1\.0\.0\/documents\/a{64}\/\)\./);
  assert.match(body, /### \\_\\_construct\(\)\n\n```php\nfunction __construct\(\n {4}Step \.\.\.\$steps,\n\)\n```/);
  assert.match(body, /- \*\*Parameters:\*\*\n {2}- `\$input` \(`mixed`\): the value to process\n/);
  assert.match(body, /- \*\*Returns:\*\* `mixed`\. The output of the last step\./);
  assert.match(body, /- \*\*Throws:\*\* `StepFailed`\. When a step throws\./);
  assert.match(body, /Defined at `src\/Runner\.php:30`\./);
  assert.match(body, /## Constants\n\n- `LIMIT` \(`int`\): Most steps a runner accepts\.$/);
});

test('a link to a method lands on its heading anchor', () => {
  const { step, pages } = fixture();
  const body = apiReferenceBody(step, apiCatalog(pages));
  assert.match(body, /\[`Runner::run\(\)`\]\(\/components\/kariricode\/demo\/v1\.0\.0\/api\/b{64}\/#run\)/);
});

test('the API index groups declarations by namespace, declared API first', () => {
  const { pages, index } = fixture();
  const body = apiIndexBody(pages.filter(p => p !== index));
  assert.ok(body.indexOf('## Declared public API') < body.indexOf('## API candidates'));
  assert.match(body, /### KaririCode\\\\Demo\n\n- \[Runner\]\(\/components\/kariricode\/demo\/v1\.0\.0\/api\/b{64}\/\): Runs a pipeline of steps, one after another\./);
  assert.match(body, /- \[Step\]\(\/components\/kariricode\/demo\/v1\.0\.0\/api\/c{64}\/\): One step of a runner; called by Runner::run\(\)\./);
});

test('the component home says where to start and lists documents by kind', () => {
  const { pages, home, adr } = fixture();
  const meta = new Map([[adr.route.path, { heading: 'ADR-001: Steps' }]]);
  const body = componentHomeBody(pages.filter(p => p !== home), meta);
  assert.match(body, /## Start here\n\n- \[API reference\]\(\/components\/kariricode\/demo\/v1\.0\.0\/api\/\): 1 declared public API declaration and 1 candidate, by namespace\./);
  assert.match(body, /## Decision records\n\n- \[ADR-001: Steps\]\(\/components\/kariricode\/demo\/v1\.0\.0\/documents\/a{64}\/\): Steps run in the order the runner received them, and none is retried\./);
});

test('a decision record lists the declarations that cite it', () => {
  const { pages, adr } = fixture();
  const body = referencedBy(adr, apiCatalog(pages), new Map());
  assert.equal(body, '## Referenced by\n\n- [Runner](/components/kariricode/demo/v1.0.0/api/' + hex('b') + '/) (class `KaririCode\\Demo\\Runner`)');
});

test('a one-line signature stays as declared', () => {
  assert.equal(signatureOf('function run(): void'), 'function run(): void');
});

test('the component home lists guides by what they are for', () => {
  const { pages, home } = fixture();
  const guide = (source, c, text) => ({ route: { path: prefix + 'documents/' + hex(c) + '/', package: 'kariricode/demo', version: 'v1.0.0', kind: 'document', title: source, source }, content: { format: 'markdown', text } });
  const tutorial = guide('docs/tutorials/first-runner.md', 'd', '# Tutorial: your first runner\n\nIn this tutorial you build a runner of three steps and run it on a value.');
  const howTo = guide('docs/how-to/retry.md', 'e', '# How to retry a step\n\nWrap a step in a retrying step when it may fail for a moment and succeed again.');
  const explanation = guide('docs/explanation/order.md', 'f', '# Why steps run in order\n\nA runner keeps the order it was given, because each step may depend on the last.');
  const usage = guide('docs/usage.md', '1', '# Usage\n\nThe usage guide gathers the options of the runner and what each one changes.');
  const meta = new Map([[tutorial.route.path, { heading: 'Tutorial: your first runner' }], [howTo.route.path, { heading: 'How to retry a step' }], [explanation.route.path, { heading: 'Why steps run in order' }], [usage.route.path, { heading: 'Usage' }]]);
  const body = componentHomeBody([...pages.filter(p => p !== home), tutorial, howTo, explanation, usage], meta);
  const at = title => body.indexOf('## ' + title + '\n');
  assert.ok(at('Tutorials') > at('Start here') && at('How-to guides') > at('Tutorials') && at('Explanation') > at('How-to guides') && at('Guides') > at('Explanation') && at('Decision records') > at('Guides'));
  assert.match(body, /## Tutorials\n\n- \[Tutorial: your first runner\]\(\/components\/kariricode\/demo\/v1\.0\.0\/documents\/d{64}\/\): In this tutorial you build a runner of three steps and run it on a value\./);
  assert.match(body, /## How-to guides\n\n- \[How to retry a step\]/);
  assert.match(body, /## Explanation\n\n- \[Why steps run in order\]/);
  assert.match(body, /## Guides\n\n- \[Usage\]/);
});
