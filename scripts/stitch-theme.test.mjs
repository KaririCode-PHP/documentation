import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css=readFileSync(new URL('../src/styles/stitch.css',import.meta.url),'utf8');
const block=selector=>{
  const start=css.indexOf(selector+' {');
  assert.ok(start>=0,'missing token block '+selector);
  return css.slice(start,css.indexOf('}',start));
};
const themes={dark:block(':root'),light:block(":root[data-theme='light']")};
const token=(theme,name)=>{
  const value=new RegExp('--kc-'+name+':\\s*(#[0-9a-f]{6})\\s*;','i').exec(themes[theme])?.[1]??new RegExp('--kc-'+name+':\\s*(#[0-9a-f]{6})\\s*;','i').exec(themes.dark)?.[1];
  assert.ok(value,'missing palette token '+name);return value;
};
function luminance(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
test('Stitch tokens match the exported design system',()=>{
  assert.equal(token('dark','surface'),'#0c1515');
  assert.equal(token('dark','primary'),'#ffc671');
  assert.equal(token('dark','gold'),'#e5a94c');
  assert.equal(token('dark','secondary'),'#95d4b3');
  assert.equal(token('light','surface'),'#f1fbfb');
  assert.equal(token('light','primary'),'#815600');
});
for(const theme of ['dark','light']){
  test('Stitch '+theme+' text, action and chip pairs meet 4.5:1',()=>{
    const pairs=[['on-surface','surface'],['on-surface','surface-low'],['on-surface','surface-container'],['on-surface-variant','surface-low'],['on-surface-variant','surface-container'],['on-surface-variant','surface-lowest'],['primary','surface-low'],['primary','surface-container'],['secondary','surface-container'],['on-primary-container','primary-container'],['on-secondary-container','secondary-container'],['on-tertiary-container','tertiary-container']];
    for(const [a,b] of pairs)assert.ok(ratio(token(theme,a),token(theme,b))>=4.5,theme+': '+a+' / '+b+' = '+ratio(token(theme,a),token(theme,b)).toFixed(2));
  });
}
test('fonts are bundled locally, never requested from a CDN',()=>{
  const config=readFileSync(new URL('../astro.config.mjs',import.meta.url),'utf8');
  for(const font of ['@fontsource-variable/mulish','@fontsource-variable/instrument-sans','@fontsource-variable/spline-sans-mono'])assert.ok(config.includes(font),font);
  assert.ok(!/fonts\.googleapis|cdn\.tailwindcss/.test(css+config));
});
