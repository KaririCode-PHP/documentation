import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink, lstat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inventory } from './site-integrity.mjs';
import { initialize, stage, activate, status } from './deployment.mjs';

async function fixture(root,name,body){
  const source=join(root,name),evidence=join(root,name+'-evidence');
  await mkdir(source);await mkdir(join(source,'architecture-explorer'));await mkdir(evidence);
  await writeFile(join(source,'index.html'),body);await writeFile(join(source,'architecture-explorer/index.html'),'graph');
  const i=await inventory(source);
  const c={schemaVersion:'1.0',mode:'preview',portalRevision:'a'.repeat(40),lockfileTracked:true,lockfileSha256:'b'.repeat(64),knowledgeManifestSha256:'c'.repeat(64)};
  const p={schemaVersion:'1.0',mode:'preview',passed:true,publicationEligible:false,issues:[],components:1,portalRevision:c.portalRevision,siteSha256:i.sha256};
  for(const [k,v] of Object.entries({'build-context':c,'publication-readiness':p,'site-integrity':i}))await writeFile(join(evidence,k+'.json'),JSON.stringify(v));
  return {source,evidence};
}
test('stages immutable identities, switches and restores the exact previous preview',async()=>{
  const root=await mkdtemp(join(tmpdir(),'deployment-'));
  try{
    const store=await initialize(join(root,'store'));
    const a=await fixture(root,'a','first'),b=await fixture(root,'b','second');
    const first=await stage(store,a.source,a.evidence),second=await stage(store,b.source,b.evidence);
    assert.notEqual(first.id,second.id);
    assert.equal((await stage(store,a.source,a.evidence)).reused,true);
    await activate(store,first.id);
    assert.equal(await readFile(join(store,'current','index.html'),'utf8'),'first');
    await assert.rejects(activate(store,second.id,{check:async()=>{throw Error('health failure')}}),/previous pointer restored/);
    assert.equal((await status(store)).active,first.id);
    await activate(store,second.id);
    assert.equal(await readFile(join(store,'current','index.html'),'utf8'),'second');
    await activate(store,first.id);
    assert.equal((await status(store)).active,first.id);
    assert.equal((await status(store)).releases.length,2);
    await writeFile(join(store,'releases',second.id,'site','index.html'),'tampered');
    await assert.rejects(activate(store,second.id),/integrity mismatch/);
    assert.equal(await readFile(join(store,'current','index.html'),'utf8'),'first');
  }finally{await rm(root,{recursive:true,force:true})}
});
test('rejects tampered source, release-mode evidence, unsafe pointer and concurrent operations',async()=>{
  const root=await mkdtemp(join(tmpdir(),'deployment-'));
  try{
    const store=await initialize(join(root,'store'));
    const a=await fixture(root,'a','first');
    await writeFile(join(a.source,'index.html'),'modified');
    await assert.rejects(stage(store,a.source,a.evidence),/Site integrity mismatch/);
    const b=await fixture(root,'b','second');
    const first=await stage(store,b.source,b.evidence);
    await assert.rejects(activate(store,first.id,{check:async()=>{throw Error('failed first activation')}}),/restored/);
    assert.equal((await status(store)).active,null);
    await mkdir(join(store,'.operation-lock'));
    await assert.rejects(activate(store,first.id),/EEXIST/);
    await rm(join(store,'.operation-lock'),{recursive:true});
    await symlink('/etc',join(store,'current'));
    await assert.rejects(activate(store,first.id),/Unsafe current target/);
    await rm(join(store,'current'));
    const c=await fixture(root,'c','third');
    const p=JSON.parse(await readFile(join(c.evidence,'publication-readiness.json'),'utf8'));
    p.mode='release';
    await writeFile(join(c.evidence,'publication-readiness.json'),JSON.stringify(p));
    await assert.rejects(stage(store,c.source,c.evidence),/Preview admission required/);
  }finally{await rm(root,{recursive:true,force:true})}
});
