import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { resolve, join, extname, relative } from 'node:path';
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { checkJournalBrowser } from './journal-browser.mjs';
import { inventory } from './site-integrity.mjs';
import { editResult } from '../tutorials.mjs';

const require=createRequire(import.meta.url);
const [workspace,reportPath,directory='dist']=process.argv.slice(2);
if(!workspace||!reportPath)throw Error('Usage: node scripts/browser-acceptance.mjs ACCEPTANCE_WORKSPACE REPORT [DIST]');
const root=resolve(directory);
const budget=JSON.parse(await readFile(new URL('../registry/experience-budgets.json',import.meta.url),'utf8'));
const manifest=JSON.parse(await readFile(join(workspace,'knowledge','manifest.json'),'utf8'));
const {tutorials,runnable}=JSON.parse(await readFile(new URL('../generated-tutorials.json',import.meta.url),'utf8'));
const sample=['/ai/','/pt-br/ai/','/journal/bookshop/','/journal/bookshop/first-rule/','/pt-br/journal/bookshop/access/','/journal/checkout-recovery/','/pt-br/journal/workspace/','/libraries/dependency-injection/','/pt-br/libraries/orm/','/libraries/','/pt-br/libraries/','/commands/','/pt-br/commands/','/','/journal/','/pt-br/journal/','/architecture-explorer/','/centers/ecosystem/','/centers/architecture/','/centers/engineering/','/centers/observatory/','/pt-br/'];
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
// Do not fill the separate home-page package/index filters while Pagefind is
// still loading its UI. Wait for the input inside the open search dialog.
async function searchPagefind(page, query) {
  await page.locator('site-search button[data-open-modal]').click();
  const dialog=page.locator('site-search dialog[open]');
  const input=dialog.locator('.pagefind-ui__search-input');
  await input.waitFor({state:'visible'});
  await input.fill(query);
  const result=dialog.locator('.pagefind-ui__result-link').first();
  await result.waitFor({state:'visible',timeout:15000});
  const href=await result.getAttribute('href');
  assert.ok(href,'search result must link to a page');
  return href;
}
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
            const hero=document.querySelector('.kc-hero'),image=document.querySelector('.kc-hero-art img'),fade=document.querySelector('.kc-hero-fade'),title=document.querySelector('.kc-hero h1');
            if(!hero||!image||!fade||!title)return null;
            const a=image.getBoundingClientRect(),h=hero.getBoundingClientRect();
            return {loaded:image.complete&&image.naturalWidth>0,decorative:image.getAttribute('alt')===''&&!!image.closest('[aria-hidden="true"]'),bounded:a.left>=h.left-1&&a.right<=h.right+1&&a.top>=h.top-1&&a.bottom<=h.bottom+1,legible:getComputedStyle(fade).backgroundImage.includes('gradient'),pipeline:document.querySelectorAll('#pipeline .kc-pipeline-node').length===3};
          });
          if(!composition||Object.values(composition).some(v=>!v))report.issues.push('Stitch home composition: '+path+' @ '+viewport.width);
        }
        // Pillar art is a decorative card background, bounded by its card, under a legibility fade.
        const visualSlots=await page.locator('.kc-workspace-art:visible').evaluateAll(images=>images.map(img=>{
          const a=img.getBoundingClientRect(),card=img.closest('.kc-pillar')?.getBoundingClientRect();
          return img.complete&&img.naturalWidth>0&&img.getAttribute('alt')===''&&!!card&&!!img.closest('.kc-pillar').querySelector('.kc-pillar-fade')&&a.left>=card.left-1&&a.right<=card.right+1&&a.top>=card.top-1&&a.bottom<=card.bottom+1;
        }));
        if(visualSlots.some(ok=>!ok))report.issues.push('Pillar illustration slot: '+path+' @ '+viewport.width);
        const overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
        // Evaluated through the DevTools protocol: an injected <script> would be blocked by the site's CSP.
        await page.evaluate(await readFile(require.resolve('axe-core/axe.min.js'),'utf8'));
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
    assert.equal(await page.locator('.kc-center img.kc-workspace-art').count(),4,'four illustrated pillar cards');
    assert.equal(await page.locator('.kc-center img.kc-workspace-art').evaluateAll(images=>new Set(images.map(i=>i.getAttribute('src'))).size),4,'distinct pillar motifs');
    assert.equal(await page.locator('.kc-hero-art img').count(),1);
    assert.equal(await page.locator('.kc-center').count(),4);
    assert.ok(await page.locator('.kc-nav').isVisible(),'desktop navigation visible at 1440px');
    assert.equal(await page.locator('.kc-mobile-navigation').isVisible(),false);
    const themeSwitch=page.locator('[data-kc-theme-switch]');
    assert.equal(await themeSwitch.count(),1);
    const startTheme=await page.evaluate(()=>document.documentElement.dataset.theme);
    assert.equal(startTheme,'dark','first visit uses dark mode');
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('.brazil-link').innerText(),'Born in Brazil. Open to the world.');
    assert.equal(await page.locator('.brazil-link img, .kc-site-footer img.kc-flag-sm').count(),2);
    async function panoramaGeometry() {
      return page.locator('.product-hero').evaluate(hero => {
        const a = hero.getBoundingClientRect();
        const b = hero.querySelector('.product-panorama img').getBoundingClientRect();
        const card = hero.querySelector('.product-scene').getBoundingClientRect();
        return {hero:[a.x,a.width,a.height], art:[b.x,b.width,b.height], card:[card.x,card.width,card.height]};
      });
    }
    const darkPanorama = await panoramaGeometry();
    assert.deepEqual(darkPanorama.art.slice(0,2),darkPanorama.hero.slice(0,2),'illustration fills the full hero width');
    assert.ok(Math.abs(darkPanorama.art[2]-darkPanorama.hero[2]) <= 1,'illustration fills the full hero height apart from the border');
    assert.ok(darkPanorama.art[1] > darkPanorama.card[1] * 2,'illustration is not boxed into the demo link');
    await themeSwitch.click();
    const [theme,stored]=await page.evaluate(()=>[document.documentElement.dataset.theme,localStorage.getItem('starlight-theme')]);
    assert.ok(theme!==startTheme&&stored===theme,'theme switch toggles and persists the theme');
    assert.equal(await themeSwitch.getAttribute('aria-checked'),String(theme==='dark'));
    assert.deepEqual(await panoramaGeometry(),darkPanorama,'light and dark themes share the banner geometry');
    await page.locator('.kc-language').click();
    await page.waitForURL(origin+'/pt-br/');
    assert.equal(await page.locator('html').getAttribute('lang'),'pt-BR');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    await themeSwitch.click();
    await page.locator('.kc-language').click();
    await page.waitForURL(origin+'/');
    report.checks.push('Brazilian identity, dark English default and persistent theme across translations');
    const framework=manifest.components.find(c=>c.package==='kariricode/framework');
    if(framework){
      const bundle=JSON.parse(await readFile(join(workspace,'knowledge',framework.pages),'utf8'));
      const routes=bundle.catalog.routes;
      const guide=routes.find(r=>r.source==='README.md')??routes.find(r=>r.kind==='overview'&&r.source===null);
      assert.equal(await page.locator('.kc-hero .kc-primary').getAttribute('href'),'#getting-started','primary action opens installation instructions');
      const docs=page.locator('.kc-nav-menu').first();
      assert.equal(await docs.locator('a[href="'+guide.path+'"]').count(),1,'documentation menu links the framework guide');
      const api=routes.find(r=>r.kind==='api'&&r.source==null);
      if(api)assert.equal(await docs.locator('a[href="/api/"]').count(),1,'documentation menu links the API index');
      const architecture=routes.find(r=>r.kind==='architecture'&&r.source==null);
      if(architecture)assert.equal(await docs.locator('a[href="'+architecture.path+'"]').count(),1,'documentation menu links the framework architecture');
      assert.equal(await page.locator('.kc-hero .kc-secondary').getAttribute('href'),'#catalog');
    }
    assert.ok(await page.evaluate(()=>{
      const at=['.kc-hero','#paths','#one-rule','#skeletons','#catalog','#journal','.kc-pillars','#pipeline','#component-index','.kc-site-footer'].map(s=>document.querySelector(s));
      return at.every(Boolean)&&at.every((el,i)=>i===0||Boolean(at[i-1].compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING));
    }),'Stitch section order');
    await page.locator('.kc-nav a[href="/ai/"]').click();
    await page.waitForURL(origin+'/ai/');
    assert.equal(await page.locator('h1').count(),1,'one AI heading');
    assert.equal(await page.locator('[data-ai-component]').count(),4,'four scoped AI components');
    assert.equal(await page.locator('.kc-nav a[href="/ai/"]').getAttribute('aria-current'),'page');
    await page.locator('.kc-language').click();
    await page.waitForURL(origin+'/pt-br/ai/');
    assert.equal(await page.locator('html').getAttribute('lang'),'pt-BR');
    assert.equal(await page.locator('[data-ai-component]').count(),4);
    await page.locator('.kc-language').click();
    await page.waitForURL(origin+'/ai/');
    await page.goto(origin+'/');
    report.checks.push('AI landing, source status, navigation and language switch');
    const catalogCards=page.locator('[data-kc-catalog-card]');
    assert.equal(await catalogCards.count(),manifest.components.length);
    assert.equal(await page.locator('[data-kc-catalog-card]:visible').count(),manifest.components.length,'All shows every accepted package');
    const lastFilter=page.locator('[data-kc-catalog-filters] button').last();
    const expected=Number(/\((\d+)\)/.exec(await lastFilter.textContent())?.[1]);
    await lastFilter.click();
    assert.equal(await page.locator('[data-kc-catalog-card]:visible').count(),expected,'category filter shows every match');
    await page.locator('[data-kc-catalog-filters] button[data-filter="all"]').click();
    await page.locator('[data-package-search]').fill('zz-no-match-zz');
    assert.ok(await page.locator('[data-package-empty]').isVisible());
    await page.locator('[data-package-search]').fill('');
    const situations=page.locator('input[name="situation"]');
    const shown=()=>page.locator('.rule-case:visible').evaluateAll(cases=>cases.map(item=>item.dataset.status));
    const statuses=await page.locator('.rule-case').evaluateAll(cases=>cases.map(item=>item.dataset.status));
    assert.ok(statuses.length===5&&await situations.count()===5,'a control for each situation');
    for(const [index,status] of statuses.entries()){
      await situations.nth(index).check();
      assert.deepEqual(await shown(),[status],'only the chosen situation');
    }
    await situations.first().check();
    await situations.first().press('ArrowDown');
    assert.deepEqual(await shown(),[statuses[1]],'arrow keys choose the next situation');
    await page.locator('.product-hero .kc-primary').click();
    assert.ok(await page.locator('#getting-started').isVisible());
    await page.locator('a[href="#manual-installation"]').first().click();
    assert.ok(await page.locator('#manual-installation').isVisible());
    if(await page.locator('[data-kc-api]').count()>1){
      await page.locator('[data-kc-api]').nth(1).click();
      assert.ok(await page.locator('pre[data-kc-panel="1"][data-kc-tab="example"]').isVisible(),'API example follows the selected declaration');
      await page.locator('#api-reference [role="tab"][data-kc-tab="signatures"]').click();
      assert.ok(await page.locator('pre[data-kc-panel="1"][data-kc-tab="signatures"]').isVisible(),'signature tab');
    }
    if(await page.locator('#manual-installation [role="tab"]').count()>1){
      const tab=page.locator('#manual-installation [role="tab"]').nth(1);
      const id=await tab.getAttribute('data-kc-tab');
      await tab.click();
      assert.ok(await page.locator('#manual-installation .kc-viewer-body[data-kc-tab="'+id+'"]').isVisible(),'installation tab');
    }
    const indexRows=page.locator('[data-kc-index-row]');
    assert.equal(await indexRows.count(),manifest.components.length);
    await page.locator('[data-kc-index-filter]').fill('parser');
    assert.equal(await page.locator('[data-kc-index-row]:visible').count(),1);
    await page.locator('[data-kc-index-filter]').fill('zz-no-match-zz');
    assert.equal(await page.locator('[data-kc-index-row]:visible').count(),0);
    assert.ok(await page.locator('[data-kc-index-empty]').isVisible());
    await page.locator('[data-kc-index-filter]').fill('');
    await page.locator('[data-package-search]').fill('orm');
    assert.ok(await page.locator('[data-extra][href="/libraries/#orm"]').isVisible());
    await page.locator('[data-extra][href="/libraries/#orm"]').click();
    await page.waitForSelector('#orm[open]');
    assert.equal(await page.locator('details[data-row]').count(),62);
    assert.equal(await page.locator('[data-library-section]:visible').count(),8);
    assert.equal(await page.locator('[data-category-link]:visible').count(),8);
    await page.locator('[data-scope]').selectOption('recipe');
    assert.equal(await page.locator('[data-row]:visible').count(),6);
    await page.locator('[data-find]').fill('queue');
    assert.equal(await page.locator('[data-row]:visible').count(),1);
    assert.equal(await page.locator('[data-library-section]:visible').count(),1);
    assert.ok(await page.locator('#category-runtime').isVisible());
    await page.locator('#queue summary').click();
    await page.locator('#queue a[href="/libraries/queue/"]').click();
    await page.waitForURL(origin+'/libraries/queue/');
    assert.ok((await page.locator('h1').textContent()).includes('kariricode/queue'));
    await page.locator('.kc-language').click();
    await page.waitForURL(origin+'/pt-br/libraries/queue/');
    await page.goto(origin+'/pt-br/libraries/');
    await page.locator('[data-find]').fill('reserva duplicada');
    assert.deepEqual(await page.locator('[data-row]:visible').evaluateAll(rows=>rows.map(row=>row.id)), ['idempotency']);
    await page.locator('#idempotency summary').click();
    await page.locator('#idempotency a[href="/pt-br/libraries/idempotency/"]').click();
    await page.locator('a[href="/pt-br/journal/checkout-recovery/#reservation-lab"]').click();
    await page.waitForURL(origin+'/pt-br/journal/checkout-recovery/#reservation-lab');
    const exercise = page.locator('#reservation-lab');
    assert.ok(await exercise.locator('code').filter({hasText:'php reserve.php'}).isVisible());
    await page.context().grantPermissions(['clipboard-read','clipboard-write']);
    const copyExercise = exercise.locator('button[data-lesson-copy]').nth(1);
    await copyExercise.click();
    await copyExercise.getByText('Copiado', {exact:true}).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), (await readFile('docs/journal/exercises/reserve.php','utf8')).trimEnd());
    const orders = tutorials.find(({locale}) => locale === 'en').chapters.find(({slug}) => slug === 'orders');
    await page.goto(origin+orders.url);
    await page.locator('.lesson-place>button[data-lesson-copy]').first().click();
    await page.locator('.lesson-place>button[data-done]').first().waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), editResult(orders.steps.flatMap(({blocks}) => blocks).find(({type}) => type === 'edit').places[0]), 'an edit is copied without its marks');
    await page.locator('.lesson-next [rel="next"]').click();
    await page.waitForURL(origin+'/journal/bookshop/access/');
    report.checks.push('Tutorial chapters, copied edits and copied exercise');
    await page.goto(origin+'/pt-br/api/');
    assert.equal(await page.locator('[data-library-section]:visible').count(),8);
    assert.equal(await page.locator('details[data-row]').count(),62);
    assert.ok(await page.locator('.kc-header a[href="/pt-br/api/"]').count()>0);
    await page.goto(origin+'/pt-br/commands/');
    await page.locator('[data-find]').fill('migrate');
    assert.equal(await page.locator('[data-row]:visible').count(),4);
    await page.locator('[data-scope]').selectOption('kcode');
    assert.equal(await page.locator('[data-row]:visible').count(),1);
    await page.goto(origin+'/');
    await page.goto(origin+'/commands/');
    assert.equal(await page.locator('.command-example').count(),88);
    await page.locator('[data-find]').fill('make:flow');
    assert.equal(await page.locator('[data-command-name]:visible').first().getAttribute('data-command-name'), 'make:flow');
    await page.locator('#kcli-make\\:flow .command-example summary').click();
    assert.ok((await page.locator('#kcli-make\\:flow figure pre').innerText()).includes('PlaceOrderFlowTest.php'));
    assert.ok((await page.locator('.command-next').innerText()).includes('config/commands.php'));
    await page.locator('[data-find]').fill('');
    const copy=page.locator('#kcode-migrate > .command-snippet [data-directory-copy]');
    await page.context().grantPermissions(['clipboard-read','clipboard-write']);
    await copy.click();
    await page.waitForFunction(() => document.querySelector('[data-directory-copy-status]')?.textContent === 'Copied');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'kcode migrate');
    await page.goto(origin+'/');
    report.checks.push('Public library directory and command filters with copy');
    report.checks.push('Stitch home: navigation, catalog, API, installation and index interactions');
    await searchPagefind(page,'parser');
    report.checks.push('Pagefind search returns a real result');
    await page.goto(origin+'/journal/');
    await page.locator('.kc-language').click();
    await page.waitForURL(origin+'/pt-br/journal/');
    assert.equal(await page.locator('#build .lesson-track a').count(),tutorials[0].chapters.length);
    assert.equal(await page.locator('[data-project]').count(),runnable.length);
    await page.locator('[data-domain="IoT"]').click();
    assert.equal(await page.locator('.tutorial:visible').count(),1);
    await page.locator('[data-level]').selectOption('introductory');
    assert.ok(await page.locator('[data-no-results]').isVisible());
    await page.locator('[data-reset]').click();
    await page.locator('[data-journal-search]').fill('comercio');
    assert.ok(await page.locator('.tutorial:visible').count()>0,'accent-insensitive Portuguese search');
    await page.locator('[data-journal-search]').fill('reserva duplicada');
    assert.deepEqual(await page.locator('.tutorial:visible').evaluateAll(cards=>cards.map(card=>card.getAttribute('href'))),['/pt-br/journal/checkout-recovery/'],'search finds the article by its exercise');
    report.checks.push('Journal translation, chapters, projects and combined filters');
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
    assert.ok(await page.locator('.kc-page[lang="pt-BR"]').isVisible());
    await page.goto(origin+'/centers/observatory/');
    assert.ok(await page.locator('.kc-metrics').first().isVisible());
    assert.equal(await page.locator('.kc-bar-row').count(),manifest.components.length);
    await page.goto(origin+'/centers/architecture/');
    assert.equal(await page.locator('.kc-bar-row').count(),manifest.components.length);
    report.checks.push('Engineering workspaces, component filtering and Portuguese landing');
  }catch(e){report.issues.push('Interactive checks: '+String(e.message??e))}
  finally{await page.close()}
  // Negative control for the formerly ambiguous selector: a delayed real
  // Pagefind UI module leaves the home package filter visible before hydration.
  const coldSearch=await browser.newPage({viewport:{width:1440,height:900}});
  let delayed=false;
  await coldSearch.route('**/*',async route=>{
    const url=route.request().url();
    if(!url.startsWith(origin+'/'))return route.abort();
    if(/\/ui-core\.[^/]+\.js$/.test(url)){
      delayed=true;
      await new Promise(resolve=>setTimeout(resolve,2500));
    }
    return route.continue();
  });
  try{
    await coldSearch.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await searchPagefind(coldSearch,'parser');
    assert.ok(delayed,'the Pagefind UI module must actually be delayed');
    assert.equal(await coldSearch.locator('[data-package-search]').inputValue(),'');
    report.checks.push('Pagefind cold-load search targets the modal, not the home filter');
  }catch(e){report.issues.push('Cold-load search: '+String(e.message??e))}
  finally{await coldSearch.close()}
  // Targeted mobile interactions at small phone, standard phone and tablet widths.
  for(const width of [320,390,768]){
    const phone=await browser.newPage({viewport:{width,height:844},hasTouch:true});
    await phone.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    try{
      await phone.goto(origin+'/',{waitUntil:'load'});
      const mobile=phone.locator('.kc-mobile-navigation');
      const desktop=phone.locator('.kc-nav');
      assert.equal(await mobile.isVisible(),true);
      assert.equal(await desktop.isVisible(),false);
      const summary=mobile.locator('summary');
      await summary.click();
      assert.ok(await mobile.locator('nav').isVisible());
      assert.equal(await mobile.getByRole('link',{name:'Framework documentation',exact:true}).getAttribute('href'),await desktop.locator('.kc-nav-menu a').first().getAttribute('href'));
      await summary.press('Escape');
      assert.equal(await mobile.locator('nav').isVisible(),false);
      assert.ok(await summary.evaluate(el=>el===document.activeElement));
      const geometry=await phone.evaluate(()=>{
        const cards=[...document.querySelectorAll('.kc-center')].map(el=>el.getBoundingClientRect());
        const actions=[...document.querySelectorAll('.kc-hero-actions a')].map(el=>el.getBoundingClientRect());
        return {vertical:innerWidth>=640||cards.every((r,i)=>i===0||r.top>=cards[i-1].bottom-1),touch:actions.every(r=>r.height>=44),overflow:document.documentElement.scrollWidth-innerWidth,art:document.querySelectorAll('.kc-workspace-art').length};
      });
      assert.ok(geometry.vertical&&geometry.touch&&geometry.overflow<=2&&geometry.art===4,JSON.stringify(geometry));
      // Starlight remains the single search provider; do not add a mock search bar.
      await searchPagefind(phone,'parser');
      report.checks.push('Responsive navigation and real search at '+width+'px');
      await phone.goto(origin+'/pt-br/');
      await phone.locator('.kc-mobile-navigation summary').click();
      assert.ok(await phone.locator('.kc-mobile-navigation').getByRole('link',{name:'Documentação do framework',exact:true}).isVisible());
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
      const componentPage = sample.find(path => path.startsWith('/components/kariricode/framework/') && path.includes('/api/'));
      if (width <= 390 && componentPage) {
        await phone.goto(origin+componentPage);
        await phone.locator('.sl-menu-button').click();
        const context = phone.locator('[data-kc-context-navigation]');
        assert.ok(await context.isVisible());
        assert.ok((await context.innerText()).includes('Framework'));
        assert.doesNotMatch(await context.innerText(), /Snapshot|kariricode\//);
        assert.equal(await context.getByRole('link', {name:'API reference', exact:true}).getAttribute('aria-current'), 'page');
      }
    }catch(e){report.issues.push('Mobile interaction @ '+width+': '+String(e.message??e))}
    finally{await phone.close()}
  }
  await checkJournalBrowser(browser, origin, report);
  report.passed=report.issues.length===0;
}catch(e){report.issues.push(String(e.message??e))}
finally{
  if(browser)await browser.close();
  await new Promise(ok=>server.close(ok));
  await writeFile(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({samples:report.samples.length,checks:report.checks,issues:report.issues,accessibilityFindings:report.samples.reduce((n,s)=>n+s.violations.length,0),passed:report.passed}));
}
if(!report.passed)process.exitCode=1;
