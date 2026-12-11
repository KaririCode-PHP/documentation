import test from 'node:test';
import assert from 'node:assert/strict';
import { code, commentLines, exampleMarkdown, extractSections, inferLanguage, inlineExample, labelFences, linkProse, parseDocblock, parseTag, rewriteDescription, splitDocblock } from './docblock.mjs';

const doc = lines => '/**\n' + lines.map(l => (l ? ' * ' + l : ' *')).join('\n') + '\n */';

test('the comment frame goes and the indentation of code stays', () => {
  assert.deepEqual(commentLines('/** Seconds until the same request can succeed. */'), ['Seconds until the same request can succeed.']);
  assert.deepEqual(commentLines(doc(['Summary.', '', '    $x = 1;'])), ['Summary.', '', '    $x = 1;']);
  assert.deepEqual(commentLines(null), []);
});

test('tags start at the first line that opens with a tag, outside fences', () => {
  const { description, tags } = splitDocblock(['Text.', '```php', '@not-a-tag', '```', '@param int $a the first', '  continued', '@api']);
  assert.deepEqual(description, ['Text.', '```php', '@not-a-tag', '```']);
  assert.deepEqual(tags, [{ name: 'param', raw: 'int $a the first\n  continued' }, { name: 'api', raw: '' }]);
});

test('labelled paragraphs come apart from the description, also on consecutive lines', () => {
  const lines = commentLines(doc([
    'Bounded may-escape graph.', '',
    'Preconditions: regions are initially local; edges are', 'never retracted.',
    'Thread-safety: immutable.',
    'Example: function accepts($x): bool { return \\is_int($x); }',
    'References: ADR-001.', '',
    'Closing paragraph.',
  ]));
  const { text, sections } = extractSections(lines);
  assert.deepEqual(sections.map(s => s.label), ['Preconditions', 'Thread-safety', 'Example', 'References']);
  assert.deepEqual(sections[0].lines, ['regions are initially local; edges are', 'never retracted.']);
  assert.equal(text.join('\n').replace(/\n{3,}/g, '\n\n').trim(), 'Bounded may-escape graph.\n\nClosing paragraph.');
});

test('an example section keeps its indented code after a blank line', () => {
  const { sections } = extractSections(commentLines(doc(['Example:', '', '    $a = new Foo();', '', '    $a->run();', '', 'References: none.'])));
  assert.equal(sections[0].label, 'Example');
  assert.equal(exampleMarkdown(sections[0].lines), '```php\n$a = new Foo();\n\n$a->run();\n```');
  assert.equal(sections[1].label, 'References');
});

test('tags are read with their types, including generic and multi-line ones', () => {
  assert.deepEqual(parseTag({ name: 'param', raw: 'class-string<T> $type the class' }), { name: 'param', type: 'class-string<T>', variable: '$type', description: 'the class' });
  assert.deepEqual(parseTag({ name: 'param', raw: '(Closure(): bool)|null $probe Defaults to the host\n   check' }), { name: 'param', type: '(Closure(): bool)|null', variable: '$probe', description: 'Defaults to the host check' });
  assert.deepEqual(parseTag({ name: 'param', raw: '$value untyped' }), { name: 'param', variable: '$value', type: null, description: 'untyped' });
  assert.deepEqual(parseTag({ name: 'return', raw: 'array{\n    isValid: bool,\n    errors: list<string>\n} the result' }), { name: 'return', type: 'array{isValid: bool, errors: list<string>}', description: 'the result' });
  assert.deepEqual(parseTag({ name: 'template', raw: 'T of object' }), { name: 'template', parameter: 'T', bound: 'object', variance: null, description: '' });
  assert.deepEqual(parseTag({ name: 'deprecated', raw: '2.0 use Bar' }), { name: 'deprecated', version: '2.0', description: 'use Bar' });
  const parsed = parseDocblock(doc(['Summary.', '', '@api', '@since 1.2.0', '@phpstan-impure', '@extends Base<int>', '@see https://example.org/x']));
  assert.equal(parsed.text, 'Summary.');
  assert.ok(parsed.api && parsed.impure);
  assert.equal(parsed.since.version, '1.2.0');
  assert.deepEqual(parsed.types, ['@extends Base<int>']);
  assert.equal(parsed.see[0].target, 'https://example.org/x');
});

test('the language of a block comes from the code, else from the context', () => {
  assert.equal(inferLanguage("'id' => $id", 'php'), 'php');
  assert.equal(inferLanguage('kcode run infection --threads=max', 'php'), 'bash');
  assert.equal(inferLanguage('<p>Hello</p>', 'php'), 'html');
  assert.equal(inferLanguage('{"a": 1}', 'php'), 'json');
  assert.equal(inferLanguage('a ──▶ b', 'php'), 'text');
  assert.equal(inferLanguage('a ──▶ b'), null);
});

test('an example on the label line becomes code, code and prose, or prose', () => {
  assert.equal(inlineExample('EscapeState::empty()->expose(PointsToSet::region($region)).'), '```php\nEscapeState::empty()->expose(PointsToSet::region($region))\n```');
  assert.equal(inlineExample('new Account(1) initializes a private integer property.'), '`new Account(1)` initializes a private integer property.');
  assert.equal(inlineExample('is_int($x) && $x !== null on the true edge.'), '`is_int($x) && $x !== null` on the true edge.');
  assert.equal(inlineExample('resolve an inherited property to its declaring class.'), 'Resolve an inherited property to its declaring class.');
  assert.equal(inlineExample('alias P for Vendor\\Package.'), 'Alias P for Vendor\\Package.');
  assert.equal(inlineExample('`final class Gone extends \\Exception implements NotFound {}`; the HTTP edge answers 404.'), '```php\nfinal class Gone extends \\Exception implements NotFound {}\n```\n\nThe HTTP edge answers 404.');
  assert.equal(inlineExample('`kcode exec php -m`, `kcode exec composer update`.'), '`kcode exec php -m`, `kcode exec composer update`.');
});

test('descriptions keep their Markdown and render as written', () => {
  const markdown = rewriteDescription([
    'Summary.', '', 'Contents', '========', '', ' 1. Overview      2. Concepts', '',
    '1. Overview', '===========', '', 'Runs:', '', '    kcode run infection', '',
    '2. Concepts', '===========', '',
    'Stage        One position in the pipeline,', '             counted from zero.', 'State        The value travelling through it.', '',
    '```php', '$kept = true;', '```', '', '```', 'Foo::bar($x);', '```',
  ].join('\n'), { base: 2 });
  assert.doesNotMatch(markdown, /Contents|2\. Concepts {2}/);
  assert.match(markdown, /^## 1\. Overview$/m);
  assert.match(markdown, /^## 2\. Concepts$/m);
  assert.match(markdown, /```bash\nkcode run infection\n```/);
  assert.match(markdown, /^- \*\*Stage\*\*: One position in the pipeline, counted from zero\.\n- \*\*State\*\*: The value travelling through it\.$/m);
  assert.match(markdown, /```php\n\$kept = true;\n```/);
  assert.match(markdown, /```php\nFoo::bar\(\$x\);\n```/);
  assert.match(rewriteDescription('# Deep\n\ntext', { base: 4 }), /^#### Deep$/m);
});

test('links come from inline tags and record numbers, never from code', () => {
  const resolve = target => (target === 'Foo' ? '/components/a/b/v1/api/' + 'f'.repeat(64) + '/' : null);
  const record = (kind, number) => (kind === 'ADR' && number === 1 ? '/components/a/b/v1/documents/' + 'a'.repeat(64) + '/' : null);
  const out = linkProse('See {@see Foo} and {@see Bar}, ADR-001 and ADR-002.\n\n`ADR-001` stays code.\n\n```php\n// ADR-001 {@see Foo}\n```', { resolve, record });
  assert.match(out, /\[`Foo`\]\(\/components\/a\/b\/v1\/api\/f{64}\/\) and `Bar`/);
  assert.match(out, /\[ADR-001\]\(\/components\/a\/b\/v1\/documents\/a{64}\/\) and ADR-002\./);
  assert.match(out, /^`ADR-001` stays code\.$/m);
  assert.match(out, /^\/\/ ADR-001 \{@see Foo\}$/m);
  assert.match(linkProse('{@link https://example.org/a docs}'), /^\[docs\]\(https:\/\/example\.org\/a\)$/);
});

test('unlabelled PHP fences of documents are labelled; diagrams are not', () => {
  assert.equal(labelFences('```\nProjectLocator::locate(string $start): string\n```'), '```php\nProjectLocator::locate(string $start): string\n```');
  assert.equal(labelFences('```\nargv → match command\n```'), '```\nargv → match command\n```');
  assert.equal(labelFences('```bash\n$ kcode test\n```'), '```bash\n$ kcode test\n```');
});

test('inline code holds a type on one line, also one with backticks', () => {
  assert.equal(code('int|string'), '`int|string`');
  assert.equal(code('array{\n  a: int\n}'), '`array{ a: int }`');
  assert.equal(code('a`b'), '``a`b``');
});
