import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { arfaLabel } from '../conformance.mjs';
import { arfaSummary } from '../arfa/summary.mjs';

const [workspace,dist='dist']=process.argv.slice(2);
if(!workspace)throw Error('Expected acceptance workspace');
const report=JSON.parse(await readFile(join(workspace,'acceptance.json'),'utf8'));
assert.equal(report.passed,true);
const manifest=JSON.parse(await readFile(join(workspace,'knowledge','manifest.json'),'utf8'));
let routes=0;
for(const component of manifest.components){
  const bundle=JSON.parse(await readFile(join(workspace,'knowledge',component.pages),'utf8'));
  assert.equal(bundle.passed,true);
  for(const route of bundle.catalog.routes){
    assert.match(route.path,/^\/components\/[a-z0-9][a-z0-9_.-]*\/[a-z0-9][a-z0-9_.-]*\/[a-zA-Z0-9][a-zA-Z0-9_.-]*(?:\/(?:api|architecture|traceability|evidence|documents)(?:\/[a-f0-9]{64})?)?\/$/);
    assert.ok(!route.path.split('/').some(p=>p==='.'||p==='..'));
    const output=join(dist,route.path.slice(1),'index.html');
    assert.ok((await stat(output)).isFile(),output);
    routes++;
  }
}
for(const path of ['index.html','architecture-explorer/index.html','centers/ecosystem/index.html','centers/architecture/index.html','centers/engineering/index.html','centers/observatory/index.html','pt-br/index.html'])assert.ok((await stat(join(dist,path))).isFile());
// ARFA: the published levels are the declarations the acceptance recorded, and
// the package table of arfa.kariricode.org agrees with them in both languages.
const model=JSON.parse(await readFile(new URL('../generated-portal-model.json',import.meta.url),'utf8'));
const recorded=new Map(report.components.map(c=>[c.package,c.arfa]));
for(const c of model.components){
  assert.ok(recorded.has(c.package),'Component missing from the acceptance report: '+c.package);
  assert.deepEqual(c.arfa,recorded.get(c.package),'Published ARFA level differs from the recorded declaration: '+c.package);
}
const declared=model.components.filter(c=>c.arfa).map(c=>c.package).sort();
for(const locale of ['en','pt-BR']){
  const summary=arfaSummary(locale);
  for(const item of summary.packages.items){
    const component=model.components.find(c=>c.package===item.package);
    assert.ok(component?.arfa,`The ARFA page (${locale}) lists ${item.package}, which declares no level in its admitted source`);
    assert.deepEqual([component.arfa.version,component.arfa.level],[summary.version,item.level],`The ARFA page (${locale}) gives ${item.package} another level than its source declares`);
  }
  assert.deepEqual(summary.packages.items.map(i=>i.package).sort(),declared,`The ARFA page (${locale}) does not list exactly the components that declare a level`);
}
const center=await readFile(join(dist,'centers/architecture/index.html'),'utf8');
for(const c of model.components.filter(c=>c.arfa))assert.ok(center.includes(arfaLabel(c.arfa)),'Architecture Center without the declared level of '+c.package);
// The real pages bring Expressive Code's ec.<hash>.css and .js into _astro/: every file there
// has a content hash in its name, and the server must cache it for a year.
const { CACHE, cacheControl } = await import('../geo-integration.mjs');
const assets=(await readdir(join(dist,'_astro'),{withFileTypes:true})).filter(e=>e.isFile()&&e.name!=='.htaccess').map(e=>e.name);
for(const name of assets)assert.equal(cacheControl(name),CACHE.immutable,'a year of cache for _astro/'+name);
assert.ok(assets.some(name=>/^ec\./.test(name)),'Expressive Code assets in _astro/');
console.log('Verified '+routes+' real component routes and portal entry points; '+declared.length+' declared ARFA levels match the sources and the ARFA page.');

const {packages}=await import('../directory.mjs');
for(const prefix of ['', 'pt-br/']){
  const directory=await readFile(join(dist,prefix,'libraries/index.html'),'utf8');
  const apiIndex=await readFile(join(dist,prefix,'api/index.html'),'utf8');
  for (const group of ['kernel','api','data','input','access','runtime','delivery','tools']) {
    assert.ok(directory.includes('id="category-'+group+'"') && apiIndex.includes('id="category-'+group+'"'), 'Categorized directory and API index');
  }
  for(const pkg of packages){
    const path=prefix+'libraries/'+pkg.repo+'/';
    assert.ok(directory.includes('href="/'+path+'"'),'Catalog link for '+path);
    assert.ok(apiIndex.includes('href="/'+path+'"'),'API index fallback guide for '+path);
    const html=await readFile(join(dist,path,'index.html'),'utf8');
    assert.ok(html.includes(pkg.base+'/blob/'+pkg.revision+'/'+pkg.source),'Source for '+path);
    for(const ref of pkg.cases) assert.ok(html.includes(pkg.test+'#L'+ref.line),'Test case in '+path);
  }
}
console.log('Verified '+packages.length*2+' bilingual package guides.');
