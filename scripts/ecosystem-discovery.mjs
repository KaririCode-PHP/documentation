import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const organization='KaririCode-PHP';
const repoPattern=/^KaririCode-PHP\/[a-z0-9_.-]+$/;
const packagePattern=/^kariricode\/[a-z0-9][a-z0-9_.-]*$/;
const shaPattern=/^[a-f0-9]{40}$/;
const nonComponent=new Set(['.github','documentation','examples','specification','validation']);
const sort=(a,b)=>a.repository<b.repository?-1:a.repository>b.repository?1:0;

export function classifyInventory(inventory, registry, reviewed){
 if(inventory?.schemaVersion!=='1.0'||inventory.organization!==organization||!Array.isArray(inventory.repositories))throw Error('Invalid public inventory');
 if(registry?.schemaVersion!=='1.0'||!Array.isArray(registry.components)||reviewed?.schemaVersion!=='1.0'||!Array.isArray(reviewed.components))throw Error('Invalid registry or reviewed candidates');
 const admitted=new Map(),packages=new Set(),verified=new Map(),seen=new Set();
 for(const row of registry.components){
  if(!repoPattern.test(row.repository)||!packagePattern.test(row.package)||!shaPattern.test(row.revision)||admitted.has(row.repository)||packages.has(row.package))throw Error('Invalid or duplicate admitted identity');
  admitted.set(row.repository,row);packages.add(row.package);
 }
 for(const row of reviewed.components){
  if(!repoPattern.test(row.repository)||typeof row.package!=='string'||!row.package||!shaPattern.test(row.revision)||!shaPattern.test(row.composerBlob)||verified.has(row.repository))throw Error('Invalid or duplicate reviewed candidate');
  verified.set(row.repository,row);
 }
 const candidates=[];
 for(const row of inventory.repositories){
  if(row.visibility!=='public')throw Error('Non-public repository in public inventory');
  if(!repoPattern.test(row.repository)||typeof row.archived!=='boolean'||typeof row.defaultBranch!=='string'||!row.defaultBranch||seen.has(row.repository))throw Error('Invalid or duplicate repository');
  seen.add(row.repository);
  const existing=admitted.get(row.repository), proof=verified.get(row.repository);
  let status='requires-inspection';
  if(row.archived)status='archived';
  else if(nonComponent.has(row.repository.split('/')[1]))status='non-component';
  else if(existing)status='admitted';
  else if(proof){
   if(!packagePattern.test(proof.package))status='namespace-review';
   else if(proof.type!=='library')status='package-type-review';
   else if(packages.has(proof.package))status='identity-conflict';
   else status='candidate';
  }
  candidates.push({repository:row.repository,status,...(existing?{package:existing.package,revision:existing.revision,tag:existing.tag}:proof?{package:proof.package,revision:proof.revision,composerBlob:proof.composerBlob,php:proof.php??null}: {})});
 }
 for(const name of [...admitted.keys(),...verified.keys()])if(!seen.has(name))throw Error('Reviewed repository missing from public inventory: '+name);
 const counts=new Map();
 for(const c of candidates)if(c.status==='candidate')counts.set(c.package,(counts.get(c.package)??0)+1);
 for(const c of candidates)if(c.status==='candidate'&&counts.get(c.package)>1)c.status='identity-conflict';
 const totals={};
 for(const c of candidates)totals[c.status]=(totals[c.status]??0)+1;
 return {schemaVersion:'1.0',organization,observedOn:inventory.observedOn,totals:Object.fromEntries(Object.entries(totals).sort()),repositories:candidates.sort(sort)};
}

// Public metadata only. A refresh never downloads, executes or admits repository code.
// No redirects, no credential logging, bounded page count, and no partial success on HTTP failure.
export async function discoverPublic({request=globalThis.fetch,token=process.env.GITHUB_TOKEN,observedOn=new Date().toISOString().slice(0,10)}={}){
 const repositories=[],ids=new Set();
 for(let page=1;page<=20;page++){
  const url='https://api.github.com/orgs/'+organization+'/repos?type=public&sort=full_name&direction=asc&per_page=100&page='+page;
  const response=await request(url,{redirect:'error',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(token?{Authorization:'Bearer '+token}:{})},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Public repository discovery failed: HTTP '+response.status);
  const data=await response.json();
  if(!Array.isArray(data)||data.length>100)throw Error('Invalid repository page');
  for(const row of data){
   if(row.private!==false||row.visibility!=='public'||row.owner?.login!==organization)throw Error('Unexpected repository visibility or owner');
   if(!repoPattern.test(row.full_name)||typeof row.archived!=='boolean'||typeof row.default_branch!=='string'||!row.default_branch||ids.has(row.full_name))throw Error('Invalid or duplicate public repository');
   ids.add(row.full_name);
   repositories.push({repository:row.full_name,defaultBranch:row.default_branch,archived:row.archived,visibility:'public'});
  }
  if(data.length<100)return {schemaVersion:'1.0',organization,observedOn,source:'GitHub public organization API',repositories:repositories.sort(sort)};
 }
 throw Error('Public repository pagination limit exceeded');
}

async function main(){
 const args=process.argv.slice(2), mode=args[0];
 if(mode==='--refresh'&&args.length===2){
  await writeFile(args[1],JSON.stringify(await discoverPublic(),null,2)+'\n',{flag:'wx'});return;
 }
 if(mode==='--report'&&args.length===5){
  const [inventory,registry,reviewed]=await Promise.all(args.slice(1,4).map(async p=>JSON.parse(await readFile(p,'utf8'))));
  await writeFile(args[4],JSON.stringify(classifyInventory(inventory,registry,reviewed),null,2)+'\n',{flag:'wx'});return;
 }
 throw Error('Usage: --refresh OUTPUT | --report INVENTORY REGISTRY REVIEWED OUTPUT');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
