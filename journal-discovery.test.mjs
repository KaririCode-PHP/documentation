import assert from 'node:assert/strict';
import test from 'node:test';
import { articleMetadata, journalHighlights, journalJourneys, journalIntroduction } from './journal-discovery.mjs';

const entries = [
  {key:'a', journey:{id:'receipt', title:'Receipt', order:2}},
  {key:'b', journey:{id:'sensor', title:'Sensor', order:1}, featured:false},
  {key:'c', journey:{id:'receipt', title:'Receipt', order:1}},
  {key:'d', journey:{id:'editor', title:'Editor', order:1}, featured:true},
  {key:'e', journey:{id:'receipt', title:'Receipt', order:3}, featured:true},
];
test('the homepage preserves order within featured and fallback articles and displays at most three', () => {
  assert.deepEqual(journalHighlights(entries).map(({key}) => key), ['d','e','a']);
  assert.deepEqual(journalHighlights(entries.slice(0,2)), entries.slice(0,2));
  assert.deepEqual(journalHighlights(entries.map(entry=>({...entry,featured:true}))).map(({key})=>key), ['a','b','c']);
});
test('the index keeps the episodes of a journey together and in reading order', () => {
  assert.deepEqual(journalJourneys(entries), [
    {title:'Receipt', episodes:[entries[2],entries[0],entries[4]]},
    {title:'Sensor', episodes:[entries[1]]},
    {title:'Editor', episodes:[entries[3]]},
  ]);
});

test('both landing introductions satisfy the publication description and lead rules', () => {
  for (const pt of [false, true]) {
    const intro = journalIntroduction(pt);
    assert.ok(intro.length >= 120 && intro.length <= 155);
    assert.ok(intro.split(/\s+/).length >= 20);
  }
});

test('an article has its own title and the trail that leads to it', () => {
  const article = {locale:'pt-BR', url:'/pt-br/journal/checkout/', title:'O pagamento confirmou, mas a resposta se perdeu', deck:'Resumo do artigo.'};
  assert.deepEqual(articleMetadata([article], article.url), {
    heading: article.title, title: article.title + ' | KaririCode', description: article.deck, lang: 'pt-BR', type: 'article',
    crumbs: [{name:'Início', path:'/pt-br/'}, {name:'Journal', path:'/pt-br/journal/'}, {name:article.title, path:article.url}],
  });
  assert.equal(articleMetadata([{...article, locale:'en', url:'/journal/checkout/'}], '/journal/checkout/').crumbs[1].path, '/journal/');
  assert.equal(articleMetadata([article], '/pt-br/journal/bookshop/'), null);
});
