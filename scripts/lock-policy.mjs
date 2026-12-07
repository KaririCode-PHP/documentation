const ordered = value => JSON.stringify(Object.entries(value ?? {}).sort(([a],[b])=>a<b?-1:a>b?1:0));
const exact = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
export function verifyLock(pkg,lock){
  if(lock?.lockfileVersion!==3||lock.name!==pkg.name||!lock.packages||lock.packages['']?.name!==pkg.name)throw Error('Invalid npm lockfile identity');
  const root=lock.packages[''];
  for(const field of ['dependencies','devDependencies','optionalDependencies']){
    if(ordered(pkg[field])!==ordered(root[field]))throw Error('Direct dependency mismatch: '+field);
    for(const [name,version] of Object.entries(pkg[field]??{}))if(!exact.test(version)||lock.packages['node_modules/'+name]?.version!==version)throw Error('Unpinned direct dependency: '+name);
  }
  let packages=0;
  for(const [path,entry] of Object.entries(lock.packages)){
    if(path==='')continue;
    if(!path.startsWith('node_modules/')||path.split('/').some(s=>s===''||s==='.'||s==='..')||entry.link===true||typeof entry.version!=='string')throw Error('Unexpected dependency entry: '+path);
    let url;
    try{url=new URL(entry.resolved)}catch{throw Error('Missing dependency URL: '+path)}
    if(url.protocol!=='https:'||url.hostname!=='registry.npmjs.org'||url.port||url.username||url.password||url.search||url.hash)throw Error('Unapproved dependency source: '+path);
    if(typeof entry.integrity!=='string'||!/^sha(?:256|384|512)-[A-Za-z0-9+/]+={0,2}$/.test(entry.integrity))throw Error('Missing strong integrity: '+path);
    packages++;
  }
  if(!packages)throw Error('Empty dependency graph');
  return {schemaVersion:'1.0',packages,passed:true};
}
