import { existsSync, readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const stitchAssets = Object.freeze({
 'hero-brazil': {width:1200,height:670,bytes:88026,sha256:'72d41d147d1b2d1429e7dcdae75fc118a1e97665e6afacb590fe5c69e1070599'},
 ecosystem: {width:640,height:478,bytes:9606,sha256:'4b28c6b55321e31bece43f11244eddd8b3ee9f5657b7d5866aecd36eaf606cb0'},
 architecture: {width:640,height:478,bytes:13770,sha256:'1a0776f6b02c105528ed81cd4522e3d6638dc7847ddff6369f393ac33ec488e7'},
 engineering: {width:640,height:478,bytes:15516,sha256:'f0a43f7a52bb0d992bff30706758741758471d981043ae6d562c555e27c46ec1'},
 observatory: {width:640,height:478,bytes:20128,sha256:'a004592c4c80392c5553032d9caa81d4ae3a8763f8ce21ad9932da700f9c5ae6'},
});
export function resolveBrandAssets(root){
 const dir=join(root,'brand','stitch');
 const fallback={panorama:{src:'/biomimicry/brazil-panorama.svg',width:720,height:292,raster:false},workspaces:{
  ecosystem:{src:'/biomimicry/stitch-vitoria-regia.png',width:1200,height:896,raster:true},
  architecture:{src:'/biomimicry/brasilia.svg',width:160,height:100,raster:false},
  engineering:{src:'/biomimicry/mandacaru.svg',width:160,height:100,raster:false},
  observatory:{src:'/biomimicry/cariri.svg',width:160,height:100,raster:false},
 },mode:'fallback'};
 if(!existsSync(dir))return fallback;
 if(!lstatSync(dir).isDirectory()||lstatSync(dir).isSymbolicLink())throw Error('Invalid Stitch asset directory');
 const assets={};
 for(const [name,spec] of Object.entries(stitchAssets)){
  const file=join(dir,name+'.webp');
  if(!existsSync(file)||!lstatSync(file).isFile()||lstatSync(file).isSymbolicLink())throw Error('Missing or invalid Stitch asset: '+name);
  const data=readFileSync(file);
  if(data.length!==spec.bytes||createHash('sha256').update(data).digest('hex')!==spec.sha256)throw Error('Stitch asset integrity failure: '+name);
  assets[name]={src:'/brand/stitch/'+name+'.webp',width:spec.width,height:spec.height,raster:true};
 }
 return {mode:'stitch',panorama:assets['hero-brazil'],workspaces:{ecosystem:assets.ecosystem,architecture:assets.architecture,engineering:assets.engineering,observatory:assets.observatory}};
}
