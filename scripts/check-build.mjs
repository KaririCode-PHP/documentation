import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { journalHighlights } from '../journal-discovery.mjs';
import { resolveBrandAssets } from '../brand-assets.mjs';
import { tutorialPages } from '../tutorials.mjs';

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
assert.ok(home.includes('class="brazil-link"')&&home.includes('class="kc-flag"')&&home.includes('class="kc-flag-sm"'),'Brazil link and flags in the hero and footer');
const flag=await readFile(root+'/flags/brazil.svg','utf8');
assert.ok(flag.startsWith('<svg')&&/viewBox="-2100 -1470 4200 2940"/.test(flag)&&!/<(?:script|foreignObject)\b|\bon\w+=|href="(?!#)/i.test(flag),'inert national flag in the official 10:7 proportion');
assert.ok(home.includes('kc-secondary'),'library catalog action');
const order=['class="kc-hero','id="paths"','id="one-rule"','id="skeletons"','id="catalog"','id="journal"','class="kc-pillars"','id="pipeline"','id="component-index"','class="kc-site-footer"'].map(m=>home.indexOf(m));
assert.ok(order.every((at,i)=>at>=0&&(i===0||at>order[i-1])),'Stitch section order: hero, paths, rule, skeletons, catalog, journal, pillars, pipeline, index, footer');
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
// Search, answer engines and server (geo-integration.mjs, src/route-seo.ts).
const { INDEXNOW_KEY, ogImage, ORGANIZATION } = await import('../site-identity.mjs');
const jsonld = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? 'null');
assert.ok(jsonld?.['@graph']?.some(n=>n['@type']==='Organization')&&jsonld['@graph'].some(n=>n['@type']==='WebSite'),'home JSON-LD with Organization and WebSite');
assert.ok(home.includes('<title>KaririCode Framework for PHP applications and APIs</title>'),'home title by the title rule');
assert.ok(home.includes('property="og:image" content="'+ogImage('en').url+'"')&&home.includes('name="twitter:card" content="summary_large_image"'),'share card');
assert.ok((await readFile(root+ogImage('en').path)).subarray(0,2).toString('hex')==='ffd8'&&(await readFile(root+ogImage('pt-BR').path)).length>0,'share card files');
assert.ok((await readFile(root+ORGANIZATION.logo.path)).subarray(1,4).toString('latin1')==='PNG','organization logo PNG');
assert.ok(home.includes('hreflang="pt-BR" href="https://kariricode.org/pt-br/"'),'hreflang to the Portuguese landing');
const pt = await readFile(root+'/pt-br/index.html','utf8');
assert.ok(/<html lang="pt-BR"/.test(pt)&&pt.includes('content="pt_BR"'),'Portuguese landing in pt-BR');
assert.ok(/<meta http-equiv="Content-Security-Policy" content="[^"]*script-src 'self' 'wasm-unsafe-eval' 'sha256-/.test(home),'hash-based CSP in every page');
const htaccess = await readFile(root+'/.htaccess','utf8');
assert.ok(htaccess.includes('Content-Security-Policy')&&htaccess.includes("frame-ancestors 'none'")&&htaccess.includes('Strict-Transport-Security'),'security headers');
assert.ok(htaccess.includes('RewriteCond %{HTTP_HOST} ^www\\.kariricode\\.org$ [NC]'),'www redirect');
assert.ok((await readFile(root+'/_astro/.htaccess','utf8')).includes('immutable'),'immutable hashed assets');
// Every file Astro writes to _astro/ has a content hash in its name, so the root .htaccess,
// whose <FilesMatch> tiers outrank _astro/.htaccess, must give it a year.
const { CACHE, cacheControl } = await import('../geo-integration.mjs');
for (const entry of await readdir(root+'/_astro',{withFileTypes:true})) if (entry.isFile() && entry.name !== '.htaccess') assert.equal(cacheControl(entry.name),CACHE.immutable,'a year of cache for _astro/'+entry.name);
const robots = await readFile(root+'/robots.txt','utf8');
assert.ok(robots.includes('User-agent: OAI-SearchBot')&&robots.includes('User-agent: Claude-SearchBot')&&!/^Disallow:\s*\/\s*$/m.test(robots),'search and answer crawlers allowed');
const llms = await readFile(root+'/llms.txt','utf8');
assert.ok(llms.startsWith('# KaririCode\n\n> ')&&llms.includes('](https://kariricode.org/'+prefix+')'),'llms.txt map');
assert.ok((await readFile(root+'/llms-full.txt','utf8')).includes('Synthetic documentation'),'llms-full.txt');
const twin = await readFile(root+'/'+prefix+'documents/'+sha('README.md')+'/index.html.md','utf8');
assert.ok(twin.startsWith('# Fixture guide\n\n> ')&&twin.includes('Synthetic documentation'),'Markdown twin of a generated page');
assert.equal((await readFile(root+'/'+INDEXNOW_KEY+'.txt','utf8')).trim(),INDEXNOW_KEY,'IndexNow key file');
assert.ok((await readFile(root+'/accessibility/index.html','utf8')).includes('WCAG 2.2')&&(await readFile(root+'/pt-br/acessibilidade/index.html','utf8')).includes('NBR 17225'),'accessibility statements');
assert.ok(home.includes('href="/accessibility/"'),'accessibility statement linked from the home footer');
for (const [prefix, locale, pages] of [
  ['/', 'en', ['privacy/', 'terms/']],
  ['/pt-br/', 'pt-BR', ['privacidade/', 'termos-de-uso/']],
]) {
  const localeHome = await readFile(root+prefix+'index.html','utf8');
  for (const path of pages) {
    assert.ok(localeHome.includes('href="'+prefix+path+'"'),'legal page linked from the '+locale+' footer');
    const page = await readFile(root+prefix+path+'index.html','utf8');
    assert.ok(page.includes('lang="'+locale+'"') && page.includes('mailto:support@kariricode.org'),'localized page with a private contact');
    assert.equal((page.match(/<h1\b/g)??[]).length,1,'one legal heading');
  }
}
assert.equal((guide.match(/<h1\b/g)??[]).length,1,'one heading per document page');
console.log('Static output smoke checks passed.');

const catalog = JSON.parse(await readFile(new URL('../generated-journal.json', import.meta.url), 'utf8'));
assert.ok(catalog.every(entry => entry.journey?.episodeId), 'each listed edition meets the journey admission contract');
for (const [prefix, locale] of [['/', 'en'], ['/pt-br/', 'pt-BR']]) {
  const checkout = catalog.filter(entry => entry.locale === locale && entry.journey.id === 'pedido-confirmado');
  assert.equal(checkout.length, 3, 'three rendered checkout episodes per locale');
  for (const entry of checkout) {
    const page = await readFile(root+entry.url+'index.html','utf8');
    for (const peer of checkout) assert.ok(page.includes('href="'+peer.url+'"'), 'checkout path reachable from any episode');
    assert.ok(page.includes('aria-current="step"'),'current chapter identified');
  }
}
assert.ok(catalog.length, 'Journal catalog must not be empty');
for (const [prefix, locale] of [['/', 'en'], ['/pt-br/', 'pt-BR']]) {
  const landing = await readFile(root+prefix+'index.html','utf8');
  const journal = prefix+'journal/';
  assert.ok(landing.includes('href="'+journal+'"'), journal);
  const shelf = await readFile(root+journal+'index.html','utf8');
  const entries = catalog.filter(entry => entry.locale === locale);
  assert.ok(entries.length, locale+' Journal must not be empty');
  const highlights = new Set(journalHighlights(entries).map(entry => entry.url));
  for (const entry of entries) {
    const path = journal+entry.key+'/';
    assert.equal(entry.url, path, entry.key);
    assert.equal(landing.includes('href="'+path+'"'), highlights.has(path), path+' home highlight');
    assert.ok(shelf.includes('href="'+path+'"'), path+' index link');
    const article = await readFile(root+path+'index.html','utf8');
    assert.ok(article.includes('class="journal-reader not-content') && /<p(?:\s[^>]*)?>\s*[^<\s]/.test(article.slice(article.indexOf('class="journal-reader not-content'))), path+' readable article');
    const interactive = entry.interactive !== false;
    for (const marker of ['id="diagram"', 'id="story"', '/journal-assets/player.js', '/journal-assets/svg.min.js']) {
      assert.equal(article.includes(marker), interactive, path+' '+marker);
    }
    assert.equal(article.includes('/journal-assets/copy.js'), entry.copyControls === true, path+' copy controls');
    const pair = catalog.find(other => other.key === entry.key && other.locale !== locale);
    assert.ok(pair, path+' translation exists');
    assert.ok(article.includes('href="'+pair.url+'"') && article.includes('hreflang="'+pair.locale+'"'), path+' translated route');
  }
}
console.log('Journal catalog output checks passed.');

// What readers build and run: the tutorials, the projects and the skeletons of Examples (tutorials.mjs).
const { tutorials, runnable, skeletons } = JSON.parse(await readFile(new URL('../generated-tutorials.json', import.meta.url), 'utf8'));
for (const tutorial of tutorials) {
  const prefix = tutorial.locale === 'en' ? '/' : '/pt-br/';
  const landing = await readFile(root+prefix+'index.html','utf8');
  const shelf = await readFile(root+prefix+'journal/index.html','utf8');
  const peer = tutorials.find(other => other.name === tutorial.name && other.locale !== tutorial.locale);
  for (const [index, page] of tutorialPages(tutorial).entries()) {
    const html = await readFile(root+page.url+'index.html','utf8');
    assert.ok(html.includes('data-examples-revision="'+tutorial.revision+'"'), page.url+' states its Examples revision');
    const panels = page.steps.flatMap(step => step.blocks).filter(({ type }) => !['prose', 'figure'].includes(type));
    assert.deepEqual([...html.matchAll(/data-block="(\w+)"/g)].map(([, type]) => type), panels.map(({ type }) => type), page.url+' shows each recorded block');
    assert.ok(tutorial.chapters.every(({ url }) => html.includes('href="'+url+'"')), page.url+' links every chapter');
    assert.ok(html.includes('href="'+tutorialPages(peer)[index].url+'"'), page.url+' translated route');
    if (page !== tutorial) assert.ok([landing, shelf].every(from => from.includes('href="'+page.url+'"')), page.url+' reachable from the home and the index');
  }
  for (const { path, url } of runnable) assert.ok(shelf.includes('data-project="'+path+'"') && shelf.includes('href="'+url+'"'), path+' in '+prefix+'journal/');
  assert.deepEqual([...landing.matchAll(/class="rule-case" data-status="(\d+)"/g)].map(([, status]) => status), ['200', '422', '404', '412', '403'], 'five situations in '+prefix);
  const number = new Intl.NumberFormat(tutorial.locale === 'en' ? 'en-US' : 'pt-BR');
  for (const request of ['health', 'accepted', 'refused']) for (const cost of Object.values(skeletons[request])) assert.ok(landing.includes('>'+number.format(cost)+'<'), 'measured cost '+cost+' in '+prefix);
}
console.log('Tutorial output checks passed.');

for (const prefix of ['', 'pt-br/']) {
  const aiPath = '/' + prefix + 'ai/';
  const landing = await readFile(root + aiPath + 'index.html', 'utf8');
  const homepage = await readFile(root + '/' + prefix + 'index.html', 'utf8');
  assert.ok(homepage.includes('id="ai-engineering"') && homepage.includes('href="' + aiPath + '"'), 'AI home highlight and navigation');
  assert.equal([...landing.matchAll(/<h1\b/g)].length, 1, 'one visible page heading');
  assert.equal([...landing.matchAll(/data-ai-component=/g)].length, 4, 'four scoped AI components');
  assert.ok(landing.includes('kcode agent:skill') && landing.includes('kcode mcp') && landing.includes('kcode quality'));
  assert.ok(landing.includes('href="https://kariricode.org/' + (prefix ? 'ai/' : 'pt-br/ai/') + '"'), 'AI alternate language');
}
