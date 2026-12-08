import test from 'node:test';
import assert from 'node:assert/strict';
import { projectPortal } from './portal-model.mjs';
test('projects observed metrics without inventing missing evidence or counting README as a component',()=>{
 const route={package:'kariricode/demo',version:'v1.0.0',path:'/components/kariricode/demo/v1.0.0/',kind:'overview',source:null};
 const pages=[{route,content:{format:'navigation'}},{route:{...route,path:route.path+'documents/x/',source:'README.md',locale:'en'},content:{format:'markdown'}},{route:{...route,path:route.path+'architecture/',kind:'architecture'},content:{format:'architecture',report:{edges:[{}],cycles:[]}}}];
 const m=projectPortal(pages,true);
 assert.equal(m.components.length,1);assert.equal(m.totals.routes,3);assert.equal(m.totals.documents,1);assert.equal(m.totals.edges,1);assert.equal(m.totals.evidence,0);assert.equal(m.components[0].api,null);assert.equal(m.mode,'preview');
});
