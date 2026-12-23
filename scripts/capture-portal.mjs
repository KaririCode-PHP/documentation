import { createServer } from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { resolve, join, relative, extname } from 'node:path';
import { chromium } from 'playwright';
import { inventory } from './site-integrity.mjs';
import assert from 'node:assert/strict';
const [workspace,output,dist='dist']=process.argv.slice(2);
if(!workspace||!output)throw Error('Expected acceptance workspace and fresh screenshot directory');
const root=resolve(dist);
const site=await inventory(root);
const manifest=JSON.parse(await readFile(join(workspace,'knowledge','manifest.json'),'utf8'));
const component=manifest.components.find(c=>c.package==='kariricode/parser');
if(!component)throw Error('Parser component is absent');
const bundle=JSON.parse(await readFile(join(workspace,'knowledge',component.pages),'utf8'));
const readme=bundle.catalog.routes.find(r=>r.source==='README.md');
const api=bundle.catalog.routes.find(r=>r.kind.startsWith('api-'));
if(!readme||!api)throw Error('Missing parser documentation routes');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  let target=resolve(root,'.'+path);
  const rel=relative(root,target);
  if(rel==='..'||rel.startsWith('../')||rel.startsWith('..\\'))throw Error('Outside root');
  if((await stat(target)).isDirectory())target=join(target,'index.html');
  res.writeHead(200,{'Content-Type':mime[extname(target)]??'application/octet-stream','X-Content-Type-Options':'nosniff'});
  res.end(await readFile(target));
 }catch{res.writeHead(404);res.end('Not found')}
});
await mkdir(output);
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const origin='http://127.0.0.1:'+server.address().port;
let browser;
const shots=[];
try{
 browser=await chromium.launch({headless:true});
 for(const row of [{name:'01-home-dark',path:'/',theme:'dark',width:1440,height:900},{name:'02-parser-guide',path:readme.path,theme:'dark',width:1440,height:900},{name:'03-parser-api',path:api.path,theme:'dark',width:1440,height:900},{name:'04-architecture-explorer',path:'/architecture-explorer/#federation%3Acomponent',theme:'dark',width:1440,height:900},{name:'05-home-mobile',path:'/',theme:'dark',width:390,height:844},{name:'06-home-light',path:'/',theme:'light',width:1440,height:900},{name:'07-ecosystem',path:'/centers/ecosystem/',theme:'dark',width:1440,height:900},{name:'08-architecture',path:'/centers/architecture/',theme:'dark',width:1440,height:900},{name:'09-observatory',path:'/centers/observatory/',theme:'dark',width:1440,height:900},{name:'10-portuguese',path:'/pt-br/',theme:'light',width:1440,height:900},{name:'11-engineering',path:'/centers/engineering/',theme:'dark',width:1440,height:900},{name:'12-home-full',path:'/',theme:'dark',width:1440,height:900,fullPage:true},{name:'13-mobile-full',path:'/',theme:'dark',width:390,height:844,fullPage:true},{name:'14-mobile-menu',path:'/',theme:'dark',width:390,height:844,menu:true},{name:'15-mobile-small',path:'/',theme:'dark',width:320,height:700,fullPage:true},{name:'16-mobile-portuguese-light',path:'/pt-br/',theme:'light',width:390,height:844,fullPage:true},{name:'17-tablet',path:'/',theme:'dark',width:768,height:1024,fullPage:true},{name:'18-journal',path:'/journal/',theme:'dark',width:1440,height:900,fullPage:true},{name:'19-journal-portuguese',path:'/pt-br/journal/',theme:'light',width:390,height:844,fullPage:true},{name:'20-tutorial',path:'/journal/bookshop/',theme:'dark',width:1440,height:900,fullPage:true},{name:'21-chapter',path:'/journal/bookshop/first-rule/',theme:'light',width:1440,height:900,fullPage:true},{name:'22-chapter-portuguese',path:'/pt-br/journal/bookshop/first-rule/',theme:'dark',width:390,height:844,fullPage:true},{name:'23-article',path:'/journal/checkout-recovery/',theme:'dark',width:1440,height:900,fullPage:true}]){
  const context=await browser.newContext({viewport:{width:row.width,height:row.height},colorScheme:row.theme,deviceScaleFactor:1});
  await context.addInitScript(theme=>localStorage.setItem('starlight-theme',theme),row.theme);
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await context.newPage();
  const response=await page.goto(origin+row.path,{waitUntil:'load',timeout:15000});
  assert.equal(response?.status(),200);
  await page.locator('h1').first().waitFor({state:'visible'});
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))});
  if(row.menu)await page.locator('.kc-mobile-navigation summary').click();
  const file=row.name+'.png';
  await page.screenshot({path:join(output,file),animations:'disabled',fullPage:row.fullPage??false});
  shots.push({...row,file});
  await context.close();
 }
 await writeFile(join(output,'manifest.json'),JSON.stringify({schemaVersion:'1.0',siteSha256:site.sha256,screenshots:shots},null,2)+'\n',{flag:'wx'});
 console.log('Captured '+shots.length+' screenshots of the real portal build.');
}finally{
 if(browser)await browser.close();
 await new Promise(ok=>server.close(ok));
}
