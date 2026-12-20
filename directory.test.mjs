import test from 'node:test';
import assert from 'node:assert/strict';
import { packages, groups, commandRows, directories } from './directory.mjs';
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
