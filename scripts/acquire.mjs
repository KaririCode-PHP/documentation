import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { plan, resolveTag } from './registry.mjs';

function git(cwd,args){
  const env={...process.env,GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_LFS_SKIP_SMUDGE:'1'};
  // Ignore inherited Git repository selectors and injected config.
  for(const key of Object.keys(env))if(/^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|CONFIG_COUNT|CONFIG_PARAMETERS|CONFIG_KEY_\d+|CONFIG_VALUE_\d+)$/.test(key))delete env[key];
  const result=spawnSync('git',['-c','core.hooksPath=/dev/null','-c','protocol.file.allow=never','-c','protocol.ext.allow=never',...args],{cwd,env,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});
  if(result.error||result.status!==0)throw Error('Git failed: '+args[0]+' '+(result.error?.message??result.stderr.trim()));
  return result.stdout.trim();
}
async function acquire(config,root) {
  await mkdir(root); // fresh destination only, never overwrite.
  for(const entry of config.components){
    const cwd=join(root,entry.directory);
    if(entry.tag!==null){
      const refs=git(root,['ls-remote','--tags',entry.url,'refs/tags/'+entry.tag,'refs/tags/'+entry.tag+'^{}']);
      if(resolveTag(refs,entry.tag)!==entry.revision)throw Error('Remote tag revision mismatch: '+entry.package);
    }
    await mkdir(cwd);
    git(cwd,['init','--quiet']);
    git(cwd,['remote','add','origin',entry.url]);
    if(entry.tag===null)git(cwd,['fetch','--no-tags','--depth=1','origin',entry.revision]);
    else git(cwd,['fetch','--no-tags','--depth=1','origin','refs/tags/'+entry.tag+':refs/tags/'+entry.tag]);
    const actual=git(cwd,['rev-parse','--verify',entry.tag===null?'FETCH_HEAD^{commit}':'refs/tags/'+entry.tag+'^{commit}']);
    if(actual!==entry.revision)throw Error('Fetched revision mismatch: '+entry.package);
    git(cwd,['checkout','--detach','--quiet',actual]);
    if(git(cwd,['rev-parse','HEAD'])!==entry.revision||git(cwd,['status','--porcelain'])!=='')throw Error('Checkout verification failed: '+entry.package);
    const metadata=JSON.parse(await readFile(join(cwd,'composer.json'),'utf8'));
    if(metadata.name!==entry.package)throw Error('Composer identity mismatch: '+entry.package);
    console.log(entry.package+' '+actual);
  }
  await writeFile(join(root,'acquisition.json'),JSON.stringify(config,null,2)+'\n',{flag:'wx'});
}

const args=process.argv.slice(2);
const onlyPlan=args[0]==='--plan';
if(onlyPlan)args.shift();
const preview=args[0]==='--preview';
if(preview)args.shift();
if(args.length!==(onlyPlan?1:2))throw Error('Usage: node scripts/acquire.mjs [--plan] [--preview] REGISTRY [NEW_DIRECTORY]');
const config=plan(JSON.parse(await readFile(args[0],'utf8')),preview);
if(onlyPlan)console.log(JSON.stringify(config,null,2));
else await acquire(config,resolve(args[1]));
