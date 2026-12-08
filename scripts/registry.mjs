// Only explicitly reviewed GitHub repositories and immutable revisions enter the plan.
const pkgPattern=/^kariricode\/[a-z0-9][a-z0-9_.-]*$/;
const repoPattern=/^KaririCode-PHP\/[a-z0-9][a-z0-9_.-]*$/;
const tagPattern=/^[vV]?(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[a-zA-Z0-9]+(?:[.-][a-zA-Z0-9]+)*)?$/;
const shaPattern=/^[a-f0-9]{40}$/;

export function plan(registry, preview=false) {
  if(registry?.schemaVersion!=='1.0'||!Array.isArray(registry.components)||!registry.components.length)throw Error('Invalid component registry');
  const packages=new Set(),repositories=new Set();
  const entries=registry.components.map(row=>{
    if(!row||typeof row.package!=='string'||!pkgPattern.test(row.package)||typeof row.repository!=='string'||!repoPattern.test(row.repository)
      ||typeof row.revision!=='string'||!shaPattern.test(row.revision)||!(row.tag===null||typeof row.tag==='string'&&tagPattern.test(row.tag)))throw Error('Invalid registry component');
    if(packages.has(row.package)||repositories.has(row.repository))throw Error('Duplicate registry component');
    if(!preview&&row.tag===null)throw Error('Release tag required: '+row.package);
    packages.add(row.package);repositories.add(row.repository);
    return {package:row.package,repository:row.repository,revision:row.revision,tag:row.tag,url:'https://github.com/'+row.repository+'.git',directory:row.package.split('/')[1]};
  }).sort((a,b)=>a.package<b.package?-1:a.package>b.package?1:0);
  return {schemaVersion:'1.0',preview,components:entries};
}

// git ls-remote --tags output: annotated tags have a peeled ^{} record.
// Never treat the tag object itself as the checked-out commit.
export function resolveTag(output,tag) {
  if(!tagPattern.test(tag))throw Error('Invalid release tag');
  const ref='refs/tags/'+tag,peeled=ref+'^{}';
  const rows=new Map();
  for(const line of String(output).trim().split(/\r?\n/)){
    if(!line)continue;
    const [sha,name,...extra]=line.split('\t');
    if(extra.length||!shaPattern.test(sha)||!name||rows.has(name))throw Error('Invalid tag reference output');
    if(name===ref||name===peeled)rows.set(name,sha);
  }
  if(!rows.has(ref))throw Error('Release tag not found: '+tag);
  return rows.get(peeled)??rows.get(ref);
}
