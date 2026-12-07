import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyLock } from './lock-policy.mjs';
const pkg={name:'portal',dependencies:{astro:'7.4.13'}};
const lock=()=>({name:'portal',lockfileVersion:3,packages:{'':pkg,'node_modules/astro':{version:'7.4.13',resolved:'https://registry.npmjs.org/astro/-/astro-7.4.13.tgz',integrity:'sha512-YWJj'}}});
test('requires pinned npm registry dependencies and strong integrity metadata',()=>{
  assert.equal(verifyLock(pkg,lock()).packages,1);
  const a=lock();a.packages['node_modules/astro'].resolved='https://example.org/astro.tgz';
  assert.throws(()=>verifyLock(pkg,a),/Unapproved/);
  const b=lock();delete b.packages['node_modules/astro'].integrity;
  assert.throws(()=>verifyLock(pkg,b),/Missing strong/);
  const c=lock();c.packages['node_modules/astro'].version='7.4.14';
  assert.throws(()=>verifyLock(pkg,c),/Unpinned/);
  assert.throws(()=>verifyLock({...pkg,dependencies:{astro:'^7.4.13'}},lock()),/mismatch/);
});
