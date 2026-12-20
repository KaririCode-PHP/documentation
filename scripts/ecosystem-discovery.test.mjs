import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyInventory,discoverPublic } from './ecosystem-discovery.mjs';

const prefix='KaririCode-PHP/';
const row=(name,extra={})=>({repository:prefix+name,defaultBranch:'main',archived:false,visibility:'public',...extra});
const proof=(name,packageName)=>({repository:prefix+name,package:packageName,type:'library',revision:'a'.repeat(40),composerBlob:'b'.repeat(40)});
const inventory=(...repositories)=>({schemaVersion:'1.0',organization:'KaririCode-PHP',observedOn:'2026-12-08',repositories});
const registry={schemaVersion:'1.0',components:[{...proof('framework','kariricode/framework'),tag:null}]};
const reviewed=(...components)=>({schemaVersion:'1.0',components});
const apiRow=(name)=>({full_name:prefix+name,owner:{login:'KaririCode-PHP'},private:false,visibility:'public',archived:false,default_branch:'main'});

test('inventory separates admission, legacy namespace, archives, non-components and candidates',()=>{
 const result=classifyInventory(inventory(row('framework'),row('autoload'),row('container'),row('query',{archived:true}),row('documentation'),row('unknown')),registry,reviewed(proof('autoload','kariri/autoload'),proof('container','kariricode/modular-container')));
 assert.deepEqual(result.totals,{admitted:1,archived:1,candidate:1,'namespace-review':1,'non-component':1,'requires-inspection':1});
 assert.equal(result.repositories.find(x=>x.status==='candidate').package,'kariricode/modular-container');
});
test('private, duplicate and missing reviewed entries fail closed',()=>{
 assert.throws(()=>classifyInventory(inventory(row('framework'),row('hidden',{visibility:'private'})),registry,reviewed()),/Non-public/);
 assert.throws(()=>classifyInventory(inventory(row('framework'),row('framework')),registry,reviewed()),/duplicate/);
 assert.throws(()=>classifyInventory(inventory(row('framework')),registry,reviewed(proof('missing','kariricode/missing'))),/missing from public/);
});
test('duplicate package identities do not become candidates',()=>{
 const r=classifyInventory(inventory(row('framework'),row('a'),row('b')),registry,reviewed(proof('a','kariricode/same'),proof('b','kariricode/same')));
 assert.equal(r.totals['identity-conflict'],2);
});
test('API pagination collects all public results without executing source',async()=>{
 let calls=0;
 const result=await discoverPublic({token:'',observedOn:'2026-12-08',request:async(url,opts)=>{
  calls++;assert.match(url,/type=public/);assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,undefined);
  return {ok:true,json:async()=>calls===1?Array.from({length:100},(_,i)=>apiRow('repo-'+i)):[apiRow('last')]};
 }});
 assert.equal(calls,2);assert.equal(result.repositories.length,101);
});
test('API error and unexpected private row are rejected',async()=>{
 await assert.rejects(discoverPublic({token:'',request:async()=>({ok:false,status:429})}),/HTTP 429/);
 await assert.rejects(discoverPublic({token:'',request:async()=>({ok:true,json:async()=>[{...apiRow('hidden'),private:true,visibility:'private'}]})}),/visibility/);
});
test('committed inventory is classified without promoting a repository',async()=>{
 const [i,r,v]=await Promise.all(['ecosystem-inventory','components','reviewed-candidates'].map(n=>readFile(new URL('../registry/'+n+'.json',import.meta.url),'utf8').then(JSON.parse)));
 const report=classifyInventory(i,r,v);
 assert.equal(report.repositories.length,67);
 // Exception entered by an explicit registry change (2.0.5, signed), not by discovery.
 assert.equal(report.totals.admitted,6);
 assert.equal(report.totals.candidate,54);
 assert.equal(report.totals['namespace-review'],1);
 assert.equal(report.totals.archived,1);
 assert.equal(report.totals['non-component'],5);
 assert.equal(report.totals['requires-inspection']??0,0);
});
