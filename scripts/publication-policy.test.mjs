import test from 'node:test';
import assert from 'node:assert/strict';
import { assessPublication } from './publication-policy.mjs';
const h=c=>c.repeat(64),r=c=>c.repeat(40);
function fixture(){
  const row={package:'kariricode/demo',revision:r('a'),tag:null,knowledgeSha256:h('b'),pagesSha256:h('c')};
  const sample=width=>({path:'/',viewport:{width},violations:[],errors:[],failedResources:[]});
  return {context:{schemaVersion:'1.0',mode:'preview',portalRevision:r('d'),toolchain:r('e'),lockfileSha256:h('f'),knowledgeManifestSha256:h('a'),lockfileTracked:false},acceptance:{mode:'preview',passed:true,toolchain:r('e'),federationSha256:h('b'),components:[{...row,passed:true}]},manifest:{mode:'preview',toolchain:r('e'),federationSha256:h('b'),components:[row]},integrity:{schemaVersion:'1.0',sha256:h('c')},audit:{schemaVersion:'1.0',siteSha256:h('c'),passed:true,budget:{passed:true},missing:[],invalid:[],unresolvedAnchors:[]},browser:{schemaVersion:'1.0',siteSha256:h('c'),passed:true,issues:[],samples:[sample(390),sample(1440)],checks:['Federation graph selection and filtering','Pagefind search returns a real result']},toolchain:{schemaVersion:'1.0',revision:r('e'),status:'preview'},lockfileSha256:h('f'),knowledgeManifestSha256:h('a'),verifiedSiteSha256:h('c')};
}
test('passes verified previews but never promotes a snapshot to release',()=>{
  const f=fixture(),p=assessPublication(f);
  assert.equal(p.passed,true);assert.equal(p.publicationEligible,false);assert.ok(p.releaseBlockers.length>=4);
  assert.equal(assessPublication(f,'release').passed,false);
});
test('rejects stale evidence and missing coverage',()=>{
  const f=fixture();f.browser.siteSha256=h('d');
  assert.match(assessPublication(f).issues.join(' '),/Browser acceptance/);
  f.browser.siteSha256=h('c');f.browser.samples.pop();
  assert.match(assessPublication(f).issues.join(' '),/coverage/);
  f.audit.unresolvedAnchors.push({});
  assert.match(assessPublication(f).issues.join(' '),/Static audit/);
});
test('requires an exact release identity and blocks accessibility defects',()=>{
  const f=fixture();for(const x of [f.context,f.acceptance,f.manifest])x.mode='release';
  f.context.lockfileTracked=true;f.context.toolchainReleased=true;f.context.releaseApproval=true;
  f.toolchain.status='release';f.manifest.components[0].tag='v1.0.0';
  f.approval={approved:true,portalRevision:f.context.portalRevision,siteSha256:f.verifiedSiteSha256,knowledgeManifestSha256:f.knowledgeManifestSha256};
  assert.equal(assessPublication(f,'release').publicationEligible,true);
  f.browser.samples[0].violations.push({id:'color-contrast'});
  assert.equal(assessPublication(f,'release').passed,false);
});
