import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createContentMap, resolveDocumentLinks, resolveReference } from './content-experience.mjs';
import { safeMarkdown } from './safe-markdown.mjs';

const base='/components/kariricode/demo/v1.0.0/';
const route=(source,path,locale)=>({source,path:base+path+'/',locale,package:'kariricode/demo',version:'v1.0.0'});
const page=r=>({route:r,content:{format:'markdown'}});
const en=route('docs/guide.en.md','documents/a','en');
const pt=route('docs/guide.pt-br.md','documents/b','pt-BR');
const png=Buffer.from([137,80,78,71,13,10,26,10,0]);
const digest=createHash('sha256').update(png).digest('hex');
const bundle={catalog:{components:[en]},assets:[{path:'docs/assets/chart.png',sha256:digest,extension:'png',base64:png.toString('base64')}]};
test('maps same-version translations and relative documents/assets',()=>{
  const map=createContentMap([bundle],[page(en),page(pt)]);
  const context=map.contexts[en.path.slice(1,-1)+'.md'];
  assert.deepEqual(context.alternatives,[{locale:'pt-BR',path:pt.path}]);
  assert.equal(resolveReference('guide.pt-br.md#topic',context),pt.path+'#topic');
  assert.equal(resolveReference('assets/chart.png',context,true),'/portal-assets/'+digest+'.png');
  assert.equal(resolveReference('../outside.md',context),null);
  assert.equal(resolveReference('%2fetc/passwd',context),null);
  assert.equal(resolveReference('https://example.com/x',context,true),null);
  assert.equal(map.files.size,1);
});
test('rejects asset mismatch and preserves safe AST links and local images',()=>{
  assert.throws(()=>createContentMap([{...bundle,assets:[{...bundle.assets[0],sha256:'0'.repeat(64)}]}],[page(en)]),/digest/);
  const {contexts}=createContentMap([bundle],[page(en),page(pt)]);
  const tree={children:[{type:'link',url:'guide.pt-br.md',children:[{type:'text',value:'PT'}]},{type:'image',url:'assets/chart.png',alt:'chart'},{type:'image',url:'https://example.com/x',alt:'remote'},{type:'html',value:'<script>x</script>'}]};
  safeMarkdown({contexts})(tree,{path:'/tmp/src/content/docs/'+en.path.slice(1,-1)+'.md'});
  assert.equal(tree.children[0].url,pt.path);
  assert.equal(tree.children[1].type,'image');
  assert.equal(tree.children[2].type,'text');
  assert.equal(tree.children[3].type,'text');
});
test('a link to a source file reaches the API page of its one declaration',()=>{
  const api=(source,path)=>({route:{...route(source,path),kind:'api-candidate'},content:{format:'api-reference'}});
  const map=createContentMap([bundle],[page(en),api('src/Runner.php','api/b'),api('src/Pair.php','api/c'),api('src/Pair.php','api/d')]);
  const context=map.contexts[en.path.slice(1,-1)+'.md'];
  assert.equal(resolveReference('../src/Runner.php',context),base+'api/b/');
  assert.equal(resolveReference('../src/Pair.php',context),null);   // two declarations: which one is not said
});
test('repository-relative links of a document become the portal pages they resolve to',()=>{
  const index=route('docs/README.md','documents/c');
  const api={route:{...route('src/Runner.php','api/b'),kind:'api-candidate'},content:{format:'api-reference'}};
  const {contexts}=createContentMap([bundle],[page(en),page(index),api]);
  const markdown=[
    'See [the guides](README.md#guides), [Runner](../src/Runner.php) and [PHP](https://www.php.net/).',
    '',
    '| Guide | About |',
    '| --- | --- |',
    '| [Index](README.md) | `[kept](README.md)` |',
    '',
    '[runner]: ../src/Runner.php',
    '',
    '```php',
    '// [not a link](README.md)',
    '```',
    '',
    '[Unknown](missing.md)',
  ].join('\n');
  const result=resolveDocumentLinks(markdown,contexts[en.path.slice(1,-1)+'.md']);
  assert.match(result,/\[the guides\]\(\/components\/kariricode\/demo\/v1\.0\.0\/documents\/c\/#guides\)/);
  assert.match(result,/\[Runner\]\(\/components\/kariricode\/demo\/v1\.0\.0\/api\/b\/\)/);
  assert.match(result,/\[PHP\]\(https:\/\/www\.php\.net\/\)/);
  assert.match(result,/\| \[Index\]\(\/components\/kariricode\/demo\/v1\.0\.0\/documents\/c\/\) \| `\[kept\]\(README\.md\)` \|/);
  assert.match(result,/\[runner\]: \/components\/kariricode\/demo\/v1\.0\.0\/api\/b\//);
  assert.match(result,/\/\/ \[not a link\]\(README\.md\)/);
  assert.match(result,/\[Unknown\]\(missing\.md\)/);
  assert.equal(resolveDocumentLinks(markdown,null),markdown);
});
test('a task list says its state in text, not with nameless checkboxes',()=>{
  const item=(checked,value)=>({type:'listItem',checked,children:[{type:'paragraph',children:[{type:'text',value}]}]});
  const tree={type:'root',children:[{type:'list',children:[item(true,'Scope agreed'),item(false,'Gate in CI'),item(null,'A plain item')]}]};
  safeMarkdown()(tree);
  const [done,open,plain]=tree.children[0].children;
  assert.deepEqual([done.checked,open.checked,plain.checked],[null,null,null]);
  assert.equal(done.children[0].children.map(c=>c.value).join(''),'☑ Scope agreed');
  assert.equal(open.children[0].children.map(c=>c.value).join(''),'☐ Gate in CI');
  assert.equal(plain.children[0].children.map(c=>c.value).join(''),'A plain item');
});
