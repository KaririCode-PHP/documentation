import test from 'node:test';
import assert from 'node:assert/strict';
import { aiComponents, aiCommands, aiPageMetadata, aiReferences, aiStatus } from './ai-engineering.mjs';
import { portalPage } from './portal-pages.mjs';
import { LIMITS, translationOf } from './site-identity.mjs';

test('AI portfolio discloses design or review status and pins all component sources', () => {
  assert.deepEqual(aiComponents.map(c => c.repo), ['ai-platform','mcp','ai-agent','ai-knowledge']);
  assert.deepEqual(aiComponents.map(c => c.status), ['design','review','design','design']);
  for (const c of aiComponents) {
    assert.match(c.revision, /^[a-f0-9]{40}$/);
    assert.match(c.evidencePath, /^docs\/(?:quality|spec)\/[A-Za-z0-9.-]+\.md$/);
    assert.equal(c.source, `https://github.com/KaririCode-PHP/${c.repo}/blob/${c.revision}/${c.evidencePath}`);
    assert.equal(aiStatus[c.status].length,2);
    assert.ok(c.en.length > 80 && c.pt.length > 80);
  }
  assert.match(aiReferences.entry, new RegExp(aiComponents[0].revision));
  assert.match(aiReferences.admission, new RegExp(aiComponents[0].revision));
  assert.deepEqual(aiCommands.map(c => c.command), ['kcode agent:skill','kcode mcp','kcode quality']);
  for (const c of aiCommands) assert.match(c.source, /^https:\/\/github\.com\/KaririCode-PHP\/devkit\/blob\/c75a510b96f5e487deff481584792ab7a89f9ca4\/src\/Command\/\w+Command\.php$/);
  assert.match(aiCommands[1].en, /trusted PHP project/);
  assert.match(aiCommands[1].en, /stdio/);
  assert.match(aiCommands[2].en, /locked dependencies/);
  assert.match(aiCommands[2].en, /not a standalone portal command/);
});

test('both AI landing routes have equivalent translations, breadcrumb and SEO metadata', () => {
  for (const [path, lang, other] of [['/ai/','en','/pt-br/ai/'],['/pt-br/ai/','pt-BR','/ai/']]) {
    const page = portalPage(path);
    assert.equal(page.lang,lang);
    assert.equal(page.heading,aiPageMetadata[lang].heading);
    assert.equal(page.crumbs.at(-1).path,path);
    assert.equal(translationOf(path).path,other);
    for (const field of ['title','description']) assert.ok(page[field].length>=LIMITS[field][0] && page[field].length<=LIMITS[field][1],page[field]);
    assert.ok(page.lead.split(/\s+/).length>=LIMITS.leadWords[0] && page.lead.split(/\s+/).length<=LIMITS.leadWords[1]);
  }
});
