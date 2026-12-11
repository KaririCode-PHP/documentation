// Share cards of spec.kariricode.org (og:image / twitter:image), one per language,
// 1200x630 JPEG, rendered in a browser from repository assets only (the official
// logo, the Stitch panorama and the self-hosted fonts) and encoded by sharp without
// metadata. The name carries a content hash, so a new card is a new URL. Same
// layout as the ARFA cards (arfa/og-images.mjs), with the specification's text.
//
// Usage: node spec/og-images.mjs      (writes spec/public/og/*.jpg and spec/og-images.json)
//        CHROME_PATH=/usr/bin/google-chrome node spec/og-images.mjs
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { STATUS, VERSION } from './content.mjs';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const path = p => fileURLToPath(new URL(p, root));
const dataUrl = async (p, type) => `data:${type};base64,${(await readFile(path(p))).toString('base64')}`;

const WIDTH = 1200;
const HEIGHT = 630;
const CARDS = {
  en: {
    lang: 'en',
    badge: STATUS.en,
    subtitle: `Version ${VERSION} · ARFA 1.3 · PHP 8.4+`,
    text: 'Type system, error model, security, code style, aesthetics and the quality gate of every KaririCode component.',
    foot: 'The code-quality standard of the KaririCode Framework',
    alt: `KaririCode logo with the text "KaririCode Specification ${VERSION}, version ${VERSION}, ARFA 1.3, PHP 8.4 or later: type system, error model, security, code style, aesthetics and the quality gate of every KaririCode component" and the address spec.kariricode.org.`,
  },
  'pt-BR': {
    lang: 'pt-BR',
    badge: STATUS['pt-BR'],
    subtitle: `Versão ${VERSION} · ARFA 1.3 · PHP 8.4+`,
    text: 'Sistema de tipos, modelo de erros, segurança, estilo de código, estética e o portão de qualidade de cada componente KaririCode.',
    foot: 'O padrão de qualidade de código do KaririCode Framework',
    alt: `Logo do KaririCode com o texto "KaririCode Specification ${VERSION}, versão ${VERSION}, ARFA 1.3, PHP 8.4 ou superior: sistema de tipos, modelo de erros, segurança, estilo de código, estética e o portão de qualidade de cada componente KaririCode" e o endereço spec.kariricode.org.`,
  },
};

async function html(card) {
  const [logo, panorama, display, body, mono] = await Promise.all([
    dataUrl('src/assets/kariricode-logo-dark.avif', 'image/avif'),
    dataUrl('public/brand/brazil-panorama.avif', 'image/avif'),
    dataUrl('node_modules/@fontsource-variable/mulish/files/mulish-latin-wght-normal.woff2', 'font/woff2'),
    dataUrl('node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2', 'font/woff2'),
    dataUrl('node_modules/@fontsource-variable/spline-sans-mono/files/spline-sans-mono-latin-wght-normal.woff2', 'font/woff2'),
  ]);
  return `<!doctype html><html lang="${card.lang}"><meta charset="utf-8"><style>
@font-face{font-family:Display;src:url(${display}) format('woff2');font-weight:200 1000}
@font-face{font-family:Body;src:url(${body}) format('woff2');font-weight:400 700}
@font-face{font-family:Mono;src:url(${mono}) format('woff2');font-weight:300 700}
*{box-sizing:border-box;margin:0}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}
body{position:relative;background:#0c1515;color:#dbe4e4;font-family:Body,sans-serif}
.art{position:absolute;inset:auto 0 0 0;height:260px;background:url(${panorama}) center bottom/cover no-repeat;opacity:.45}
.fade{position:absolute;inset:0;background:linear-gradient(180deg,#0c1515 45%,rgba(12,21,21,.6) 78%,rgba(12,21,21,.2) 100%)}
.content{position:absolute;inset:60px 72px 52px 72px;display:flex;flex-direction:column}
.top{display:flex;align-items:center;justify-content:space-between}
.logo{width:250px;height:auto}
.badge{font:600 24px/1 Body,sans-serif;color:#95d4b3;border:2px solid #2c694e;border-radius:999px;padding:10px 22px}
h1{margin-top:44px;font:850 68px/1 Display,sans-serif;letter-spacing:-1px;color:#fff}
h1 span{color:#e5a94c}
h2{margin-top:14px;font:750 40px/1.1 Display,sans-serif;color:#dbe4e4}
p{margin-top:22px;max-width:1000px;font:500 28px/1.32 Body,sans-serif;color:#dbe4e4}
.foot{margin-top:auto;display:flex;gap:14px;align-items:baseline;font:600 24px/1 Body,sans-serif;color:#fff}
.foot i{font-style:normal;color:#a3adad;font-weight:500}
</style><body><div class="art"></div><div class="fade"></div><div class="content">
<div class="top"><img class="logo" src="${logo}" alt=""><span class="badge">${card.badge}</span></div>
<h1><span>KaririCode</span> Specification</h1>
<h2>${card.subtitle}</h2>
<p>${card.text}</p>
<div class="foot">spec.kariricode.org<i>· ${card.foot}</i></div>
</div></body></html>`;
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const out = path('spec/public/og/');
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
    const file = `spec-${lang}.${createHash('sha256').update(jpeg).digest('hex').slice(0, 10)}.jpg`;
    await writeFile(out + file, jpeg);
    manifest.cards[lang] = { path: '/og/' + file, width: WIDTH, height: HEIGHT, type: 'image/jpeg', alt: card.alt };
    console.log(`${lang}: /og/${file} (${jpeg.length} bytes)`);
  }
} finally {
  await browser.close();
}
await writeFile(path('spec/og-images.json'), JSON.stringify(manifest, null, 2) + '\n');
