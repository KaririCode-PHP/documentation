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
if(brand.mode==='fallback')assert.ok(home.includes('/biomimicry/stitch-vitoria-regia.png'),'original Stitch water lily fallback');
const lily=await readFile(root+'/biomimicry/stitch-vitoria-regia.png');
assert.equal(sha(lily),'8d32daf6c98402f3db77b16b71bc6fcc6d416f8cb96f21fd8e1189e69b00f3b9','exact original PNG');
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
