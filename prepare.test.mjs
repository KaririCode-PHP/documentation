import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { prepare } from './prepare.mjs';
import { safeMarkdown } from './safe-markdown.mjs';

function bundle(version='v1.0.0', published=true) {
  const prefix='/components/kariricode/demo/'+version+'/';
  const route={path:prefix,package:'kariricode/demo',version,kind:'overview',title:'Demo'};
  const content='# Guide\n\nA searchable document.';
  const doc={...route,path:prefix+'documents/'+'a'.repeat(64)+'/',kind:'document',title:'Guide',source:'README.md',sha256:createHash('sha256').update(content).digest('hex')};
  return {schemaVersion:'1.0',passed:true,catalog:{passed:true,publicationRequired:published,routes:[route,doc]},pages:[
    {route,content:{format:'navigation'}},{route:doc,content:{format:'markdown',text:content}}
  ]};
}
test('prepares deterministic versioned docs and preserves verified Markdown',()=>{
  const files=prepare([bundle(),bundle('v2.0.0')]);
  assert.equal(files.size,5);
  assert.match(files.get('index.md'),/v2\.0\.0/);
  assert.match(files.get('components/kariricode/demo/v1.0.0.md'),/v2\.0\.0/);
  assert.match(files.get('components/kariricode/demo/v1.0.0/documents/'+'a'.repeat(64)+'.md'),/A searchable document/);
  assert.deepEqual(files,prepare([bundle('v2.0.0'),bundle()]));
});
test('rejects tampering, route mismatches, duplicate routes and implicit preview',()=>{
  const changed=bundle(); changed.pages[1].content.text='changed';
  assert.throws(()=>prepare([changed]),/digest mismatch/);
  const bad=bundle(); bad.pages[0].route={...bad.pages[0].route,path:'/components/kariricode/demo/../'};
  assert.throws(()=>prepare([bad]),/Invalid/);
  assert.throws(()=>prepare([bundle(),bundle()]),/duplicate/);
  assert.throws(()=>prepare([bundle('v1.0.0',false)]),/not admitted/);
  assert.equal(prepare([bundle('v1.0.0',false)],true).size,3);
});
test('removes HTML execution, unsafe links and image retrieval',()=>{
  const tree={type:'root',children:[{type:'html',value:'<script>x</script>'},{type:'link',url:'javascript:alert(1)',children:[{type:'text',value:'unsafe'}]},{type:'image',url:'https://example.invalid/x',alt:'image'},{type:'link',url:'/components/a/b/v1.0.0/',children:[{type:'text',value:'valid'}]}]};
  safeMarkdown()(tree);
  assert.deepEqual(tree.children.map(n=>n.type),['text','text','text','link']);
  assert.equal(tree.children[0].value,'<script>x</script>');
});
test('API pages render the docblock as structured text with highlighted examples',()=>{
  const b=bundle();
  const prefix='/components/kariricode/demo/v1.0.0/';
  const route={path:prefix+'api/'+'b'.repeat(64)+'/',package:'kariricode/demo',version:'v1.0.0',kind:'api-explicit-api',title:'KaririCode\\Demo\\Runner',source:'src/Runner.php',line:9};
  const phpDoc='/**\n * Runs every step of a pipeline, one after another, and stops at the first failure.\n *\n * Example:\n *\n *     $runner->run($input);\n *\n * @api\n */';
  b.catalog.routes.push(route);
  b.pages.push({route,content:{format:'api-reference',name:'KaririCode\\Demo\\Runner',kind:'class',phpDoc,methods:[{name:'run',line:20,status:'candidate',signature:'function run(mixed $input): mixed',phpDoc:null}],members:[]}});
  const page=prepare([b]).get(route.path.slice(1,-1)+'.md');
  assert.match(page,/## Example\n\n```php\n\$runner->run\(\$input\);\n```/);
  assert.match(page,/### run\(\)\n\n```php\nfunction run\(mixed \$input\): mixed\n```/);
  assert.doesNotMatch(page,/```\n\/\*\*/,'the raw comment is not shown');
  const index=prepare([b]).get('components/kariricode/demo/v1.0.0.md');
  assert.match(index,/## Guides\n\n- \[Guide\]/);
});
test('a document links to the API page of the source file it names, in the page and in its Markdown twin',()=>{
  const b=bundle();
  const prefix='/components/kariricode/demo/v1.0.0/';
  const api={path:prefix+'api/'+'b'.repeat(64)+'/',package:'kariricode/demo',version:'v1.0.0',kind:'api-candidate',title:'KaririCode\\Demo\\Runner',source:'src/Runner.php',line:9};
  const text='# Run a pipeline\n\nBuild a [`Runner`](../../src/Runner.php) and read the [guide](../../README.md).';
  const howTo={path:prefix+'documents/'+'c'.repeat(64)+'/',package:'kariricode/demo',version:'v1.0.0',kind:'document',title:'Run a pipeline',source:'docs/how-to/run.md',sha256:createHash('sha256').update(text).digest('hex')};
  b.catalog.routes.push(api,howTo);
  b.pages.push({route:api,content:{format:'api-reference',name:'KaririCode\\Demo\\Runner',kind:'class',phpDoc:'/** Runs every step of a pipeline. */',methods:[],members:[]}},{route:howTo,content:{format:'markdown',text}});
  const files=prepare([b]);
  const page=files.get(howTo.path.slice(1,-1)+'.md');
  assert.match(page,/\[`Runner`\]\(\/components\/kariricode\/demo\/v1\.0\.0\/api\/b{64}\/\)/);
  assert.match(page,/\[guide\]\(\/components\/kariricode\/demo\/v1\.0\.0\/documents\/a{64}\/\)/);
  assert.match(files.get('components/kariricode/demo/v1.0.0.md'),/## How-to guides\n\n- \[Run a pipeline\]/);
});
