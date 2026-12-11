#!/usr/bin/env node
// The KaririCode Specification and ARFA have one source: the repository
// KaririCode-PHP/specification, at the revision registry/specification.json pins.
// No site keeps a copy of their text.
//
// `node scripts/specification.mjs` (npm run specs:fetch) fetches that revision
// once into .cache/specification/<revision>. loadSpecification() then reads it
// synchronously and stops unless the checkout is the pinned commit, its
// manifest.json has the pinned SHA-256 and every document the manifest lists has
// the SHA-256 the manifest records. Moving to a new version of the
// specification is a change to registry/specification.json, nothing else.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from './git.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const REGISTRY = JSON.parse(readFileSync(join(ROOT, 'registry/specification.json'), 'utf8'));
if (!/^[0-9a-f]{40}$/.test(REGISTRY.revision) || !/^[0-9a-f]{64}$/.test(REGISTRY.manifestSha256)
  || !/^[\w.-]+\/[\w.-]+$/.test(REGISTRY.repository)) {
  throw new Error('registry/specification.json needs a repository, a 40-character revision and a manifest SHA-256');
}

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const checkoutDir = () => join(ROOT, '.cache', 'specification', REGISTRY.revision);

export function fetchSpecification() {
  const dir = checkoutDir();
  if (existsSync(join(dir, 'manifest.json'))) return dir;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q']);
  git(dir, ['fetch', '-q', '--depth', '1', `https://github.com/${REGISTRY.repository}`, REGISTRY.revision]);
  git(dir, ['checkout', '-q', '--detach', 'FETCH_HEAD']);
  return dir;
}

export function loadSpecification() {
  const dir = checkoutDir();
  const pin = `${REGISTRY.repository}@${REGISTRY.revision.slice(0, 7)}`;
  if (!existsSync(join(dir, 'manifest.json'))) throw new Error(`The pinned specification ${pin} is not fetched: run npm run specs:fetch`);
  const head = git(dir, ['rev-parse', 'HEAD']);
  if (head !== REGISTRY.revision) throw new Error(`.cache/specification holds ${head}, not the pinned ${REGISTRY.revision}`);
  const manifestBytes = readFileSync(join(dir, 'manifest.json'));
  if (sha256(manifestBytes) !== REGISTRY.manifestSha256) throw new Error(`manifest.json of ${pin} differs from registry/specification.json`);
  const manifest = JSON.parse(manifestBytes);
  for (const specification of Object.values(manifest.specifications)) {
    for (const document of specification.documents) {
      if (sha256(readFileSync(join(dir, document.path))) !== document.sha256) throw new Error(`${document.path} of ${pin} differs from its manifest`);
    }
  }
  const kariricode = manifest.specifications.kariricode;
  const citation = readFileSync(join(dir, 'CITATION.cff'), 'utf8');
  const author = ['given-names', 'family-names'].map(key => citation.match(new RegExp(`^\\s*-?\\s*${key}:\\s*(.+)$`, 'm'))?.[1].trim()).join(' ');
  return {
    dir,
    manifest,
    arfa: manifest.specifications.arfa,
    source: {
      repository: REGISTRY.repository,
      commit: REGISTRY.revision,
      version: kariricode.version,
      status: kariricode.status,
      released: kariricode.date,
      author,
      files: Object.fromEntries(kariricode.documents.map(document => [document.path.replace(/^spec\//, ''), document.sha256])),
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fetchSpecification();
  const { source, arfa } = loadSpecification();
  console.log(`${source.repository}@${source.commit.slice(0, 7)}: KaririCode Specification ${source.version} (${source.status}), ARFA ${arfa.version}; verified`);
}
