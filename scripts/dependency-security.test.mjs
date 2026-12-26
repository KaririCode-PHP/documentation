import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFragment } from 'parse5';
import { svgoOptimizer } from 'astro/config';

// Exercise the exact Astro -> SVGO -> css-select custom XAST adapter, not
// the default domutils adapter. The security override crosses a major version.
const svg = '<svg xmlns="http://www.w3.org/2000/svg"><g id="outer"><rect id="a" fill="red"/><circle id="b" fill="red"/><g id="inner"><rect id="c" fill="red"/></g><rect id="d" fill="red"/></g></svg>';
const cases = [
  ['#outer > rect', ['a', 'd']],
  ['#outer rect', ['a', 'c', 'd']],
  ['rect + circle', ['b']],
  ['circle ~ rect', ['d']],
  ['#outer > :nth-child(2)', ['b']],
  ['rect:not(#d)', ['a', 'c']],
  ['[fill="red"]', ['a', 'b', 'c', 'd']],
  ['g#inner > rect', ['c']],
  ['#missing', []],
];

test('Astro SVG optimizer preserves selection semantics', async () => {
  for (const [selector, removed] of cases) {
    const optimized = await svgoOptimizer({
      plugins: [{name: 'removeAttributesBySelector', params: {selector, attributes: 'fill'}}],
    }).optimize(svg, 'fixture.svg');
    for (const id of ['a', 'b', 'c', 'd']) {
      const tag = optimized.match(new RegExp('<(?:rect|circle) id="' + id + '"[^>]*>'))?.[0];
      assert.ok(tag, selector + ': missing ' + id);
      assert.equal(tag.includes('fill="red"'), !removed.includes(id), selector + ': ' + id);
    }
  }
});

test('HTML parser retains supplementary Unicode and normalizes invalid characters', () => {
  const fragment = parseFragment('<p>𝛑 &amp; 😀</p><span>\0x</span>');
  assert.equal(fragment.childNodes[0].childNodes[0].value, '𝛑 & 😀');
  assert.equal(fragment.childNodes[1].childNodes[0].value, 'x');
});
