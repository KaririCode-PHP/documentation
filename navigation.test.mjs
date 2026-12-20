import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNavigation, contextualComponent } from './navigation.mjs';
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

test('sidebar shows only the package and version of the active route', () => {
  const snapshot = 'a'.repeat(40);
  const later = {...page('', 'overview'), route: {...page('', 'overview').route, version: snapshot, path: '/components/kariricode/demo/'+snapshot+'/'}};
  const nav = buildNavigation([page('','overview'), page('api/','api'), later]);
  const selected = contextualComponent(root+'api/symbol/', nav);
  assert.equal(selected.package, 'kariricode/demo');
  assert.equal(selected.active, root+'api/');
  assert.deepEqual(selected.items.map(item => item.link), [root, root+'api/']);
  assert.equal(contextualComponent('/pt-br'+later.route.path, nav).active, later.route.path);
  assert.equal(contextualComponent('/api/', nav), null);
});
