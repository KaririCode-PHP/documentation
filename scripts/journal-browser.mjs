import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function checkJournalBrowser(browser, origin, report) {
  const journal = JSON.parse(await readFile(new URL('../generated-journal.json', import.meta.url),'utf8'));
  assert.ok(journal.length, 'Journal catalog must not be empty');
  for (const [width,lang] of [[1280,'en'],[390,'pt-BR']]) {
    const reader=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const noJs=await browser.newPage({viewport:{width,height:900},javaScriptEnabled:false});
    reader.setDefaultTimeout(5000);
    noJs.setDefaultTimeout(5000);
    try {
      for (const entry of journal.filter(item=>item.locale===lang)) {
        try {
          const pair=journal.find(item=>item.key===entry.key && item.locale!==lang);
          assert.ok(pair, 'missing translation in catalog');
          const staticResponse=await noJs.goto(origin+entry.url);
          assert.ok(staticResponse?.ok(), 'article did not load without JavaScript');
          assert.equal(await noJs.locator('html').getAttribute('lang'),lang);
          assert.equal((await noJs.getByRole('heading',{level:1}).textContent()).trim(),entry.title);
          const prose=noJs.locator('.journal-reader p:visible').first();
          assert.ok(await prose.isVisible() && (await prose.textContent()).trim(), 'missing readable prose without JavaScript');
          const alternate=noJs.locator(`.journal-links a[href="${pair.url}"][hreflang="${pair.locale}"]`).first();
          assert.ok(await alternate.isVisible(), 'missing locale switch');
          const translationResponse=await noJs.goto(origin+pair.url);
          assert.ok(translationResponse?.ok(), 'translation did not load');
          assert.equal(await noJs.locator('html').getAttribute('lang'),pair.locale);

          const response=await reader.goto(origin+entry.url);
          assert.ok(response?.ok(), 'article did not load');
          if (entry.interactive !== false) {
            assert.ok(await reader.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
            await reader.locator('#board svg').waitFor();
            const counter=reader.locator('#count');
            const before=await counter.textContent();
            await reader.locator('#next').press('Enter');
            assert.notEqual(await counter.textContent(),before);
            await reader.locator('#targets button').first().press('Enter');
            assert.ok(await reader.locator('#detail').isVisible());
            await reader.keyboard.press('Escape');
            await reader.locator('#detail').waitFor({state:'hidden'});
          } else {
            assert.equal(await reader.locator('#diagram, #story, script[src$="/player.js"], script[src$="/svg.min.js"]').count(),0);
          }
          assert.ok(await reader.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'horizontal overflow');
          report.checks.push('Journal '+entry.url+' locale, no-JS prose and '+(entry.interactive!==false?'keyboard controls with reduced motion':'no animation assets'));
        } catch(e) {report.issues.push('Journal '+entry.url+': '+String(e.message??e))}
      }
    } finally {await reader.close();await noJs.close()}
  }
}
