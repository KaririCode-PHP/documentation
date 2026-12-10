import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveBrandAssets,brandAssets } from './brand-assets.mjs';
function temporary(run){
 const root=mkdtempSync(join(tmpdir(),'kc-brand-'));
 try{run(root);}finally{rmSync(root,{recursive:true,force:true});}
}
test('absent bundle has a deterministic existing fallback',()=>temporary(root=>{
 const result=resolveBrandAssets(root);
 assert.equal(result.mode,'fallback');
 assert.equal(Object.keys(result.workspaces).length,4);
 assert.equal(result.workspaces.ecosystem.src,'/brand/vitoria-regia-fallback.avif');
}));
test('unrelated files in public/brand do not trigger partial-bundle rejection',()=>temporary(root=>{
 const dir=join(root,'brand');mkdirSync(dir);
 writeFileSync(join(dir,'vitoria-regia-fallback.avif'),'placeholder');
 assert.equal(resolveBrandAssets(root).mode,'fallback');
}));
test('partial, modified and symbolic-link assets fail closed',()=>temporary(root=>{
 const dir=join(root,'brand');mkdirSync(dir);
 const file=join(dir,brandAssets['hero-brazil'].file);
 symlinkSync(join(dir,'missing.avif'),file);
 assert.throws(()=>resolveBrandAssets(root),/Missing or invalid brand asset/);
 rmSync(file);
 writeFileSync(file,'invalid');
 assert.throws(()=>resolveBrandAssets(root),/integrity failure/);
}));
test('brand assets use five unique flat public filenames and a bounded payload',()=>{
 const specs=Object.values(brandAssets);
 assert.equal(specs.length,5);
 assert.equal(new Set(specs.map(v=>v.file)).size,5);
 assert.ok(specs.every(v=>/^[a-z-]+\.avif$/.test(v.file)));
 assert.ok(specs.reduce((sum,v)=>sum+v.bytes,0)<160000);
});
test('checked-in original artwork is verified if installed',()=>{
 const result=resolveBrandAssets(fileURLToPath(new URL('./public',import.meta.url)));
 if(result.mode==='original'){
  assert.equal(result.panorama.src,'/brand/brazil-panorama.avif');
  assert.equal(result.panorama.width,1200);
  assert.equal(Object.keys(result.workspaces).length,4);
  assert.ok(Object.values(result.workspaces).every(a=>a.src.startsWith('/brand/')));
 }
});
test('header logo variants are AVIF without embedded metadata',()=>{
 for(const name of ['kariricode-logo-dark.avif','kariricode-logo-light.avif']){
  const data=readFileSync(fileURLToPath(new URL('./src/assets/'+name,import.meta.url)));
  assert.equal(data.subarray(4,12).toString('latin1'),'ftypavif',name);
  for(const marker of ['c2pa','jumb','Exif','xmpmeta','trainedAlgorithmicMedia'])assert.ok(!data.includes(marker),name+' contains '+marker);
 }
});
test('checked-in brand images are AVIF without embedded metadata',()=>{
 const dir=fileURLToPath(new URL('./public/brand/',import.meta.url));
 const images=readdirSync(dir).filter(name=>name!=='manifest.json');
 assert.ok(images.length>=6);
 for(const name of images){
  const data=readFileSync(join(dir,name));
  assert.match(name,/^[a-z-]+\.avif$/,name);
  assert.equal(data.subarray(4,12).toString('latin1'),'ftypavif',name);
  for(const marker of ['c2pa','jumb','Exif','xmpmeta','trainedAlgorithmicMedia'])assert.ok(!data.includes(marker),name+' contains '+marker);
 }
});
