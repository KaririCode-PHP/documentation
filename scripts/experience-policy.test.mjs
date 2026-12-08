import test from 'node:test';
import assert from 'node:assert/strict';
import { localTarget,evaluateBudgets } from './experience-policy.mjs';
test('resolves local paths and fragments without requesting external targets',()=>{
  assert.deepEqual(localTarget('../guide/#intro','/components/demo/api/'),{path:'/components/demo/guide/',fragment:'intro'});
  assert.deepEqual(localTarget('#a%20b','/'),{path:'/',fragment:'a b'});
  assert.equal(localTarget('https://example.com/a','/'),null);
  assert.equal(localTarget('//example.com/a','/'),null);
  assert.deepEqual(localTarget('/%zz','/'),{invalid:true});
});
test('byte budgets flag excessive output without claiming browser performance',()=>{
  const i={totalBytes:120,files:[{path:'index.html',size:80},{path:'asset.css',size:40}]};
  assert.equal(evaluateBudgets(i,{maxSiteBytes:120,maxHtmlBytes:80}).passed,true);
  assert.equal(evaluateBudgets(i,{maxSiteBytes:119,maxHtmlBytes:79}).issues.length,2);
});
