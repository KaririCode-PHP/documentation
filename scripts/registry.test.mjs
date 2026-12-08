import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, resolveTag } from './registry.mjs';

const entry={package:'kariricode/demo',repository:'KaririCode-PHP/demo',revision:'a'.repeat(40),tag:null};
const registry=components=>({schemaVersion:'1.0',components});
test('preview requires an explicit opt-in and immutable allowlisted identities',()=>{
  assert.throws(()=>plan(registry([entry])),/Release tag required/);
  const p=plan(registry([entry]),true);
  assert.equal(p.components[0].url,'https://github.com/KaririCode-PHP/demo.git');
  assert.equal(p.components[0].revision,entry.revision);
  assert.throws(()=>plan(registry([{...entry,revision:'main'}]),true),/Invalid/);
  assert.throws(()=>plan(registry([{...entry,repository:'other/demo'}]),true),/Invalid/);
  assert.throws(()=>plan(registry([entry,entry]),true),/Duplicate/);
  assert.throws(()=>plan(registry([{...entry,tag:'--help'}])),/Invalid/);
  assert.equal(plan(registry([{...entry,tag:'v1.2.3'}])).preview,false);
});
test('resolves lightweight and annotated tags exactly without selecting latest',()=>{
  const ref='refs/tags/v1.2.3';
  const a='a'.repeat(40),b='b'.repeat(40);
  assert.equal(resolveTag(a+'\t'+ref,'v1.2.3'),a);
  assert.equal(resolveTag(a+'\t'+ref+'\n'+b+'\t'+ref+'^{}','v1.2.3'),b);
  assert.throws(()=>resolveTag(a+'\trefs/tags/v1.2.30','v1.2.3'),/not found/);
  assert.throws(()=>resolveTag(a+'\t'+ref+'\n'+b+'\t'+ref,'v1.2.3'),/Invalid/);
});
