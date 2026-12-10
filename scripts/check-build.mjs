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
assert.ok(home.includes('kc-knowledge-panel')&&home.includes('id="pipeline"'),'knowledge pipeline panel');
for(const name of ['brasilia','mandacaru','cariri','arara-caninde','onca-pintada']){
 const path='/biomimicry/'+name+'.svg';
 if(brand.mode==='fallback'&&!['arara-caninde','onca-pintada'].includes(name))assert.ok(home.includes(path),'retained editorial art '+name);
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
assert.ok(home.includes('kc-nav')&&home.includes('kc-mobile-navigation'),'desktop and mobile portal navigation');
assert.ok(home.includes('<site-search'),'Starlight search in the portal header');
assert.ok(home.includes('data-kc-theme-switch')&&home.includes('role="switch"'),'light/dark switch in the portal header');
assert.ok(home.includes('src="/flags/brazil.svg"'),'Brazilian flag in the hero and footer');
const flag=await readFile(root+'/flags/brazil.svg','utf8');
assert.ok(flag.startsWith('<svg')&&/viewBox="-2100 -1470 4200 2940"/.test(flag)&&!/<(?:script|foreignObject)\b|\bon\w+=|href="(?!#)/i.test(flag),'inert national flag in the official 10:7 proportion');
assert.ok(home.includes('kc-secondary'),'real architecture action');
const order=['class="kc-hero','class="kc-pillars"','id="catalog"','id="pipeline"','id="component-index"','class="kc-site-footer"'].map(m=>home.indexOf(m));
assert.ok(order.every((at,i)=>at>=0&&(i===0||at>order[i-1])),'Stitch section order: hero, pillars, catalog, pipeline, index, footer');
assert.ok(!/fonts\.googleapis|cdn\.tailwindcss|lh3\.googleusercontent/.test(home),'no external fonts, CDN styles or remote artwork');
const panorama=await readFile(root+'/biomimicry/brazil-panorama.svg','utf8');
assert.ok(panorama.startsWith('<svg')&&panorama.length<24000,'bounded local panorama');
assert.ok(!/<(?:script|foreignObject)\b|\bhref=/i.test(panorama),'no executable or externally linked art');
const guide = await readFile(root+'/'+prefix+'documents/'+sha('README.md')+'/index.html','utf8');
assert.ok(guide.includes('Synthetic documentation'));
assert.ok(guide.includes('/'+prefix+'documents/'+sha('README.pt-br.md')+'/'),'translation navigation');
assert.ok(guide.includes('/portal-assets/'),'resolved raster reference');
const assets = await readdir(root+'/portal-assets');
assert.ok(assets.some(a=>/^[a-f0-9]{64}\.png$/.test(a)),'verified raster');
assert.ok(home.includes('<link rel="canonical" href="https://kariricode.org/"/>'),'canonical production origin');
assert.ok(home.includes('href="/favicon.ico"')&&home.includes('href="/apple-touch-icon.png"')&&!home.includes('favicon.svg'),'official favicon links');
for(const icon of ['favicon.ico','favicon-32x32.png','apple-touch-icon.png'])assert.ok((await readFile(root+'/'+icon)).length>0,'favicon file '+icon);
assert.ok((await readFile(root+'/robots.txt','utf8')).includes('Sitemap: https://kariricode.org/sitemap-index.xml'),'robots sitemap reference');
assert.ok((await readFile(root+'/sitemap-index.xml','utf8')).includes('https://kariricode.org/sitemap-0.xml'),'sitemap index');
const logos=[...home.matchAll(/<img class="kc-brand-(?:dark|light)" src="(\/_astro\/kariricode-logo-(?:dark|light)\.[\w-]+\.avif)"[^>]* alt="KaririCode"/g)].map(m=>m[1]);
assert.equal(logos.length,2,'official light and dark header logos');
for(const src of logos){
 const bytes=await readFile(root+src);
 assert.ok(bytes.subarray(4,12).toString('latin1')==='ftypavif'&&!['c2pa','jumb','Exif','xmpmeta','trainedAlgorithmicMedia'].some(m=>bytes.includes(m)),'metadata-free AVIF logo '+src);
}
console.log('Static output smoke checks passed.');
