import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { git } from './git.mjs';
import { plan } from './registry.mjs';

const lock=JSON.parse(await readFile(new URL('../registry/toolchain.json',import.meta.url),'utf8'));
const generator=fileURLToPath(new URL('./generate.mjs',import.meta.url));
const root=await mkdtemp(join(tmpdir(),'kariricode-knowledge-'));
try {
  const tool=join(root,'tool');
  await mkdir(tool);
  git(tool,['init','--quiet']);
  git(tool,['remote','add','origin','https://github.com/'+lock.repository+'.git']);
  git(tool,['fetch','--depth=1','--no-tags','origin',lock.revision]);
  git(tool,['checkout','--detach','--quiet',lock.revision]);
  const checkouts=join(root,'components'),component=join(checkouts,'fixture');
  await mkdir(component,{recursive:true});
  await mkdir(join(component,'src'));
  await writeFile(join(component,'composer.json'),JSON.stringify({name:'kariricode/fixture',require:{php:'^8.4'}}));
  await writeFile(join(component,'README.md'),'# Fixture\n\nSynthetic component.\n');
  await writeFile(join(component,'LICENSE'),'MIT\n');
  await writeFile(join(component,'src','Service.php'),'<?php namespace Fixture; /** @api */ class Service {}');
  await writeFile(join(component,'devkit.php'),'<?php throw new RuntimeException("Component configuration must not execute");');
  git(component,['init','--quiet']);
  git(component,['remote','add','origin','https://github.com/KaririCode-PHP/fixture.git']);
  git(component,['add','.']);
  git(component,['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false','commit','--quiet','-m','Synthetic fixture']);
  const revision=git(component,['rev-parse','HEAD']);
  const config=plan({schemaVersion:'1.0',components:[{package:'kariricode/fixture',repository:'KaririCode-PHP/fixture',revision,tag:null}]},true);
  await writeFile(join(checkouts,'acquisition.json'),JSON.stringify(config,null,2));
  const first=join(root,'first'),second=join(root,'second'),cache=join(root,'cache');
  function generate(output){
    const result=spawnSync(process.execPath,[generator,'--preview',checkouts,tool,output,cache],{encoding:'utf8',timeout:240000});
    assert.equal(result.status,0,result.error?.message??result.stderr);
  }
  generate(first);
  generate(second);
  const a=JSON.parse(await readFile(join(first,'manifest.json'),'utf8'));
  const b=JSON.parse(await readFile(join(second,'manifest.json'),'utf8'));
  assert.equal(a.components[0].cacheHit,false);
  assert.equal(b.components[0].cacheHit,true);
  assert.equal(a.components[0].knowledgeSha256,b.components[0].knowledgeSha256);
  assert.equal(a.components[0].pagesSha256,b.components[0].pagesSha256);
  assert.equal(a.federationSha256,b.federationSha256);
  assert.equal(a.components[0].revision,revision);
  console.log('Pinned toolchain, safe bridge, fresh hydration and cache reuse passed.');
} finally {
  await rm(root,{recursive:true,force:true});
}
