import test from 'node:test';
import assert from 'node:assert/strict';
import { packages, groups, commandRows, directories, librarySections, libraryName, commandTree } from './directory.mjs';
import { librarySearchTerms, matchesDirectoryQuery, rankCommand } from './directory-search.mjs';
import inventory from './registry/ecosystem-inventory.json' with { type: 'json' };
import registry from './registry/components.json' with { type: 'json' };
import reviewed from './registry/reviewed-candidates.json' with { type: 'json' };
import report from './registry/ecosystem-report.json' with { type: 'json' };
import { classifyInventory } from './scripts/ecosystem-discovery.mjs';
import { translationOf } from './site-identity.mjs';

test('each public Composer identity has a localized guide and dependency targets',()=>{
  assert.deepEqual(classifyInventory(inventory,registry,reviewed),report);
  assert.equal(new Set(packages.map(p=>p.package)).size,62);
  assert.deepEqual(packages.map(p=>p.repository).sort(),reviewed.components.map(c=>c.repository).sort());
  for(const p of packages){
    assert.ok(groups[p.group] && p.en && p.pt && p.sourceFiles > 0);
    assert.match(p.source,/^src\/[\w/]+\.php$/);
    if(p.test) assert.match(p.test,/^tests\/[\w/]+Test\.php$/);
    for(const dep of Object.keys(p.dependencies)) assert.ok(packages.some(c=>c.package==='kariricode/'+dep));
    assert.ok(['admitted','candidate','namespace-review','archived'].includes(p.status));
  }
  assert.deepEqual(packages.filter(p=>Object.keys(p.recipe).length).map(p=>p.repo).sort(),['cache','i18n','openapi','orm','queue','rest-api']);
  assert.equal(packages.find(p=>p.repo==='query').status,'archived');
  assert.equal(packages.find(p=>p.repo==='container').package,'kariricode/modular-container');
});
test('both command surfaces include dispatch outside the regular lists',()=>{
  assert.equal(new Set(commandRows.map(c=>c.tool+' '+c.name)).size,88);
  assert.equal(commandRows.filter(c=>c.tool==='kcli'&&!c.project).length,26);
  assert.deepEqual(commandRows.filter(c=>c.project).map(c=>c.name),['make:migration','migrate','migrate:status','migrate:rollback','openapi:export']);
  assert.deepEqual(commandRows.filter(c=>c.startup).map(c=>c.name),['security:doctor']);
  for(const c of commandRows)assert.ok(c.en && c.pt && /^[a-z][a-z:-]+$/.test(c.name));
  for(const slug of Object.keys(directories)) assert.equal(translationOf('/'+slug+'/').path,'/pt-br/'+slug+'/');
});

test('every library has two guides with a stable page identity and source references',async()=>{
  const {portalPage}=await import('./portal-pages.mjs');
  const titles=new Set(),descriptions=new Set();
  for(const pkg of packages){
    const en='/libraries/'+pkg.repo+'/';
    assert.equal(translationOf(en).path,'/pt-br'+en);
    assert.equal(translationOf('/pt-br'+en).path,en);
    for(const path of [en,'/pt-br'+en]){
      const page=portalPage(path);
      assert.equal(page.heading,pkg.package);
      assert.equal(page.crumbs.at(-1).path,path);
      assert.ok(page.description.length>=120 && page.description.length<=155);
      titles.add(page.title); descriptions.add(page.description);
    }
    for(const ref of [...pkg.methods,...pkg.cases]){
      assert.match(ref.name,/^[a-zA-Z_]\w*$/);
      assert.ok(Number.isInteger(ref.line) && ref.line>0);
    }
    if(pkg.cases.length) assert.ok(pkg.test);
    for(const name of pkg.suggestions) assert.ok(packages.some(p=>p.package==='kariricode/'+name));
  }
  assert.equal(titles.size,packages.length*2);
  assert.equal(descriptions.size,packages.length*2);
});

test('the task sections keep every library visible exactly once in both languages', () => {
  assert.equal(librarySections.length, 8);
  assert.deepEqual(librarySections.flatMap(section => section.items.map(p => p.repo)).sort(), packages.map(p => p.repo).sort());
  for (const { id, copy, items } of librarySections) {
    assert.ok(items.length > 0 && copy.length === 4 && copy.every(value => value.trim()));
    for (const item of items) assert.equal(item.group, id);
  }
  assert.equal(libraryName('rest-api'), 'REST API');
  assert.equal(libraryName('dependency-injection'), 'Dependency Injection');
  assert.equal(libraryName('cli'), 'kcli');
});

test('every command explains its result and separates examples from help-only entries', () => {
  for (const {tool, name, guide} of commandRows) {
    assert.ok(guide.pt.trim() && guide.en.trim());
    assert.notEqual(Boolean(guide.example), Boolean(guide.usage));
    if (guide.example) {
      const invocation = guide.example.replace(/^kcode --no-docker /, 'kcode ');
      assert.ok(invocation === tool + ' ' + name || invocation.startsWith(tool + ' ' + name + ' '));
    }
    if (guide.requires) assert.ok(guide.requires.length === 2 && guide.requires.every(value => value.trim()));
    if (guide.paths) assert.ok(guide.example && guide.paths.every(path => !path.startsWith('/') && !path.split('/').includes('..')));
  }
  const flow = commandRows.find(c => c.name === 'make:flow').guide;
  assert.equal(flow.paths.length, 5);
  assert.match(commandTree(flow.paths), /PlaceOrderInput\.php/);
  assert.match(commandTree(flow.paths), /PlaceOrderFlowTest\.php/);
  assert.equal(commandTree(['.kcode/']), '.\n└── .kcode/');
});

test('symptom search finds the retry policy in both locales, not unrelated packages', () => {
  for (const [query, pt] of [['resérva duplicada', true], ['duplicate reservation', false]]) {
    const matches = packages.filter(p => matchesDirectoryQuery(query, librarySearchTerms(p.repo, pt)));
    assert.deepEqual(matches.map(p => p.repo), ['idempotency']);
  }
  assert.equal(rankCommand(' kcli make:flow ', 'kcli', 'make:flow'), 0);
  assert.equal(rankCommand('make:flow', 'kcli', 'make:operation'), 1);
});
