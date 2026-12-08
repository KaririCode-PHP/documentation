import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css=readFileSync(new URL('../src/styles/sertao.css',import.meta.url),'utf8');
const token=name=>{
  const value=new RegExp('--kc-'+name+':\\s*(#[0-9a-f]{6})\\s*;','i').exec(css)?.[1];
  assert.ok(value,'missing palette token '+name);return value;
};
function luminance(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
test('Stitch/Sertão dark palette core text and action pairs meet 4.5:1',()=>{
  for(const [a,b] of [['sand','night'],['sand','surface-raised'],['sun','night'],['sun','surface-raised'],['cactus','surface-raised'],['straw','surface-raised'],['sand','leather'],['sun','leather'],['muted','surface-raised']]){
    const x=luminance(token(a)),y=luminance(token(b));
    assert.ok((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5,a+' / '+b);
  }
});

test('Stitch primary CTA has accessible text contrast',()=>{
  assert.equal(token('night'),'#0c1515');
  assert.equal(token('sun'),'#ffc671');
  assert.equal(token('cactus'),'#95d4b3');
  const x=luminance(token('primary-container')),y=luminance(token('on-primary-container'));
  assert.ok((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5);
});
