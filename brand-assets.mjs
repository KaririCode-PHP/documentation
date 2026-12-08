import { readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const brandAssets = Object.freeze({
 'hero-brazil': {file:'brazil-panorama.webp',width:1200,height:670,bytes:88026,sha256:'72d41d147d1b2d1429e7dcdae75fc118a1e97665e6afacb590fe5c69e1070599'},
 ecosystem: {file:'vitoria-regia.webp',width:640,height:478,bytes:9606,sha256:'4b28c6b55321e31bece43f11244eddd8b3ee9f5657b7d5866aecd36eaf606cb0'},
 architecture: {file:'brasilia.webp',width:640,height:478,bytes:13770,sha256:'1a0776f6b02c105528ed81cd4522e3d6638dc7847ddff6369f393ac33ec488e7'},
 engineering: {file:'mandacaru.webp',width:640,height:478,bytes:15516,sha256:'f0a43f7a52bb0d992bff30706758741758471d981043ae6d562c555e27c46ec1'},
 observatory: {file:'cariri.webp',width:640,height:478,bytes:20128,sha256:'a004592c4c80392c5553032d9caa81d4ae3a8763f8ce21ad9932da700f9c5ae6'},
});
export function resolveBrandAssets(root){
 const dir=join(root,'brand');
 const fallback={panorama:{src:'/biomimicry/brazil-panorama.svg',width:720,height:292,raster:false},workspaces:{
  ecosystem:{src:'/brand/vitoria-regia-fallback.png',width:1200,height:896,raster:true},
  architecture:{src:'/biomimicry/brasilia.svg',width:160,height:100,raster:false},
  engineering:{src:'/biomimicry/mandacaru.svg',width:160,height:100,raster:false},
  observatory:{src:'/biomimicry/cariri.svg',width:160,height:100,raster:false},
 },mode:'fallback'};
 const directory=lstatSync(dir,{throwIfNoEntry:false});
 if(!directory)return fallback;
 if(!directory.isDirectory()||directory.isSymbolicLink())throw Error('Invalid brand asset directory');
 // Other brand files (including the fallback PNG) do not constitute a partial bundle.
 if(!Object.values(brandAssets).some(spec=>lstatSync(join(dir,spec.file),{throwIfNoEntry:false})))return fallback;
 const assets={};
 for(const [name,spec] of Object.entries(brandAssets)){
  const file=join(dir,spec.file);
  const info=lstatSync(file,{throwIfNoEntry:false});
  if(!info||!info.isFile()||info.isSymbolicLink())throw Error('Missing or invalid brand asset: '+spec.file);
  const data=readFileSync(file);
  if(data.length!==spec.bytes||createHash('sha256').update(data).digest('hex')!==spec.sha256)throw Error('Brand asset integrity failure: '+spec.file);
  assets[name]={src:'/brand/'+spec.file,width:spec.width,height:spec.height,raster:true};
 }
 return {mode:'original',panorama:assets['hero-brazil'],workspaces:{ecosystem:assets.ecosystem,architecture:assets.architecture,engineering:assets.engineering,observatory:assets.observatory}};
}
