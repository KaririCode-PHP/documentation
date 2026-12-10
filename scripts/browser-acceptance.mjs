import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { resolve, join, extname, relative } from 'node:path';
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { inventory } from './site-integrity.mjs';

const require=createRequire(import.meta.url);
const [workspace,reportPath,directory='dist']=process.argv.slice(2);
if(!workspace||!reportPath)throw Error('Usage: node scripts/browser-acceptance.mjs ACCEPTANCE_WORKSPACE REPORT [DIST]');
const root=resolve(directory);
const budget=JSON.parse(await readFile(new URL('../registry/experience-budgets.json',import.meta.url),'utf8'));
const manifest=JSON.parse(await readFile(join(workspace,'knowledge','manifest.json'),'utf8'));
const sample=['/','/architecture-explorer/','/centers/ecosystem/','/centers/architecture/','/centers/engineering/','/centers/observatory/','/pt-br/'];
for(const component of manifest.components){
  const bundle=JSON.parse(await readFile(join(workspace,'knowledge',component.pages),'utf8'));
  const routes=bundle.catalog.routes;
  for(const r of [routes.find(r=>r.kind==='overview'&&r.source===null),routes.find(r=>r.kind==='architecture'),routes.find(r=>r.source==='README.md'),routes.find(r=>r.kind.startsWith('api-'))]){
    if(r)sample.push(r.path);
  }
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    let target=resolve(root,'.'+path);
    const rel=relative(root,target);
    if(rel==='..'||rel.startsWith('../')||rel.startsWith('..\\'))throw Error('Outside root');
    if((await stat(target)).isDirectory())target=join(target,'index.html');
    const bytes=await readFile(target);
    res.writeHead(200,{'Content-Type':mime[extname(target)]??'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(bytes);
  }catch{res.writeHead(404);res.end('Not found')}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const origin='http://127.0.0.1:'+server.address().port;
const report={schemaVersion:'1.0',siteSha256:(await inventory(root)).sha256,engine:'chromium',samples:[],checks:[],issues:[],passed:false};
let browser;
try{
  browser=await chromium.launch({headless:true});
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    const context=await browser.newContext({viewport});
    // Never navigate or load off-site content during automated acceptance.
    await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await context.addInitScript(()=>{
      const lab={lcp:null,cls:0,windowValue:0,windowStart:0,lastShift:0};
      globalThis.__portalLab=lab;
      try{new PerformanceObserver(list=>{for(const e of list.getEntries())lab.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch{}
      try{new PerformanceObserver(list=>{for(const e of list.getEntries()){
        if(e.hadRecentInput)continue;
        if(e.startTime-lab.lastShift<1000&&e.startTime-lab.windowStart<5000){lab.windowValue+=e.value}
        else{lab.windowStart=e.startTime;lab.windowValue=e.value}
        lab.lastShift=e.startTime;lab.cls=Math.max(lab.cls,lab.windowValue);
      }}).observe({type:'layout-shift',buffered:true})}catch{}
    });
    for(const path of [...new Set(sample)]){
      const page=await context.newPage(),errors=[],failedResources=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)failedResources.push({url:r.url().slice(origin.length),status:r.status()})});
      const started=Date.now();
      try{
        const response=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:budget.maxNavigationMilliseconds});
        assert.equal(response?.status(),200);
        await page.locator('h1').first().waitFor({state:'visible'});
        await page.waitForLoadState('load',{timeout:budget.maxNavigationMilliseconds});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const navigationMs=Date.now()-started;
        const lab=await page.evaluate(()=>{
          const nav=performance.getEntriesByType('navigation')[0];
          const resources=performance.getEntriesByType('resource');
          const paint=performance.getEntriesByName('first-contentful-paint')[0];
          return {ttfbMs:nav?.responseStart??null,fcpMs:paint?.startTime??null,lcpMs:globalThis.__portalLab?.lcp??null,
            cls:globalThis.__portalLab?.cls??null,resourceCount:resources.length,
            transferBytes:(nav?.transferSize??0)+resources.reduce((n,r)=>n+(r.transferSize??0),0)};
        });
        // Legacy decorative art must not leak into technical pages.
        if(path!=='/'&&path!=='/pt-br/'&&await page.locator('.kc-center img,.kc-bio-signature,.kc-footer-art img').count())report.issues.push('Decorative art in technical workspace: '+path);
        if(path==='/'||path==='/pt-br/'){
          const composition=await page.evaluate(()=>{
            const image=document.querySelector('.kc-brazil-panorama img');
            const copy=document.querySelector('.kc-intro>div');
            const intro=document.querySelector('.kc-intro');
            const pipeline=document.querySelector('.kc-knowledge-panel');
            if(!image||!copy||!intro||!pipeline)return null;
            const a=image.getBoundingClientRect(),b=copy.getBoundingClientRect(),c=intro.getBoundingClientRect();
            return {loaded:image.complete&&image.naturalWidth>0,decorative:image.getAttribute('alt')==='',separate:a.right<=b.left+1||a.left>=b.right-1||a.top>=b.bottom-1||a.bottom<=b.top+1,bounded:a.width<=c.width&&a.left>=c.left-1&&a.right<=c.right+1,pipeline:!!pipeline.querySelector('.kc-pipeline-node')};
          });
          if(!composition||Object.values(composition).some(v=>!v))report.issues.push('Brazilian home composition: '+path+' @ '+viewport.width);
        }
        const visualSlots=await page.locator('.kc-workspace-art:visible,.kc-footer-art img:visible').evaluateAll(images=>images.map(img=>{
          const a=img.getBoundingClientRect(),card=img.closest('.kc-center'),copy=card?.querySelector('.kc-center-content p')?.getBoundingClientRect();
          const parent=img.parentElement.getBoundingClientRect();
          return img.complete&&img.naturalWidth>0&&img.getAttribute('alt')===''&&a.width<=parent.width+1&&(!copy||a.left>=copy.right-1||a.right<=copy.left+1||a.top>=copy.bottom-1||a.bottom<=copy.top+1);
        }));
        if(visualSlots.some(ok=>!ok))report.issues.push('Editorial illustration slot: '+path+' @ '+viewport.width);
        const overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
        await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
        const axe=await page.evaluate(async()=>await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
        const violations=axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length,targets:v.nodes.slice(0,10).map(n=>n.target)}));
        const row={path,viewport,navigationMs,overflow,lab,violations,errors,failedResources};
        report.samples.push(row);
        if(navigationMs>budget.maxNavigationMilliseconds)report.issues.push('Navigation budget: '+path);
        if(overflow>budget.maxHorizontalOverflowPixels)report.issues.push('Horizontal overflow: '+path+' @ '+viewport.width);
        if(failedResources.length)report.issues.push('Failed local resources: '+path+' '+JSON.stringify(failedResources));
        if(errors.length)report.issues.push('JavaScript error: '+path+' '+errors.join('; '));
        // Regression gate for the observed keyboard-scroll accessibility defect.
        if(violations.some(v=>v.id==='scrollable-region-focusable'))report.issues.push('Keyboard-inaccessible scroll region: '+path+' @ '+viewport.width);
        // Other findings remain diagnostic until a reviewed release policy is adopted.
      }catch(e){report.issues.push(path+' @ '+viewport.width+': '+String(e.message??e))}
      finally{await page.close()}
    }
    await context.close();
  }
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  try{
    await page.goto(origin+'/architecture-explorer/');
    const picker=page.locator('#graphs');
    assert.ok(await picker.locator('option').count()>=11,'declaration, namespace and federation graphs');
    await picker.selectOption('federation:component');
    await page.locator('#nodes tr').first().waitFor({state:'visible'});
    assert.equal(await page.locator('#nodes tr').count(),manifest.components.length);
    await page.locator('#query').fill('parser');
    assert.equal(await page.locator('#nodes tr').count(),1);
    await page.locator('#query').fill('zz-no-match-zz');
    assert.equal(await page.locator('#nodes tr').count(),0);
    report.checks.push('Federation graph selection and filtering');
    await page.goto(origin+'/');
    assert.equal(await page.locator('.kc-center img.kc-workspace-art').count(),4,'preserve illustrated workspace cards');
    assert.equal(await page.locator('.kc-footer-art img').count(),2,'preserve footer biodiversity');
    assert.equal(await page.locator('.kc-center img.kc-workspace-art').evaluateAll(images=>new Set(images.map(i=>i.getAttribute('src'))).size),4,'distinct workspace motifs');
    assert.equal(await page.locator('.kc-brazil-panorama img').count(),1);
    assert.equal(await page.locator('.kc-center').count(),4);
    const framework=manifest.components.find(c=>c.package==='kariricode/framework');
    if(framework){
      const bundle=JSON.parse(await readFile(join(workspace,'knowledge',framework.pages),'utf8'));
      const routes=bundle.catalog.routes;
      const guide=routes.find(r=>r.source==='README.md')??routes.find(r=>r.kind==='overview'&&r.source===null);
      assert.equal(await page.locator('.kc-intro .kc-primary').getAttribute('href'),guide.path,'primary action opens canonical framework documentation');
      assert.equal(await page.locator('[data-task="guide"]').getAttribute('href'),guide.path);
      const api=routes.find(r=>r.kind==='api'&&r.source==null);
      if(api)assert.equal(await page.locator('[data-task="api"]').getAttribute('href'),api.path);
      const architecture=routes.find(r=>r.kind==='architecture'&&r.source==null);
      if(architecture)assert.equal(await page.locator('[data-task="architecture"]').getAttribute('href'),architecture.path);
      const trace=routes.find(r=>r.kind==='traceability'&&r.source==null);
      if(trace)assert.equal(await page.locator('[data-task="traceability"]').getAttribute('href'),trace.path);
    }
    assert.ok(await page.locator('.kc-task-section').isVisible());
    assert.ok(await page.evaluate(()=>{
      const tasks=document.querySelector('.kc-task-section'),inventory=document.querySelector('.kc-inventory-summary'),catalog=document.querySelector('#components');
      return tasks&&inventory&&catalog&&Boolean(tasks.compareDocumentPosition(catalog)&Node.DOCUMENT_POSITION_FOLLOWING)&&Boolean(catalog.compareDocumentPosition(inventory)&Node.DOCUMENT_POSITION_FOLLOWING);
    }),'technical tasks and catalog precede secondary inventory metrics');
    const search=page.getByRole('button',{name:/search/i}).first();
    await search.click();
    const input=page.locator('input[type="search"], input[placeholder*="Search"]').first();
    await input.waitFor({state:'visible'});
    await input.fill('parser');
    await page.locator('.pagefind-ui__result-link').first().waitFor({state:'visible',timeout:15000});
    const href=await page.locator('.pagefind-ui__result-link').first().getAttribute('href');
    assert.ok(href,'search result must link to a page');
    report.checks.push('Pagefind search returns a real result');
    await page.goto(origin+'/centers/ecosystem/');
    const cards=page.locator('[data-kc-component]');
    assert.equal(await cards.count(),manifest.components.length);
    await page.locator('[data-kc-filter]').fill('parser');
    assert.equal(await page.locator('[data-kc-component]:visible').count(),1);
    await page.locator('[data-kc-filter]').fill('zz-no-match-zz');
    assert.equal(await page.locator('[data-kc-component]:visible').count(),0);
    assert.ok(await page.locator('[data-kc-empty]').isVisible());
    await page.locator('[data-kc-filter]').fill('');
    assert.equal(await page.locator('[data-kc-component]:visible').count(),manifest.components.length);
    await page.goto(origin+'/pt-br/');
    assert.ok(await page.locator('.kc-experience[lang="pt-BR"]').isVisible());
    await page.goto(origin+'/centers/observatory/');
    assert.ok(await page.locator('.kc-metrics').first().isVisible());
    assert.equal(await page.locator('.kc-bar-row').count(),manifest.components.length);
    await page.goto(origin+'/centers/architecture/');
    assert.equal(await page.locator('.kc-bar-row').count(),manifest.components.length);
    report.checks.push('Engineering workspaces, component filtering and Portuguese landing');
  }catch(e){report.issues.push('Interactive checks: '+String(e.message??e))}
  finally{await page.close()}
  // Targeted mobile interactions at small phone, standard phone and tablet widths.
  for(const width of [320,390,768]){
    const phone=await browser.newPage({viewport:{width,height:844},hasTouch:true});
    await phone.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    try{
      await phone.goto(origin+'/',{waitUntil:'load'});
      const mobile=phone.locator('.kc-mobile-navigation');
      const desktop=phone.locator('.kc-product-nav');
      assert.equal(await mobile.isVisible(),width<=760);
      assert.equal(await desktop.isVisible(),width>760);
      if(width<=760){
        const summary=mobile.locator('summary');
        await summary.click();
        assert.ok(await mobile.locator('nav').isVisible());
        assert.equal(await mobile.getByRole('link',{name:'Framework documentation',exact:true}).getAttribute('href'),await phone.locator('.kc-intro .kc-primary').getAttribute('href'));
        await summary.press('Escape');
        assert.equal(await mobile.locator('nav').isVisible(),false);
        assert.ok(await summary.evaluate(el=>el===document.activeElement));
        const geometry=await phone.evaluate(()=>{
          const cards=[...document.querySelectorAll('.kc-center')].map(el=>el.getBoundingClientRect());
          const actions=[...document.querySelectorAll('.kc-intro .kc-actions a')].map(el=>el.getBoundingClientRect());
          return {vertical:cards.every((r,i)=>i===0||r.top>=cards[i-1].bottom-1),touch:actions.every(r=>r.height>=44),overflow:document.documentElement.scrollWidth-innerWidth,art:document.querySelectorAll('.kc-workspace-art').length};
        });
        assert.ok(geometry.vertical&&geometry.touch&&geometry.overflow<=2&&geometry.art===4,JSON.stringify(geometry));
      }
      // Starlight remains the single search provider; do not add a mock search bar.
      const search=phone.getByRole('button',{name:/search/i}).first();
      await search.click();
      const input=phone.locator('input[type="search"], input[placeholder*="Search"]').first();
      await input.waitFor({state:'visible'});
      await input.fill('parser');
      await phone.locator('.pagefind-ui__result-link').first().waitFor({state:'visible',timeout:15000});
      report.checks.push('Responsive navigation and real search at '+width+'px');
      await phone.goto(origin+'/pt-br/');
      if(width<=760) {
        await phone.locator('.kc-mobile-navigation summary').click();
        assert.ok(await phone.locator('.kc-mobile-navigation').getByRole('link',{name:'Documentação do framework',exact:true}).isVisible());
      }
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
    }catch(e){report.issues.push('Mobile interaction @ '+width+': '+String(e.message??e))}
    finally{await phone.close()}
  }
  report.passed=report.issues.length===0;
}catch(e){report.issues.push(String(e.message??e))}
finally{
  if(browser)await browser.close();
  await new Promise(ok=>server.close(ok));
  await writeFile(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({samples:report.samples.length,checks:report.checks,issues:report.issues,accessibilityFindings:report.samples.reduce((n,s)=>n+s.violations.length,0),passed:report.passed}));
}
if(!report.passed)process.exitCode=1;
