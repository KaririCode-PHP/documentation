import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { verifyLock } from './lock-policy.mjs';
const pkg=JSON.parse(await readFile('package.json','utf8'));
const bytes=await readFile('package-lock.json');
const lock=JSON.parse(bytes);
const result=verifyLock(pkg,lock);
const sha256=createHash('sha256').update(bytes).digest('hex');
const gitBlob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
console.log(JSON.stringify({...result,sha256,gitBlob,bytes:bytes.length}));
if(process.argv.includes('--candidate-transfer')){
  // Only the validated public npm metadata, never environment variables or credentials.
  const encoded=bytes.toString('base64');
  console.log('LOCK_CANDIDATE_BEGIN '+gitBlob+' '+sha256+' '+bytes.length);
  for(let i=0;i<encoded.length;i+=1024)console.log('LOCK_CANDIDATE '+String(i/1024).padStart(5,'0')+' '+encoded.slice(i,i+1024));
  console.log('LOCK_CANDIDATE_END '+gitBlob);
}
