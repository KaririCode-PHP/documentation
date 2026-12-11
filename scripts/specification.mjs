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
//
// Releases are signed tags (§32.2 of the specification). When the registry names
// one in `tag`, it is fetched too and must be an annotated tag on the pinned
// commit, named after the manifest's version, whose SSH signature verifies
// against the keys in registry/allowed_signers (`git verify-tag` with
// ssh-keygen, OpenSSH 8.2 or later); otherwise loading stops.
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
if (REGISTRY.tag !== null && !/^v\d+\.\d+\.\d+$/.test(REGISTRY.tag)) {
  throw new Error(`registry/specification.json names the tag ${REGISTRY.tag}; a release tag reads vMAJOR.MINOR.PATCH, or tag is null`);
}

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const SIGNERS = join(ROOT, 'registry/allowed_signers');
export const checkoutDir = () => join(ROOT, '.cache', 'specification', REGISTRY.revision);

const hasTag = dir => {
  try {
    git(dir, ['rev-parse', '-q', '--verify', `refs/tags/${REGISTRY.tag}`]);
    return true;
  } catch {
    return false;
  }
};

export function fetchSpecification() {
  const dir = checkoutDir();
  const url = `https://github.com/${REGISTRY.repository}`;
  if (!existsSync(join(dir, 'manifest.json'))) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    git(dir, ['init', '-q']);
    git(dir, ['fetch', '-q', '--depth', '1', url, REGISTRY.revision]);
    git(dir, ['checkout', '-q', '--detach', 'FETCH_HEAD']);
  }
  if (REGISTRY.tag && !hasTag(dir)) git(dir, ['fetch', '-q', '--depth', '1', url, `refs/tags/${REGISTRY.tag}:refs/tags/${REGISTRY.tag}`]);
  return dir;
}

/**
 * The release tag the registry names, verified: an annotated tag on the pinned
 * commit, named after the manifest's version, whose SSH signature verifies
 * against registry/allowed_signers. Returns the tag and the date of its
 * signature (YYYY-MM-DD, in the tagger's time zone).
 */
function verifyRelease(dir, version, pin) {
  const tag = REGISTRY.tag;
  const ref = `refs/tags/${tag}`;
  if (tag !== `v${version}`) throw new Error(`registry/specification.json names the tag ${tag}, but ${pin} is version ${version}`);
  if (!hasTag(dir)) throw new Error(`The release tag ${tag} of ${pin} is not fetched: run npm run specs:fetch`);
  if (git(dir, ['cat-file', '-t', ref]) !== 'tag') throw new Error(`${tag} is not an annotated tag, so it carries no signature`);
  if (git(dir, ['rev-parse', `${ref}^{commit}`]) !== REGISTRY.revision) throw new Error(`${tag} does not point at the pinned ${REGISTRY.revision}`);
  try {
    git(dir, ['-c', 'gpg.ssh.program=ssh-keygen', '-c', `gpg.ssh.allowedSignersFile=${SIGNERS}`, 'verify-tag', ref]);
  } catch (error) {
    throw new Error(`The signature of ${tag} does not verify against registry/allowed_signers: ${error.message}`);
  }
  const tagger = /^tagger .+ (\d+) ([+-])(\d{2})(\d{2})$/m.exec(git(dir, ['cat-file', 'tag', ref]));
  if (!tagger) throw new Error(`${tag} has no tagger line`);
  const offset = (tagger[2] === '-' ? -1 : 1) * (Number(tagger[3]) * 60 + Number(tagger[4])) * 60;
  return { tag, date: new Date((Number(tagger[1]) + offset) * 1000).toISOString().slice(0, 10) };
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
  const release = REGISTRY.tag === null ? null : verifyRelease(dir, kariricode.version, pin);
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
      release,
      author,
      files: Object.fromEntries(kariricode.documents.map(document => [document.path.replace(/^spec\//, ''), document.sha256])),
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fetchSpecification();
  const { source, arfa } = loadSpecification();
  const signed = source.release ? `, signed tag ${source.release.tag} (${source.release.date})` : '';
  console.log(`${source.repository}@${source.commit.slice(0, 7)}: KaririCode Specification ${source.version} (${source.status}${signed}), ARFA ${arfa.version}; verified`);
}
