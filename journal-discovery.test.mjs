import assert from 'node:assert/strict';
import test from 'node:test';
import { journalHighlights, journalGroups, journalIntroduction } from './journal-discovery.mjs';

const entries = [
  {key:'a', category:'Commerce'},
  {key:'b', category:'IoT', featured:false},
  {key:'c', category:'Commerce'},
  {key:'d', category:'SaaS', featured:true},
  {key:'e', category:'IoT', featured:true},
];
test('the homepage preserves order within featured and fallback articles and displays at most three', () => {
  assert.deepEqual(journalHighlights(entries).map(({key}) => key), ['d','e','a']);
  assert.deepEqual(journalHighlights(entries.slice(0,2)), entries.slice(0,2));
  assert.deepEqual(journalHighlights(entries.map(entry=>({...entry,featured:true}))).map(({key})=>key), ['a','b','c']);
});
test('the index collects every article under its existing category in catalog order', () => {
  assert.deepEqual(journalGroups(entries), [
    {category:'Commerce', articles:[entries[0],entries[2]]},
    {category:'IoT', articles:[entries[1],entries[4]]},
    {category:'SaaS', articles:[entries[3]]},
  ]);
});

test('both landing introductions satisfy the publication description and lead rules', () => {
  for (const pt of [false, true]) {
    const intro = journalIntroduction(pt);
    assert.ok(intro.length >= 120 && intro.length <= 155);
    assert.ok(intro.split(/\s+/).length >= 20);
  }
});
