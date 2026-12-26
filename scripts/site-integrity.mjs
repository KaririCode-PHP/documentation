import { createHash } from 'node:crypto';
import { lstat, readdir, readFile, writeFile, realpath } from 'node:fs/promises';
import { resolve, join, relative, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const safe=path=>typeof path==='string'&&path.length>0&&!/[\\:\u0000-\u001f]/.test(path)&&path.split('/').every(s=>s&&s!=='.'&&s!=='..');

export async function inventory(root, { portal = true } = {}) {
  root=resolve(root);
  if(await realpath(root)!==root||!(await lstat(root)).isDirectory())throw Error('Noncanonical site directory');
  const files=[];
  async function scan(directory,prefix=''){
    for(const entry of (await readdir(directory,{withFileTypes:true})).sort((a,b)=>cmp(a.name,b.name))){
      const path=prefix+entry.name;
      if(!safe(path))throw Error('Unsafe output path: '+path);
      const full=join(directory,entry.name);
      const stat=await lstat(full);
      if(stat.isSymbolicLink())throw Error('Symbolic link in output: '+path);
      if(stat.isDirectory())await scan(full,path+'/');
      else if(stat.isFile()){
        const bytes=await readFile(full);
        if(bytes.length!==stat.size)throw Error('Output changed during hashing: '+path);
        files.push({path,size:bytes.length,sha256:sha(bytes)});
      }else throw Error('Nonregular output: '+path);
    }
  }
  await scan(root);
  files.sort((a,b)=>cmp(a.path,b.path));
  if(!files.some(f=>f.path==='index.html')||(portal&&!files.some(f=>f.path==='architecture-explorer/index.html')))throw Error('Missing site entry points');
  return {schemaVersion:'1.0',files,totalBytes:files.reduce((sum,f)=>sum+f.size,0),sha256:sha(JSON.stringify(files))};
}
export function compareInventories(expected,actual) {
  if(expected?.schemaVersion!=='1.0'||!Array.isArray(expected.files)||expected.sha256!==sha(JSON.stringify(expected.files)))throw Error('Invalid expected site inventory');
  if(actual?.schemaVersion!=='1.0'||!Array.isArray(actual.files)||actual.sha256!==sha(JSON.stringify(actual.files)))throw Error('Invalid actual site inventory');
  const a=new Map(expected.files.map(f=>[f.path,f])),b=new Map(actual.files.map(f=>[f.path,f]));
  if(a.size!==expected.files.length||b.size!==actual.files.length)throw Error('Duplicate site paths');
  const missing=[],added=[],changed=[];
  for(const [path,f] of a)if(!b.has(path))missing.push(path);else if(b.get(path).sha256!==f.sha256||b.get(path).size!==f.size)changed.push(path);
  for(const path of b.keys())if(!a.has(path))added.push(path);
  return {passed:!missing.length&&!added.length&&!changed.length&&expected.sha256===actual.sha256&&expected.totalBytes===actual.totalBytes,missing:missing.sort(cmp),added:added.sort(cmp),changed:changed.sort(cmp)};
}
export function validateBuildContext(context) {
  if(context?.schemaVersion!=='1.0'||!['preview','release'].includes(context.mode)||!/^[a-f0-9]{40}$/.test(context.portalRevision??'')||!/^[a-f0-9]{64}$/.test(context.lockfileSha256??'')||!/^[a-f0-9]{64}$/.test(context.knowledgeManifestSha256??''))throw Error('Invalid build context');
  if(context.mode==='release'&&(context.lockfileTracked!==true||context.toolchainReleased!==true||context.releaseApproval!==true))throw Error('Release publication prerequisites missing');
  return context;
}
async function main(args){
  const [operation,root,path]=args;
  if(args.length!==3||!['record','verify'].includes(operation))throw Error('Usage: node scripts/site-integrity.mjs record|verify DIST INVENTORY_JSON');
  const r=resolve(root),p=resolve(path),rel=relative(r,p);
  if(rel===''||(!rel.startsWith('../')&&rel!=='..'&&!isAbsolute(rel)))throw Error('Inventory must be outside site');
  const actual=await inventory(r);
  if(operation==='record'){
    await writeFile(p,JSON.stringify(actual,null,2)+'\n',{flag:'wx'});
    console.log('Recorded '+actual.files.length+' files / '+actual.totalBytes+' bytes / '+actual.sha256);
  }else{
    const expected=JSON.parse(await readFile(p,'utf8'));
    const result=compareInventories(expected,actual);
    if(!result.passed)throw Error('Site byte mismatch: '+JSON.stringify(result));
    console.log('Verified identical site: '+actual.files.length+' files / '+actual.totalBytes+' bytes / '+actual.sha256);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
