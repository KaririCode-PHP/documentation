import { spawnSync } from 'node:child_process';

const SAFE=['--no-replace-objects','-c','core.hooksPath=/dev/null','-c','protocol.file.allow=never','-c','protocol.ext.allow=never'];

function environment(){
  const env={...process.env,GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_LFS_SKIP_SMUDGE:'1'};
  // Ignore inherited Git repository selectors and injected config.
  for(const key of Object.keys(env))if(/^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|CONFIG_COUNT|CONFIG_PARAMETERS|CONFIG_KEY_\d+|CONFIG_VALUE_\d+)$/.test(key))delete env[key];
  return env;
}

export function git(cwd,args){
  const result=spawnSync('git',[...SAFE,...args],{cwd,env:environment(),encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});
  if(result.error||result.status!==0)throw Error('Git failed: '+args[0]+' '+(result.error?.message??result.stderr.trim()));
  return result.stdout.trim();
}

// Exact bytes of a file at a fetched revision, or null when that path is not a file there.
export function gitBlob(cwd,revision,path){
  const spec=revision+':'+path;
  const kind=spawnSync('git',[...SAFE,'cat-file','-t',spec],{cwd,env:environment(),encoding:'utf8',timeout:120000});
  if(kind.error)throw Error('Git failed: cat-file '+kind.error.message);
  if(kind.status!==0||kind.stdout.trim()!=='blob')return null;
  const result=spawnSync('git',[...SAFE,'cat-file','blob',spec],{cwd,env:environment(),timeout:120000,maxBuffer:32*1024*1024});
  if(result.error||result.status!==0)throw Error('Git failed: cat-file '+(result.error?.message??String(result.stderr).trim()));
  return result.stdout;
}
