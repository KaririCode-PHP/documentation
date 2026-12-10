import { readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const brandAssets = Object.freeze({
 'hero-brazil': {file:'brazil-panorama.avif',width:1200,height:670,bytes:66526,sha256:'09c7e44ddea515439d6c8021fea60ad3f48976f6cba0448af6fd26a0aa8b1c9a'},
 ecosystem: {file:'vitoria-regia.avif',width:640,height:478,bytes:8759,sha256:'c5f8ab35a227da3d2802d4efb84480957ff69da7d0bb966188c18e74706b358d'},
 architecture: {file:'brasilia.avif',width:640,height:478,bytes:9663,sha256:'e1f30b1411a68aaca9e77ff5fa671dcc6b7efaf878b08efd263680e0aaf535d0'},
 engineering: {file:'mandacaru.avif',width:640,height:478,bytes:12720,sha256:'ec49c8278399eb4800e80ea43641abb6f114e2335e2c125ba1091d7bae6c0c99'},
 observatory: {file:'cariri.avif',width:640,height:478,bytes:19153,sha256:'7566d23fd1f9d599ff63a50fc1adc9b40645fd727445c82b48f54eef8a1d660f'},
});
export function resolveBrandAssets(root){
 const dir=join(root,'brand');
 const fallback={panorama:{src:'/biomimicry/brazil-panorama.svg',width:720,height:292,raster:false},workspaces:{
  ecosystem:{src:'/brand/vitoria-regia-fallback.avif',width:1200,height:896,raster:true},
  architecture:{src:'/biomimicry/brasilia.svg',width:160,height:100,raster:false},
  engineering:{src:'/biomimicry/mandacaru.svg',width:160,height:100,raster:false},
  observatory:{src:'/biomimicry/cariri.svg',width:160,height:100,raster:false},
 },mode:'fallback'};
 const directory=lstatSync(dir,{throwIfNoEntry:false});
 if(!directory)return fallback;
 if(!directory.isDirectory()||directory.isSymbolicLink())throw Error('Invalid brand asset directory');
 // Other brand files (including the fallback image) do not constitute a partial bundle.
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
