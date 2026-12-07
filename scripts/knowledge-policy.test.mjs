import test from 'node:test';
import assert from 'node:assert/strict';
import { sha, cacheKey, verifyIdentity, verifyBundle, validCache } from './knowledge-policy.mjs';

const entry={package:'kariricode/demo',repository:'KaririCode-PHP/demo',revision:'a'.repeat(40),tag:null};
test('cache is scoped to immutable source, toolchain, runtime, mode and bridge',()=>{
  const key=cacheKey(entry,'devkit','8.4.1','preview','bridge');
  for(const args of [[{...entry,revision:'b'.repeat(40)},'devkit','8.4.1','preview','bridge'],[entry,'next','8.4.1','preview','bridge'],[entry,'devkit','8.4.2','preview','bridge'],[entry,'devkit','8.4.1','release','bridge'],[entry,'devkit','8.4.1','preview','other']])assert.notEqual(cacheKey(...args),key);
  const bytes=Buffer.from('export');
  assert.ok(validCache({schemaVersion:'1.0',key,sha256:sha(bytes)},key,bytes));
  assert.equal(validCache({schemaVersion:'1.0',key,sha256:sha(bytes)},key,Buffer.from('changed')),false);
});
test('admission requires exact package/revision/tag and release eligibility',()=>{
  const r={package:entry.package,revision:entry.revision,tag:null,passed:true,publicationEligible:false};
  verifyIdentity(entry,r,'preview');
  assert.throws(()=>verifyIdentity(entry,r,'release'),/identity mismatch/);
  assert.throws(()=>verifyIdentity(entry,{...r,revision:'wrong'},'preview'),/identity mismatch/);
});
test('hydrated bundles must bind the exact export and publication mode',()=>{
  const bytes=Buffer.from('export');
  const b={schemaVersion:'1.0',passed:true,catalog:{passed:true,publicationRequired:false,components:[{package:entry.package,revision:entry.revision,tag:null,artifactSha256:sha(bytes)}]},pages:[{}]};
  verifyBundle(entry,b,bytes,'preview');
  assert.throws(()=>verifyBundle(entry,b,Buffer.from('different'),'preview'),/identity mismatch/);
  assert.throws(()=>verifyBundle(entry,b,bytes,'release'),/not admitted/);
});
