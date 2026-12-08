import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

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
console.log('Verified '+routes+' real component routes and portal entry points.');
