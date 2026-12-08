import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parse } from 'parse5';
import { inventory } from './site-integrity.mjs';
import { localTarget, evaluateBudgets } from './experience-policy.mjs';

const [directory='dist',reportPath]=process.argv.slice(2);
if(!reportPath)throw Error('Usage: node scripts/audit-site.mjs DIST REPORT');
const root=resolve(directory);
const site=await inventory(root);
const budget=JSON.parse(await readFile(new URL('../registry/experience-budgets.json',import.meta.url),'utf8'));
const paths=new Set(site.files.map(f=>f.path));
const documents=new Map();
function inspect(node,doc){
  const attrs=Object.fromEntries((node.attrs??[]).map(a=>[a.name,a.value]));
  if(attrs.id)doc.ids.add(attrs.id);
  if(node.tagName==='a'&&attrs.name)doc.ids.add(attrs.name);
  if(node.tagName==='a'&&attrs.href)doc.links.push(attrs.href);
  for(const child of node.childNodes??[])inspect(child,doc);
}
for(const file of site.files.filter(f=>f.path.endsWith('.html'))){
  const doc={ids:new Set(),links:[]};
  inspect(parse(await readFile(join(root,file.path),'utf8')),doc);
  documents.set(file.path,doc);
}
function findFile(path){
  const p=path.replace(/^\/+/,'');
  return [p,p.replace(/\/$/,'')+'/index.html',p+'index.html',p+'.html','index.html'].find((f,i)=>i===4?p===''&&paths.has(f):paths.has(f))??null;
}
const missing=[],anchors=[],invalid=[];
let checked=0;
const dedup=new Set();
for(const [file,doc] of documents){
  const source='/'+file.replace(/index\.html$/,'');
  for(const href of doc.links){
    const target=localTarget(href,source);
    if(!target)continue;
    const key=file+'\0'+href;
    if(dedup.has(key))continue;
    dedup.add(key);checked++;
    if(target.invalid){invalid.push({file,href});continue}
    const resolved=findFile(target.path);
    if(!resolved){missing.push({file,href});continue}
    // Explorer hashes are graph selection state, not HTML element IDs.
    if(target.fragment&&resolved!=='architecture-explorer/index.html'&&documents.has(resolved)&&!documents.get(resolved).ids.has(target.fragment)){
      anchors.push({file,href});
    }
  }
}
const size=evaluateBudgets(site,budget);
const report={schemaVersion:'1.0',siteSha256:site.sha256,htmlFiles:documents.size,checkedLinks:checked,missing,unresolvedAnchors:anchors,invalid,budget:size,
  // Unresolved source anchors are recorded for remediation; route failures are gated.
  passed:!missing.length&&!invalid.length&&size.passed};
await writeFile(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({htmlFiles:report.htmlFiles,checkedLinks:checked,missing:missing.length,anchors:anchors.length,invalid:invalid.length,budget:size}));
if(!report.passed)process.exitCode=1;
