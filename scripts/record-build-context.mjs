import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { git } from './git.mjs';
import { validateBuildContext } from './site-integrity.mjs';
const [workspace,output]=process.argv.slice(2);
if(!workspace||!output||process.argv.length!==4)throw Error('Usage: node scripts/record-build-context.mjs ACCEPTANCE_WORKSPACE OUTPUT');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const lock=await readFile('package-lock.json'),knowledge=await readFile(workspace+'/knowledge/manifest.json');
const manifest=JSON.parse(knowledge);
const acceptance=JSON.parse(await readFile(workspace+'/acceptance.json','utf8'));
if(acceptance.passed!==true||manifest.mode!=='preview'||acceptance.federationSha256!==manifest.federationSha256)throw Error('Real acceptance required');
let lockfileTracked=false;
try{lockfileTracked=git(process.cwd(),['ls-files','--error-unmatch','package-lock.json'])==='package-lock.json'&&git(process.cwd(),['status','--porcelain','--','package-lock.json'])===''}catch{}
const context=validateBuildContext({schemaVersion:'1.0',mode:'preview',portalRevision:git(process.cwd(),['rev-parse','HEAD']),lockfileSha256:sha(lock),lockfileTracked,knowledgeManifestSha256:sha(knowledge),toolchain:manifest.toolchain,toolchainReleased:false,releaseApproval:false,node:process.version});
await writeFile(output,JSON.stringify(context,null,2)+'\n',{flag:'wx'});
