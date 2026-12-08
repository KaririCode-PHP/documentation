import { readFile, writeFile, mkdir, mkdtemp, rm, rename, realpath, lstat } from 'node:fs/promises';
import { resolve, join, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { plan } from './registry.mjs';
import { git } from './git.mjs';
import { sha, cacheKey, verifyIdentity, verifyBundle, validCache } from './knowledge-policy.mjs';

const bridge=fileURLToPath(new URL('./knowledge-bridge.php',import.meta.url));
const toolchainLock=JSON.parse(await readFile(new URL('../registry/toolchain.json',import.meta.url),'utf8'));
const args=process.argv.slice(2);
const preview=args[0]==='--preview';
if(preview)args.shift();
if(args.length!==4)throw Error('Usage: node scripts/generate.mjs [--preview] CHECKOUTS TRUSTED_DEVKIT NEW_OUTPUT TRUSTED_CACHE');
const mode=preview?'preview':'release';
if(!preview&&toolchainLock.status!=='release')throw Error('Unreleased DevKit toolchain cannot generate release artifacts');
const [checkouts,toolchain,output,cache]=args.map(p=>resolve(p));
const config=JSON.parse(await readFile(join(checkouts,'acquisition.json'),'utf8'));
const expected=plan(config,preview);
if(config.preview!==preview||JSON.stringify(expected)!==JSON.stringify(config))throw Error('Invalid acquisition manifest');
const lock=toolchainLock.revision;
if(toolchainLock.repository!=='KaririCode-PHP/devkit'||!/^[a-f0-9]{40}$/.test(lock))throw Error('Invalid toolchain lock');
function clean(cwd,revision,url){
  if(git(cwd,['rev-parse','--show-toplevel'])!==cwd||git(cwd,['rev-parse','HEAD'])!==revision
    ||git(cwd,['remote','get-url','origin'])!==url||git(cwd,['status','--porcelain','--untracked-files=all','--ignored'])!=='')throw Error('Checkout identity or cleanliness mismatch: '+cwd);
}
function php(args,cwd){
  const env={PATH:process.env.PATH??'/usr/bin:/bin',LANG:'C.UTF-8',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0'};
  const r=spawnSync('php',['-d','auto_prepend_file=','-d','auto_append_file=',...args],{cwd,env,encoding:'buffer',timeout:240000,maxBuffer:128*1024*1024});
  if(r.error||r.status!==0)throw Error('Knowledge operation failed: '+args.slice(0,3).join(' ')+'\n'+(r.stderr?.toString()??'')+'\n'+(r.stdout?.toString().slice(0,5000)??''));
  return r.stdout;
}
function run(op,cwd,...args){return php([bridge,toolchain,op,cwd,...args],cwd)}
const parse=bytes=>JSON.parse(bytes.toString('utf8'));
function within(parent,child){const r=relative(parent,child);return r===''||(!r.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&r!=='..'&&!isAbsolute(r))}
for(const a of [checkouts,toolchain])for(const b of [output,cache])if(within(a,b)||within(b,a))throw Error('Artifact directories must be outside source checkouts');
if(within(output,cache)||within(cache,output))throw Error('Output and cache must be disjoint');
if(await realpath(checkouts)!==checkouts||await realpath(toolchain)!==toolchain)throw Error('Use canonical checkout paths');
clean(toolchain,lock,'https://github.com/KaririCode-PHP/devkit.git');
const runtime=php(['-r','echo PHP_VERSION;'],toolchain).toString();
if(!runtime.startsWith(toolchainLock.php+'.'))throw Error('Expected PHP '+toolchainLock.php+' runtime');
const bridgeDigest=sha(await readFile(bridge));
await mkdir(output);
await mkdir(cache,{recursive:true});
if(await realpath(cache)!==cache)throw Error('Use canonical trusted cache path');
const records=[];
const knowledgePaths=[];
for(const entry of expected.components){
  const cwd=join(checkouts,entry.directory);
  if(await realpath(cwd)!==cwd)throw Error('Noncanonical component checkout');
  clean(cwd,entry.revision,entry.url);
  if(entry.tag!==null&&git(cwd,['rev-parse','--verify','refs/tags/'+entry.tag+'^{commit}'])!==entry.revision)throw Error('Local release tag mismatch: '+entry.package);
  const provenance=parse(run('provenance',cwd));
  if(provenance.revision!==entry.revision||provenance.issues?.length!==0)throw Error('Source provenance mismatch: '+entry.package);
  const key=cacheKey(entry,lock,runtime,mode,bridgeDigest);
  const folder=join(cache,key);
  const knowledge=join(output,entry.directory+'.knowledge.json'),pages=join(output,entry.directory+'.pages.json');
  let bytes,hit=false;
  try{
    const stat=await lstat(folder);
    if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Unsafe cache entry');
    for(const name of ['knowledge.json','meta.json'])if(!(await lstat(join(folder,name))).isFile())throw Error('Unsafe cache file');
    const cached=await readFile(join(folder,'knowledge.json'));
    const meta=parse(await readFile(join(folder,'meta.json')));
    if(!validCache(meta,key,cached))throw Error('Cache digest mismatch');
    bytes=cached;hit=true;
  }catch(e){if(e.code!=='ENOENT')throw e}
  if(!hit)bytes=run('export',cwd,entry.tag??'-');
  await writeFile(knowledge,bytes,{flag:'wx'});
  verifyIdentity(entry,parse(run('inspect',cwd,knowledge)),mode);
  const pageBytes=run('hydrate',cwd,knowledge,mode);
  verifyBundle(entry,parse(pageBytes),bytes,mode);
  await writeFile(pages,pageBytes,{flag:'wx'});
  clean(cwd,entry.revision,entry.url);
  if(!hit){
    const temp=await mkdtemp(join(cache,'.pending-'));
    try{
      await writeFile(join(temp,'knowledge.json'),bytes,{flag:'wx'});
      await writeFile(join(temp,'meta.json'),JSON.stringify({schemaVersion:'1.0',key,sha256:sha(bytes)})+'\n',{flag:'wx'});
      await rename(temp,folder);
    }finally{await rm(temp,{recursive:true,force:true})}
  }
  knowledgePaths.push(knowledge);
  records.push({package:entry.package,revision:entry.revision,tag:entry.tag,knowledge:entry.directory+'.knowledge.json',knowledgeSha256:sha(bytes),pages:entry.directory+'.pages.json',pagesSha256:sha(pageBytes),cacheHit:hit});
  console.log(entry.package+' '+(hit?'cache hit':'generated'));
}
const fed=run('federate',toolchain,mode,...knowledgePaths);
const graph=parse(fed);
if(graph.passed!==true||graph.publicationRequired!==!preview||graph.components?.length!==records.length)throw Error('Federation not admitted');
for(const row of records)if(!graph.components.some(c=>c.package===row.package&&c.revision===row.revision&&c.tag===row.tag&&c.sha256===row.knowledgeSha256))throw Error('Federation identity mismatch');
await writeFile(join(output,'federation.json'),fed,{flag:'wx'});
await writeFile(join(output,'manifest.json'),JSON.stringify({schemaVersion:'1.0',mode,toolchain:lock,runtime,bridgeSha256:bridgeDigest,components:records,federationSha256:sha(fed)},null,2)+'\n',{flag:'wx'});
