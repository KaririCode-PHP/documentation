import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { git } from './git.mjs';
import { plan, resolveTag } from './registry.mjs';
import { verifySignedTag } from './signed-tag.mjs';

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
    // A tag in the registry names a release, and a release is a signed tag (§32.2):
    // annotated, on the pinned revision, signed by a key in registry/allowed_signers.
    if(entry.tag!==null){
      try{verifySignedTag(cwd,entry.tag,entry.revision);}
      catch(error){throw Error('Release tag signature: '+entry.package+': '+error.message);}
    }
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
