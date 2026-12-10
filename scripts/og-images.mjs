// Share cards (og:image / twitter:image), one per language, 1200x630 JPEG.
//
// Rendered in a real browser from repository assets only (the official logo,
// the Stitch panorama, the official national flag and the self-hosted fonts),
// then encoded by sharp without metadata. The file name carries a content hash,
// so a new card is a new URL and the server can cache it as immutable.
//
// Usage: node scripts/og-images.mjs            (writes public/og/*.jpg and og-images.json)
//        CHROME_PATH=/usr/bin/google-chrome node scripts/og-images.mjs
import { createHash } from 'node:crypto';
import { readFile, readdir, rm, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const path = p => fileURLToPath(new URL(p, root));
const dataUrl = async (p, type) => `data:${type};base64,${(await readFile(path(p))).toString('base64')}`;

const WIDTH = 1200;
const HEIGHT = 630;
const CARDS = {
  en: {
    title: 'KaririCode Framework',
    subtitle: 'PHP component documentation: API reference, architecture, decisions and guides.',
    motto: 'Born in Brazil. Open to the world.',
    alt: 'KaririCode logo over a Brazilian landscape, with the text "KaririCode Framework: PHP component documentation" and the address kariricode.org.',
  },
  'pt-BR': {
    title: 'KaririCode Framework',
    subtitle: 'Documentação dos componentes PHP: referência de API, arquitetura, decisões e guias.',
    motto: 'Nascido no Brasil. Aberto ao mundo.',
    alt: 'Logo do KaririCode sobre uma paisagem brasileira, com o texto "KaririCode Framework: documentação dos componentes PHP" e o endereço kariricode.org.',
  },
};

async function html(card) {
  const [logo, panorama, flag, display, body] = await Promise.all([
    dataUrl('src/assets/kariricode-logo-dark.avif', 'image/avif'),
    dataUrl('public/brand/brazil-panorama.avif', 'image/avif'),
    dataUrl('public/flags/brazil.svg', 'image/svg+xml'),
    dataUrl('node_modules/@fontsource-variable/mulish/files/mulish-latin-wght-normal.woff2', 'font/woff2'),
    dataUrl('node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2', 'font/woff2'),
  ]);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{font-family:Display;src:url(${display}) format('woff2');font-weight:200 1000}
@font-face{font-family:Body;src:url(${body}) format('woff2');font-weight:400 700}
*{box-sizing:border-box;margin:0}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}
body{position:relative;background:#0c1515;color:#dbe4e4;font-family:Body,sans-serif}
.art{position:absolute;inset:auto 0 0 0;height:300px;background:url(${panorama}) center bottom/cover no-repeat;opacity:.55}
.fade{position:absolute;inset:0;background:linear-gradient(180deg,#0c1515 38%,rgba(12,21,21,.55) 72%,rgba(12,21,21,.15) 100%)}
.content{position:absolute;inset:64px 72px 56px 72px;display:flex;flex-direction:column}
.logo{width:330px;height:auto}
h1{margin-top:40px;font:800 68px/1.04 Display,sans-serif;letter-spacing:-1px;color:#fff}
h1 span{color:#e5a94c}
p{margin-top:20px;max-width:900px;font:500 30px/1.3 Body,sans-serif;color:#dbe4e4}
.foot{margin-top:auto;display:flex;align-items:center;gap:16px;font:600 24px/1 Body,sans-serif;color:#fff}
.foot img{width:40px;height:28px}
.foot i{font-style:normal;color:#a3adad;font-weight:500}
</style><body><div class="art"></div><div class="fade"></div><div class="content">
<img class="logo" src="${logo}" alt="">
<h1>${card.title.replace('Framework', '<span>Framework</span>')}</h1>
<p>${card.subtitle}</p>
<div class="foot"><img src="${flag}" alt="">kariricode.org<i>· ${card.motto}</i></div>
</div></body></html>`;
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const out = path('public/og/');
await mkdir(out, { recursive: true });
for (const name of await readdir(out)) if (name.endsWith('.jpg')) await rm(out + name);
const manifest = { width: WIDTH, height: HEIGHT, cards: {} };
try {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  for (const [lang, card] of Object.entries(CARDS)) {
    await page.setContent(await html(card), { waitUntil: 'load' });
    await page.evaluate(async () => { await document.fonts.ready; });
    const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
    const jpeg = await sharp(png).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
    const meta = await sharp(jpeg).metadata();
    if (meta.width !== WIDTH || meta.height !== HEIGHT) throw new Error(`card ${lang}: ${meta.width}x${meta.height}`);
    const hash = createHash('sha256').update(jpeg).digest('hex').slice(0, 10);
    const file = `kariricode-${lang}.${hash}.jpg`;
    await writeFile(out + file, jpeg);
    manifest.cards[lang] = { path: '/og/' + file, width: WIDTH, height: HEIGHT, type: 'image/jpeg', alt: card.alt };
    console.log(`${lang}: /og/${file} (${jpeg.length} bytes)`);
  }
} finally {
  await browser.close();
}
await writeFile(path('og-images.json'), JSON.stringify(manifest, null, 2) + '\n');
