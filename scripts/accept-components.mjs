import { mkdir, mkdtemp, readFile, writeFile, rename, rm, realpath } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { git } from './git.mjs';
import { plan } from './registry.mjs';
import { arfaDeclaration } from '../conformance.mjs';

const here=fileURLToPath(new URL('./',import.meta.url));
const registry=JSON.parse(await readFile(new URL('../registry/components.json',import.meta.url),'utf8'));
const lock=JSON.parse(await readFile(new URL('../registry/toolchain.json',import.meta.url),'utf8'));
const args=process.argv.slice(2);
if(args.length!==1)throw Error('Usage: node scripts/accept-components.mjs NEW_WORKSPACE');
const root=resolve(args[0]);
await mkdir(root);
if(await realpath(root)!==root)throw Error('Use a canonical workspace');
const config=plan(registry,true);
const tool=join(root,'toolchain'),cache=join(root,'cache'),all=join(root,'components');
const results=[];
const report={schemaVersion:'1.0',mode:'preview',toolchain:lock.revision,components:results,passed:false,issues:[]};
const save=()=>writeFile(join(root,'acceptance.json'),JSON.stringify(report,null,2)+'\n');
function run(script,argv){
  const r=spawnSync(process.execPath,[join(here,script),...argv],{encoding:'utf8',timeout:600000,maxBuffer:8*1024*1024});
  if(r.status!==0||r.error){
    const message=(r.error?.message??'Exit '+r.status)+'\n'+(r.stderr??'')+'\n'+(r.stdout??'');
    throw Error(message.slice(0,12000));
  }
  if(r.stdout)process.stdout.write(r.stdout);
}
try {
  await mkdir(tool);
  git(tool,['init','--quiet']);
  git(tool,['remote','add','origin','https://github.com/'+lock.repository+'.git']);
  git(tool,['fetch','--depth=1','--no-tags','origin',lock.revision]);
  git(tool,['checkout','--detach','--quiet',lock.revision]);
  await mkdir(all);
  for(const entry of config.components){
    const row={package:entry.package,revision:entry.revision,stage:'acquisition',passed:false,issues:[]};
    results.push(row);
    try{
      const unit=await mkdtemp(join(root,'component-'));
      const input=join(unit,'registry.json'),checkout=join(unit,'checkout'),artifacts=join(unit,'artifacts');
      await writeFile(input,JSON.stringify({schemaVersion:'1.0',components:[{package:entry.package,repository:entry.repository,revision:entry.revision,tag:entry.tag}]}),{flag:'wx'});
      run('acquire.mjs',['--preview',input,checkout]);
      // The ARFA level the package declares, read from the verified checkout
      // (exact revision, clean tree, composer name checked by acquire.mjs).
      row.stage='conformance';
      row.arfa=arfaDeclaration(JSON.parse(await readFile(join(checkout,entry.directory,'composer.json'),'utf8')));
      row.stage='knowledge';
      run('generate.mjs',['--preview',checkout,tool,artifacts,cache]);
      const manifest=JSON.parse(await readFile(join(artifacts,'manifest.json'),'utf8'));
      const item=manifest.components?.[0];
      if(manifest.components?.length!==1||item.package!==entry.package||item.revision!==entry.revision)throw Error('Unexpected component manifest');
      row.knowledgeSha256=item.knowledgeSha256;
      row.pagesSha256=item.pagesSha256;
      await rename(join(checkout,entry.directory),join(all,entry.directory));
      row.stage='accepted';
      row.passed=true;
      await rm(unit,{recursive:true,force:true});
    }catch(error){
      row.issues.push(String(error.message??error));
      console.error(entry.package+' failed at '+row.stage+': '+row.issues[0]);
    }
    await save();
  }
  if(results.some(r=>!r.passed))throw Error('One or more components failed acceptance');
  await writeFile(join(all,'acquisition.json'),JSON.stringify(config,null,2),{flag:'wx'});
  run('generate.mjs',['--preview',all,tool,join(root,'knowledge'),cache]);
  const manifest=JSON.parse(await readFile(join(root,'knowledge','manifest.json'),'utf8'));
  for(const row of results){
    const record=manifest.components.find(c=>c.package===row.package);
    if(!record||record.cacheHit!==true||record.knowledgeSha256!==row.knowledgeSha256||record.pagesSha256!==row.pagesSha256)throw Error('Federated replay mismatch: '+row.package);
  }
  report.federationSha256=manifest.federationSha256;
  report.passed=true;
  console.log('All real components admitted and federated.');
}catch(error){
  report.issues.push(String(error.message??error));
  console.error(report.issues[0]);
  process.exitCode=1;
}finally{
  await save();
}
