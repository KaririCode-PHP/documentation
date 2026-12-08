import { mkdir, mkdtemp, readFile, writeFile, lstat, realpath, readlink, symlink, rename, unlink, rm, copyFile, readdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve, join, dirname, relative, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';
import { inventory, compareInventories } from './site-integrity.mjs';
import { sha } from './knowledge-policy.mjs';

const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const idValid=id=>hex(id,64);
const absent=async p=>{try{await lstat(p);return false}catch(e){if(e.code==='ENOENT')return true;throw e}};
const contains=(parent,child)=>{const r=relative(parent,child);return r===''||(!isAbsolute(r)&&r!=='..'&&!r.startsWith('../'))};
async function directory(path){
  const s=await lstat(path);
  if(!s.isDirectory()||s.isSymbolicLink()||await realpath(path)!==path)throw Error('Unsafe deployment directory: '+path);
}
async function regular(path){
  if(!(await lstat(path)).isFile())throw Error('Nonregular deployment file: '+path);
}
export async function initialize(root){
  root=resolve(root);
  if(process.platform==='win32')throw Error('POSIX deployment filesystem required');
  await directory(dirname(root));
  await mkdir(root,{mode:0o700});
  await mkdir(join(root,'releases'),{mode:0o700});
  await writeFile(join(root,'environment.json'),JSON.stringify({schemaVersion:'1.0',environment:'preview'})+'\n',{flag:'wx'});
  return root;
}
async function validateRoot(root){
  root=resolve(root);
  await directory(root);
  await directory(join(root,'releases'));
  await regular(join(root,'environment.json'));
  const metadata=await json(join(root,'environment.json'));
  if(metadata.schemaVersion!=='1.0'||metadata.environment!=='preview')throw Error('Only isolated preview deployments are supported');
  return root;
}
async function locked(root,fn){
  root=await validateRoot(root);
  const lock=join(root,'.operation-lock');
  await mkdir(lock,{mode:0o700}); // exclusive, fail closed on stale/concurrent lock
  try{return await fn(root)}finally{await rm(lock,{recursive:true,force:true})}
}
export function admission(context,readiness,recorded,actual){
  if(context?.schemaVersion!=='1.0'||context.mode!=='preview'||context.lockfileTracked!==true||!hex(context.portalRevision,40)||!hex(context.lockfileSha256,64)||!hex(context.knowledgeManifestSha256,64))throw Error('Invalid locked preview context');
  if(readiness?.schemaVersion!=='1.0'||readiness.mode!=='preview'||readiness.passed!==true||readiness.publicationEligible!==false||readiness.issues?.length!==0||readiness.portalRevision!==context.portalRevision||readiness.siteSha256!==recorded.sha256||!Number.isSafeInteger(readiness.components)||readiness.components<1)throw Error('Preview admission required');
  if(!compareInventories(recorded,actual).passed)throw Error('Site integrity mismatch');
  // Include the context and readiness identity, not only the site bytes.
  return sha(JSON.stringify({schemaVersion:'1.0',mode:'preview',context,readiness,siteSha256:actual.sha256}));
}
async function release(root,id){
  if(!idValid(id))throw Error('Invalid deployment identity');
  const path=join(root,'releases',id);
  await directory(path);
  await directory(join(path,'site'));
  for(const name of ['build-context.json','publication-readiness.json','site-integrity.json','deployment.json'])await regular(join(path,name));
  const context=await json(join(path,'build-context.json'));
  const readiness=await json(join(path,'publication-readiness.json'));
  const recorded=await json(join(path,'site-integrity.json'));
  const actual=await inventory(join(path,'site'));
  const deployment=await json(join(path,'deployment.json'));
  if(admission(context,readiness,recorded,actual)!==id||deployment?.schemaVersion!=='1.0'||deployment.id!==id||deployment.mode!=='preview'||deployment.siteSha256!==actual.sha256||deployment.portalRevision!==context.portalRevision)throw Error('Stored deployment identity mismatch');
  return {id,path,context,readiness,inventory:actual,deployment};
}
export async function stage(root,source,evidence){
  source=resolve(source);evidence=resolve(evidence);
  root=resolve(root);
  for(const path of [source,evidence])if(contains(root,path)||contains(path,root))throw Error('Sources and deployment store must be disjoint');
  await directory(source);await directory(evidence);
  return locked(root,async root=>{
    const context=await json(join(evidence,'build-context.json'));
    const readiness=await json(join(evidence,'publication-readiness.json'));
    const recorded=await json(join(evidence,'site-integrity.json'));
    const actual=await inventory(source);
    const id=admission(context,readiness,recorded,actual);
    const target=join(root,'releases',id);
    if(!await absent(target)){await release(root,id);return {id,reused:true}}
    const temp=await mkdtemp(join(root,'releases','.staging-'));
    try{
      const site=join(temp,'site');await mkdir(site);
      for(const f of actual.files){
        const destination=join(site,f.path);
        await mkdir(dirname(destination),{recursive:true});
        await copyFile(join(source,f.path),destination,constants.COPYFILE_EXCL);
      }
      if(!compareInventories(actual,await inventory(site)).passed)throw Error('Staged output changed');
      for(const [name,value] of Object.entries({'build-context':context,'publication-readiness':readiness,'site-integrity':recorded,deployment:{schemaVersion:'1.0',id,mode:'preview',siteSha256:actual.sha256,portalRevision:context.portalRevision}}))await writeFile(join(temp,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
      await rename(temp,target);
      await release(root,id);
      return {id,reused:false};
    }finally{await rm(temp,{recursive:true,force:true})}
  });
}
async function current(root){
  const pointer=join(root,'current');
  if(await absent(pointer))return null;
  if(!(await lstat(pointer)).isSymbolicLink())throw Error('Current pointer is not a symbolic link');
  const target=await readlink(pointer);
  const match=/^releases\/([a-f0-9]{64})\/site$/.exec(target);
  if(!match)throw Error('Unsafe current target');
  return match[1];
}
async function switchPointer(root,id){
  const pointer=join(root,'current');
  if(id===null){if(!await absent(pointer))await unlink(pointer);return}
  const temp=join(root,'.next-'+randomUUID());
  await symlink('releases/'+id+'/site',temp);
  try{await rename(temp,pointer)}finally{if(!await absent(temp))await unlink(temp)}
}
async function health(root,id){
  const candidate=await release(root,id);
  if(await current(root)!==id||await realpath(join(root,'current'))!==join(candidate.path,'site'))throw Error('Active pointer mismatch');
  for(const file of ['index.html','architecture-explorer/index.html']){
    if(!(await readFile(join(root,'current',file),'utf8')).trim())throw Error('Empty health entry point: '+file);
  }
  return candidate;
}
export async function activate(root,id,{check=async()=>{}}={}){
  return locked(root,async root=>{
    await release(root,id);
    const previous=await current(root);
    if(previous!==null)await health(root,previous);
    if(previous===id){await health(root,id);return {schemaVersion:'1.0',active:id,previous,changed:false}}
    await switchPointer(root,id);
    try{
      const candidate=await health(root,id);
      await check(candidate);
    }catch(error){
      await switchPointer(root,previous);
      if(previous!==null)await health(root,previous);
      throw Error('Activation rejected; previous pointer restored: '+error.message,{cause:error});
    }
    return {schemaVersion:'1.0',active:id,previous,changed:true};
  });
}
export async function status(root){
  root=await validateRoot(root);
  const active=await current(root);
  if(active!==null)await health(root,active);
  const entries=await readdir(join(root,'releases'),{withFileTypes:true});
  const releases=[];
  for(const e of entries.filter(e=>idValid(e.name)).sort((a,b)=>a.name.localeCompare(b.name))){
    const row=await release(root,e.name);
    releases.push(row.deployment);
  }
  return {schemaVersion:'1.0',environment:'preview',active,releases};
}
