import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNavigation } from './navigation.mjs';
const root='/components/kariricode/demo/v1.0.0/';
function page(path,kind,format='navigation'){return {route:{package:'kariricode/demo',version:'v1.0.0',path:root+path,kind},content:{format}}}
test('global navigation scales with versions rather than all declarations',()=>{
  const pages=[page('','overview'),page('api/','api'),page('architecture/','architecture','architecture'),...Array.from({length:500},(_,i)=>page('api/'+i+'/','api-candidate','api-reference')),page('documents/readme/','overview','markdown')];
  const sidebar=buildNavigation(pages);
  const group=sidebar[1].items[0].items[0];
  assert.deepEqual(group.items.map(i=>i.link),[root,root+'api/',root+'architecture/']);
  assert.deepEqual(sidebar,buildNavigation([...pages].reverse()));
  assert.equal(JSON.stringify(sidebar).includes('documents/readme'),false);
});
