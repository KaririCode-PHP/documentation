import { mkdir, writeFile, readFile, rm, mkdtemp } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { initialize, stage, activate, status } from './deployment.mjs';

const [evidence,store,dist='dist']=process.argv.slice(2);
if(!evidence||!store)throw Error('Usage: node scripts/check-deployment.mjs EVIDENCE NEW_STORE [DIST]');
const root=await initialize(resolve(store));
const first=await stage(root,resolve(dist),resolve(evidence));
await activate(root,first.id);
assert.equal((await status(root)).active,first.id);
assert.equal((await stage(root,resolve(dist),resolve(evidence))).reused,true);
// A second preview identity is simulated by distinct trusted build metadata,
// retaining the same verified static bytes. This is not a production release.
const temp=await mkdtemp(join(resolve(evidence),'.deployment-test-'));
try{
  for(const file of ['build-context.json','publication-readiness.json','site-integrity.json']){
    const value=JSON.parse(await readFile(join(evidence,file),'utf8'));
    if(file!=='site-integrity.json')value.portalRevision=value.portalRevision==='1'.repeat(40)?'2'.repeat(40):'1'.repeat(40);
    await writeFile(join(temp,file),JSON.stringify(value));
  }
  const second=await stage(root,resolve(dist),temp);
  assert.notEqual(first.id,second.id);
  await assert.rejects(activate(root,second.id,{check:async()=>{throw Error('simulated health failure')}}),/restored/);
  assert.equal((await status(root)).active,first.id);
  await activate(root,second.id);
  assert.equal((await status(root)).active,second.id);
  await activate(root,first.id);
  const final=await status(root);
  assert.equal(final.active,first.id);
  await writeFile(join(evidence,'deployment-verification.json'),JSON.stringify({schemaVersion:'1.0',mode:'local-preview-test',passed:true,initial:first.id,simulatedSecond:second.id,active:final.active,checks:['real static artifact staged and verified','idempotent stage','failed health check restores previous pointer','atomic activation','explicit rollback','stored integrity verified']},null,2)+'\n',{flag:'wx'});
  console.log('Local preview activation and rollback verified against the real site.');
}finally{await rm(temp,{recursive:true,force:true})}
