import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { resolveBrandAssets } from '../brand-assets.mjs';

const root = process.argv[2] ?? 'dist';
const sha = value => createHash('sha256').update(value).digest('hex');
const prefix = 'components/kariricode/fixture/snapshot-fixture/';
for (const path of ['index.html',prefix+'index.html',prefix+'architecture/index.html','architecture-explorer/index.html']) {
  const html = await readFile(root+'/'+path,'utf8');
  assert.ok(html.includes('KaririCode') || html.includes('Architecture Explorer'),path);
}
const home = await readFile(root+'/index.html','utf8');
assert.ok(home.includes('KaririCode Framework')&&home.includes('Born in Brazil. Open to the world.'),'framework-first institutional homepage');
assert.ok(home.includes('Ecosystem Explorer'),'engineering workspace navigation');
assert.ok(home.includes('kariricode/fixture'),'source-projected inventory');
const brand=resolveBrandAssets(root);
assert.ok(home.includes(brand.panorama.src),'verified Brazilian panorama');
for(const art of Object.values(brand.workspaces))assert.ok(home.includes(art.src),'admitted workspace art '+art.src);
assert.ok(home.includes('kc-knowledge-panel'),'knowledge pipeline panel');
for(const name of ['brasilia','mandacaru','cariri','arara-caninde','onca-pintada']){
 const path='/biomimicry/'+name+'.svg';
 if(brand.mode==='fallback'||['arara-caninde','onca-pintada'].includes(name))assert.ok(home.includes(path),'retained editorial art '+name);
 const bytes=await readFile(root+path,'utf8');
 assert.ok(bytes.startsWith('<svg')&&!/<(?:script|foreignObject)\b|\bhref=/i.test(bytes),'local inert SVG '+name);
}
if(brand.mode==='fallback')assert.ok(home.includes('/brand/vitoria-regia-fallback.avif'),'original Stitch water lily fallback');
const lily=await readFile(root+'/brand/vitoria-regia-fallback.avif');
assert.equal(sha(lily),'5e325bc999c22f8fbcc0bef287de390c55b3fc7451182b38178cc114b2ebd493','exact metadata-free AVIF fallback');
for(const name of (await readdir(root+'/brand')).filter(n=>n!=='manifest.json')){
 const bytes=await readFile(root+'/brand/'+name);
 assert.ok(name.endsWith('.avif')&&bytes.subarray(4,12).toString('latin1')==='ftypavif','AVIF brand image '+name);
 assert.ok(!['c2pa','jumb','Exif','xmpmeta','trainedAlgorithmicMedia'].some(m=>bytes.includes(m)),'no embedded metadata in '+name);
}
assert.ok(home.includes('kc-task-section'),'task-first navigation');
assert.ok(home.includes('kc-mobile-navigation'),'native mobile navigation');
assert.ok(home.includes('kc-secondary'),'real architecture action');
assert.ok(home.indexOf('kc-task-section')<home.indexOf('id="components"')&&home.indexOf('id="components"')<home.indexOf('kc-inventory-summary'),'technical tasks and catalog precede inventory');
const panorama=await readFile(root+'/biomimicry/brazil-panorama.svg','utf8');
assert.ok(panorama.startsWith('<svg')&&panorama.length<24000,'bounded local panorama');
assert.ok(!/<(?:script|foreignObject)\b|\bhref=/i.test(panorama),'no executable or externally linked art');
const guide = await readFile(root+'/'+prefix+'documents/'+sha('README.md')+'/index.html','utf8');
assert.ok(guide.includes('Synthetic documentation'));
assert.ok(guide.includes('/'+prefix+'documents/'+sha('README.pt-br.md')+'/'),'translation navigation');
assert.ok(guide.includes('/portal-assets/'),'resolved raster reference');
const assets = await readdir(root+'/portal-assets');
assert.ok(assets.some(a=>/^[a-f0-9]{64}\.png$/.test(a)),'verified raster');
console.log('Static output smoke checks passed.');
