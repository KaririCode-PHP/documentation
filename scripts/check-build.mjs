import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root = process.argv[2] ?? 'dist';
const sha = value => createHash('sha256').update(value).digest('hex');
const prefix = 'components/kariricode/fixture/snapshot-fixture/';
for (const path of ['index.html',prefix+'index.html',prefix+'architecture/index.html','architecture-explorer/index.html']) {
  const html = await readFile(root+'/'+path,'utf8');
  assert.ok(html.includes('KaririCode') || html.includes('Architecture Explorer'),path);
}
const home = await readFile(root+'/index.html','utf8');
assert.ok(home.includes('Born in Brazil. Open to the world.'),'institutional homepage');
assert.ok(home.includes('Ecosystem Explorer'),'engineering workspace navigation');
assert.ok(home.includes('kariricode/fixture'),'source-projected inventory');
const guide = await readFile(root+'/'+prefix+'documents/'+sha('README.md')+'/index.html','utf8');
assert.ok(guide.includes('Synthetic documentation'));
assert.ok(guide.includes('/'+prefix+'documents/'+sha('README.pt-br.md')+'/'),'translation navigation');
assert.ok(guide.includes('/portal-assets/'),'resolved raster reference');
const assets = await readdir(root+'/portal-assets');
assert.ok(assets.some(a=>/^[a-f0-9]{64}\.png$/.test(a)),'verified raster');
console.log('Static output smoke checks passed.');
