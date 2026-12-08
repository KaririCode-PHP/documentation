import { createHash } from 'node:crypto';
export const sha = value => createHash('sha256').update(value).digest('hex');

export function cacheKey(entry, toolchain, runtime, mode, bridgeDigest) {
  return sha(JSON.stringify({profile:'knowledge-cache-1',package:entry.package,repository:entry.repository,revision:entry.revision,tag:entry.tag,toolchain,runtime,mode,bridgeDigest}));
}

export function verifyIdentity(entry, report, mode) {
  if(report?.passed!==true||report.package!==entry.package||report.revision!==entry.revision||report.tag!==entry.tag
    ||(mode==='release'&&report.publicationEligible!==true))throw Error('Knowledge admission identity mismatch: '+entry.package);
}

export function verifyBundle(entry,bundle,knowledgeBytes,mode) {
  const rows=bundle?.catalog?.components;
  if(bundle?.schemaVersion!=='1.0'||bundle.passed!==true||bundle.catalog?.passed!==true
    ||bundle.catalog.publicationRequired!==(mode==='release')||!Array.isArray(rows)||rows.length!==1
    ||!Array.isArray(bundle.pages)||!bundle.pages.length)throw Error('Page bundle not admitted: '+entry.package);
  const c=rows[0];
  if(c.package!==entry.package||c.revision!==entry.revision||c.tag!==entry.tag||c.artifactSha256!==sha(knowledgeBytes))
    throw Error('Page bundle identity mismatch: '+entry.package);
}

export function validCache(meta, key, bytes) {
  return meta?.schemaVersion==='1.0'&&meta.key===key&&meta.sha256===sha(bytes);
}
