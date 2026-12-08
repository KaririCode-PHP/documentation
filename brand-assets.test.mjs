import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveBrandAssets,stitchAssets } from './brand-assets.mjs';
test('absent complete bundle has a deterministic existing fallback',()=>{
 const root=mkdtempSync(join(tmpdir(),'kc-brand-'));
 try{const result=resolveBrandAssets(root);assert.equal(result.mode,'fallback');assert.equal(Object.keys(result.workspaces).length,4);}
 finally{rmSync(root,{recursive:true,force:true});}
});
test('partial or modified bundle fails closed',()=>{
 const root=mkdtempSync(join(tmpdir(),'kc-brand-'));
 try{const dir=join(root,'brand','stitch');mkdirSync(dir,{recursive:true});assert.throws(()=>resolveBrandAssets(root),/Missing or invalid/);writeFileSync(join(dir,'hero-brazil.webp'),'invalid');assert.throws(()=>resolveBrandAssets(root),/integrity failure/);}
 finally{rmSync(root,{recursive:true,force:true});}
});
test('pinned optimized bundle contains five bounded assets',()=>{
 assert.equal(Object.keys(stitchAssets).length,5);
 assert.ok(Object.values(stitchAssets).reduce((sum,v)=>sum+v.bytes,0)<160000);
});
test('checked-in original artwork is verified if installed',()=>{
 const result=resolveBrandAssets(new URL('./public',import.meta.url).pathname);
 if(result.mode==='stitch'){assert.equal(result.panorama.width,1200);assert.equal(Object.keys(result.workspaces).length,4);}
});
