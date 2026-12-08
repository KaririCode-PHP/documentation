const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
export function assessPublication(input, mode='preview') {
  if(!['preview','release'].includes(mode))throw Error('Unknown publication mode');
  const {context,acceptance,manifest,integrity,audit,browser,toolchain,lockfileSha256,knowledgeManifestSha256,verifiedSiteSha256,approval}=input;
  const issues=[],releaseBlockers=[];
  const need=(condition,message)=>{if(!condition)issues.push(message)};
  need(context?.schemaVersion==='1.0'&&context.mode===mode&&hex(context.portalRevision,40),'Invalid build context or mode');
  need(hex(lockfileSha256,64)&&context?.lockfileSha256===lockfileSha256,'Lockfile digest mismatch');
  need(hex(knowledgeManifestSha256,64)&&context?.knowledgeManifestSha256===knowledgeManifestSha256,'Knowledge manifest digest mismatch');
  need(toolchain?.schemaVersion==='1.0'&&hex(toolchain.revision,40)&&context?.toolchain===toolchain.revision&&manifest?.toolchain===toolchain.revision&&acceptance?.toolchain===toolchain.revision,'Toolchain identity mismatch');
  need(acceptance?.passed===true&&acceptance.mode===mode&&manifest?.mode===mode&&hex(manifest.federationSha256,64)&&acceptance.federationSha256===manifest.federationSha256,'Knowledge acceptance failed');
  const rows=Array.isArray(manifest?.components)?manifest.components:[];
  const admitted=Array.isArray(acceptance?.components)?acceptance.components:[];
  need(rows.length>0&&admitted.length===rows.length&&new Set(rows.map(r=>r.package)).size===rows.length&&rows.every(r=>hex(r.revision,40)&&hex(r.knowledgeSha256,64)&&hex(r.pagesSha256,64)&&admitted.some(a=>a.passed===true&&a.package===r.package&&a.revision===r.revision&&a.knowledgeSha256===r.knowledgeSha256&&a.pagesSha256===r.pagesSha256)),'Component admission mismatch');
  need(integrity?.schemaVersion==='1.0'&&hex(integrity.sha256,64)&&integrity.sha256===verifiedSiteSha256,'Site integrity not verified');
  need(audit?.schemaVersion==='1.0'&&audit.siteSha256===verifiedSiteSha256&&audit.passed===true&&audit.budget?.passed===true&&audit.missing?.length===0&&audit.invalid?.length===0&&audit.unresolvedAnchors?.length===0,'Static audit failed or stale');
  const samples=Array.isArray(browser?.samples)?browser.samples:[];
  need(browser?.schemaVersion==='1.0'&&browser.siteSha256===verifiedSiteSha256&&browser.passed===true&&browser.issues?.length===0&&samples.length>0&&samples.every(s=>Array.isArray(s.violations)&&s.errors?.length===0&&s.failedResources?.length===0),'Browser acceptance failed or stale');
  need([390,1440].every(width=>samples.some(s=>s.viewport?.width===width&&s.path==='/')),'Desktop/mobile coverage missing');
  need(['Federation graph selection and filtering','Pagefind search returns a real result'].every(check=>browser?.checks?.includes(check)),'Interaction checks missing');
  if(context?.lockfileTracked!==true)releaseBlockers.push('Dependency lockfile is not committed and clean');
  if(toolchain?.status!=='release'||context?.toolchainReleased!==true)releaseBlockers.push('DevKit toolchain is not an approved release');
  if(rows.some(r=>typeof r.tag!=='string'||!r.tag))releaseBlockers.push('Component snapshots are not release tags');
  if(samples.some(s=>s.violations?.length>0))releaseBlockers.push('Automated accessibility findings remain');
  if(mode!=='release')releaseBlockers.push('Preview artifacts cannot be promoted to production');
  if(approval?.approved!==true||approval?.portalRevision!==context?.portalRevision||approval?.siteSha256!==verifiedSiteSha256||approval?.knowledgeManifestSha256!==knowledgeManifestSha256||context?.releaseApproval!==true)releaseBlockers.push('Exact release approval is missing');
  const eligible=issues.length===0&&releaseBlockers.length===0;
  return {schemaVersion:'1.0',mode,portalRevision:context?.portalRevision??null,siteSha256:verifiedSiteSha256??null,components:rows.length,passed:issues.length===0&&(mode==='preview'||eligible),publicationEligible:eligible,issues,releaseBlockers};
}
