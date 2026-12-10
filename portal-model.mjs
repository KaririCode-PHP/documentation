import { componentIndex, projectHighlights } from './portal-highlights.mjs';
const list=v=>Array.isArray(v)?v:[];
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function projectPortal(pages,preview) {
  const components=[];
  const totals={routes:pages.length,documents:0,api:0,edges:0,cycles:0,traceLinks:0,evidence:0,translations:0};
  for(const p of pages.filter(p=>p.route.kind==='overview'&&p.content.format==='navigation')){
    const {package:pkg,version,path}=p.route;
    const scope=pages.filter(x=>x.route.package===pkg&&x.route.version===version);
    const route=kind=>scope.find(x=>x.route.kind===kind&&x.route.source==null)?.route.path??null;
    const architecture=scope.find(x=>x.content.format==='architecture')?.content.report;
    const trace=scope.find(x=>x.content.format==='traceability')?.content.report;
    const evidence=scope.find(x=>x.content.format==='evidence-index')?.content.sources;
    const docs=scope.filter(x=>x.content.format==='markdown');
    const stats={routes:scope.length,documents:docs.length,api:scope.filter(x=>x.content.format==='api-reference').length,edges:list(architecture?.edges).length,cycles:list(architecture?.cycles).length,traceLinks:list(trace?.links).length,evidence:list(evidence).length,translations:docs.filter(x=>x.route.locale==='pt-BR').length};
    for(const k of Object.keys(stats))if(k!=='routes')totals[k]+=stats[k];
    const index=componentIndex(pkg,scope.filter(x=>x.content.format==='api-reference'),architecture);
    components.push({package:pkg,version,overview:path,api:route('api'),architecture:route('architecture'),traceability:route('traceability'),evidence:route('evidence'),guide:docs.find(x=>x.route.source==='README.md')?.route.path??null,ptGuide:docs.find(x=>x.route.source==='README.pt-br.md')?.route.path??null,...index,stats});
  }
  components.sort((a,b)=>cmp(a.package,b.package)||cmp(a.version,b.version));
  if(!components.length)throw Error('No component overviews');
  return {schemaVersion:'1.0',mode:preview?'preview':'release',components,totals,highlights:projectHighlights(pages)};
}

/** Resolve task shortcuts only to admitted routes, never invented tutorial URLs. */
export function frameworkEntryPoints(components,locale='en'){
  const framework=components.find(c=>c.package==='kariricode/framework');
  const guide=framework?(locale==='pt-BR'&&framework.ptGuide?framework.ptGuide:framework.guide??framework.overview):'/centers/ecosystem/';
  return {guide,api:framework?.api??null,architecture:framework?.architecture??'/architecture-explorer/',traceability:framework?.traceability??'/centers/engineering/'};
}
