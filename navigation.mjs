// Bounded global navigation: individual documents remain reachable through
// version overview and API index, without repeating all routes in every page.
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const versionLabel=v=>/^[a-f0-9]{40}$/.test(v)?'Snapshot '+v.slice(0,12):v;
export function buildNavigation(pages){
  const byPackage=new Map();
  const byPath=new Map(pages.map(p=>[p.route.path,p]));
  for(const p of pages){
    const r=p.route;
    if(r.kind!=='overview'||p.content.format!=='navigation')continue;
    if(!byPackage.has(r.package))byPackage.set(r.package,[]);
    const items=[{label:'Overview',link:r.path}];
    for(const [suffix,label] of [['api/','API reference'],['architecture/','Architecture'],['traceability/','Traceability'],['evidence/','Evidence']]){
      if(byPath.has(r.path+suffix))items.push({label,link:r.path+suffix});
    }
    byPackage.get(r.package).push({label:versionLabel(r.version),items,collapsed:true,version:r.version});
  }
  return [{label:'Home',link:'/'},{label:'Components',items:[...byPackage].sort(([a],[b])=>cmp(a,b)).map(([name,versions])=>({label:name,collapsed:true,items:versions.sort((a,b)=>cmp(a.version,b.version)).map(({version,...v})=>v)}))}];
}

/** Select a version by its exact route prefix, never by "latest" or scrape order. */
export function contextualComponent(path, navigation) {
  const localizedPath = path.replace(/^\/pt-br\//, '/');
  const groups = navigation.find(item => item.label === 'Components')?.items ?? [];
  for (const group of groups) {
    for (const version of group.items) {
      const root = version.items[0]?.link;
      if (root && localizedPath.startsWith(root)) {
        const active = version.items.findLast(item => localizedPath.startsWith(item.link))?.link;
        return { package: group.label, items: version.items, active };
      }
    }
  }
  return null;
}
