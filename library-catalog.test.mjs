import {test} from 'node:test';
import assert from 'node:assert/strict';
import {categories, libraryEntries, matches} from './library-catalog.mjs';
import {translationOf} from './site-identity.mjs';

test('catalog rows are distinct public package identities with known categories', () => {
  const entries = libraryEntries('en', []);
  assert.ok(entries.length >= 50);
  assert.equal(new Set(entries.map(item => item.name)).size, entries.length);
  for (const item of entries) {
    assert.match(item.name, /^kariricode\/[a-z0-9-]+$/);
    assert.ok(Object.hasOwn(categories, item.group));
    assert.match(item.source, /^https:\/\/github\.com\/KaririCode-PHP\/[a-z0-9-]+$/);
    assert.equal(item.documentation, null);
  }
  assert.ok(!entries.some(item => ['query','validation','container','autoload'].includes(item.repo)));
});

test('task search works in both languages and keeps reference admission independent', () => {
  for (const locale of ['en','pt-BR']) {
    const rows = libraryEntries(locale, [{package:'kariricode/parser', overview:'/components/parser/'}]);
    assert.deepEqual(rows.filter(item => matches(item.index, ' CPF ')).map(item => item.repo), ['sanitizer','validator']);
    assert.equal(rows.find(item => item.repo === 'validator').documentation, null);
    assert.equal(rows.find(item => item.repo === 'parser').documentation, '/components/parser/');
    assert.ok(rows.find(item => item.repo === 'queue' && matches(item.index, 'FÍLA')));
    assert.equal(rows.find(item => item.repo === 'queue').packagist, null);
  }
  assert.equal(translationOf('/libraries/').path, '/pt-br/bibliotecas/');
  assert.equal(translationOf('/pt-br/bibliotecas/').path, '/libraries/');
});
