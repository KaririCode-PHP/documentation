import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sha } from './knowledge-policy.mjs';
import { checkArfa } from '../conformance.mjs';

const [workspace]=process.argv.slice(2);
if(!workspace||process.argv.length!==3)throw Error('Usage: node scripts/prepare-accepted.mjs WORKSPACE');
const root=resolve(workspace);
const report=JSON.parse(await readFile(join(root,'acceptance.json'),'utf8'));
const directory=join(root,'knowledge');
const manifest=JSON.parse(await readFile(join(directory,'manifest.json'),'utf8'));
if(report.passed!==true||manifest.mode!=='preview'||report.toolchain!==manifest.toolchain||report.federationSha256!==manifest.federationSha256||report.components?.length!==manifest.components?.length||!manifest.components?.length)throw Error('Incomplete acceptance manifest');
const federation=join(directory,'federation.json');
if(sha(await readFile(federation))!==manifest.federationSha256)throw Error('Federation digest mismatch');
const pages=[];
const conformance={};
const seen=new Set();
for(const component of manifest.components){
  const record=report.components.find(r=>r.package===component.package);
  if(seen.has(component.package)||!record?.passed||record.revision!==component.revision||record.knowledgeSha256!==component.knowledgeSha256||record.pagesSha256!==component.pagesSha256||!/^[a-z0-9][a-z0-9_.-]*\.pages\.json$/.test(component.pages)||!/^[a-z0-9][a-z0-9_.-]*\.knowledge\.json$/.test(component.knowledge))throw Error('Component manifest mismatch');
  seen.add(component.package);
  // Recorded by the acceptance runner; a report without it predates the field.
  if(!Object.hasOwn(record,'arfa'))throw Error('Acceptance report without the ARFA declaration: '+component.package);
  conformance[component.package]=record.arfa===null?null:checkArfa(record.arfa);
  const page=join(directory,component.pages);
  if(sha(await readFile(page))!==component.pagesSha256||sha(await readFile(join(directory,component.knowledge)))!==component.knowledgeSha256)throw Error('Artifact digest mismatch');
  pages.push(page);
}
const prepare=fileURLToPath(new URL('../prepare.mjs',import.meta.url));
const run=spawnSync(process.execPath,[prepare,'--preview','--federation='+federation,'--conformance='+JSON.stringify(conformance),...pages],{stdio:'inherit',timeout:240000});
if(run.error||run.status!==0)throw Error('Preparation failed');
