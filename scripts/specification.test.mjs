// The signed revision is the authority for citation metadata as well as normative text.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { checkoutDir, REGISTRY } from './specification.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

test('the pinned specification rejects altered citation metadata even with a valid signed tag', async t => {
  const fixture = mkdtempSync(join(tmpdir(), 'kc-spec-citation-'));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  for (const path of [
    'scripts/specification.mjs', 'scripts/git.mjs', 'scripts/signed-tag.mjs',
    'registry/specification.json', 'registry/allowed_signers',
  ]) {
    mkdirSync(dirname(join(fixture, path)), { recursive: true });
    cpSync(join(root, path), join(fixture, path));
  }
  const cache = join(fixture, '.cache', 'specification', REGISTRY.revision);
  mkdirSync(dirname(cache), { recursive: true });
  cpSync(checkoutDir(), cache, { recursive: true });
  const { loadSpecification } = await import(pathToFileURL(join(fixture, 'scripts/specification.mjs')).href);
  const citation = join(cache, 'CITATION.cff');
  const original = readFileSync(citation);
  const expected = loadSpecification().source.author;
  assert.ok(expected);
  writeFileSync(citation, Buffer.concat([original, Buffer.from('\n# Altered outside the signed commit\n')]));
  assert.throws(() => loadSpecification(), /CITATION\.cff.*pinned revision/);
  writeFileSync(citation, original);
  assert.equal(loadSpecification().source.author, expected);
});
