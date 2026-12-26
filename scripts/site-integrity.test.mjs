import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inventory, compareInventories, validateBuildContext } from './site-integrity.mjs';

test('records exact output and detects changed, missing and added bytes',async()=>{
  const root=await mkdtemp(join(tmpdir(),'portal-integrity-'));
  try{
    await mkdir(join(root,'architecture-explorer'));
    await writeFile(join(root,'index.html'),'home');
    await writeFile(join(root,'architecture-explorer/index.html'),'graph');
    await writeFile(join(root,'asset.css'),'a');
    const a=await inventory(root);
    assert.equal(a.files.length,3);
    assert.equal(compareInventories(a,await inventory(root)).passed,true);
    await writeFile(join(root,'index.html'),'changed');
    await rm(join(root,'asset.css'));
    await writeFile(join(root,'new.css'),'b');
    const delta=compareInventories(a,await inventory(root));
    assert.equal(delta.passed,false);
    assert.deepEqual(delta.changed,['index.html']);
    assert.deepEqual(delta.missing,['asset.css']);
    assert.deepEqual(delta.added,['new.css']);
    await symlink(join(root,'index.html'),join(root,'alias.html'));
    await assert.rejects(inventory(root),/Symbolic link/);
  }finally{await rm(root,{recursive:true,force:true})}
});
test('release admission requires explicit approval, released toolchain and tracked lockfile',()=>{
  const c={schemaVersion:'1.0',mode:'preview',portalRevision:'a'.repeat(40),lockfileSha256:'b'.repeat(64),knowledgeManifestSha256:'c'.repeat(64)};
  assert.equal(validateBuildContext(c),c);
  assert.throws(()=>validateBuildContext({...c,mode:'release'}),/prerequisites/);
  assert.equal(validateBuildContext({...c,mode:'release',lockfileTracked:true,toolchainReleased:true,releaseApproval:true}).mode,'release');
  assert.throws(()=>validateBuildContext({...c,portalRevision:'main'}),/Invalid/);
});
test('standalone site inventory does not replace the default portal entry-point requirement',async()=>{
  const root=await mkdtemp(join(tmpdir(),'standalone-integrity-'));
  try{
    await writeFile(join(root,'index.html'),'standalone');
    await assert.rejects(inventory(root),/Missing site entry points/);
    const standalone=await inventory(root,{portal:false});
    assert.equal(standalone.files.length,1);
    await rm(join(root,'index.html'));
    await assert.rejects(inventory(root,{portal:false}),/Missing site entry points/);
  }finally{await rm(root,{recursive:true,force:true})}
});
