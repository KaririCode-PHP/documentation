// A trusted knowledge producer is identified by an exact, signed release,
// not only by a commit advertised by the checkout (§32.2, §17.7).
import { createHash } from 'node:crypto';
import { lstat, readFile, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { git } from './git.mjs';
import { verifySignedTag } from './signed-tag.mjs';

const repository = 'KaririCode-PHP/devkit';
const origin = 'https://github.com/' + repository + '.git';
const hex = (value, length) => typeof value === 'string' && value.length === length && /^[a-f0-9]+$/.test(value);

export function validateToolchain(lock) {
  if (lock?.schemaVersion !== '1.0' || lock.repository !== repository || lock.status !== 'release'
      || !hex(lock.revision, 40) || !hex(lock.tagObject, 40)
      || typeof lock.tag !== 'string' || !/^v\d+\.\d+\.\d+$/.test(lock.tag) || lock.tag.trim() !== lock.tag
      || lock.php !== '8.4') throw Error('Invalid signed DevKit toolchain lock');
  return lock;
}

function verifyRelease(dir, lock, signers) {
  verifySignedTag(dir, lock.tag, lock.revision, signers);
  if (git(dir, ['rev-parse', 'refs/tags/' + lock.tag]) !== lock.tagObject)
    throw Error('DevKit release tag object mismatch');
}

export async function verifyToolchain(dir, lock, signers) {
  validateToolchain(lock);
  if (await realpath(dir) !== dir || git(dir, ['rev-parse', '--show-toplevel']) !== dir
      || git(dir, ['rev-parse', 'HEAD']) !== lock.revision
      || git(dir, ['remote', 'get-url', 'origin']) !== origin
      || git(dir, ['status', '--porcelain', '--untracked-files=all', '--ignored']) !== '')
    throw Error('DevKit checkout identity or cleanliness mismatch');
  verifyRelease(dir, lock, signers);

  // Git status alone is not a byte-integrity check (assume-unchanged and
  // skip-worktree can conceal changes). Verify the actual filesystem bytes
  // against every blob in the pinned commit before executing PHP.
  for (const entry of git(dir, ['ls-tree', '-r', '-z', lock.revision]).split('\0').filter(Boolean)) {
    const match = /^(100644|100755) blob ([a-f0-9]{40})\t([^\0]+)$/.exec(entry);
    if (!match) throw Error('Unsupported entry in pinned DevKit tree');
    const [, , expected, relative] = match;
    const path = join(dir, relative);
    if (!(await lstat(path)).isFile() || await realpath(path) !== path)
      throw Error('Unsafe DevKit source path: ' + relative);
    const bytes = await readFile(path);
    const actual = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    if (actual !== expected) throw Error('DevKit source bytes mismatch: ' + relative);
  }
}

export async function acquireToolchain(dir, lock) {
  validateToolchain(lock);
  git(dir, ['init', '--quiet']);
  git(dir, ['remote', 'add', 'origin', origin]);
  const ref = 'refs/tags/' + lock.tag;
  git(dir, ['fetch', '--depth=1', '--no-tags', 'origin', ref + ':' + ref]);
  verifyRelease(dir, lock);
  git(dir, ['checkout', '--detach', '--quiet', lock.revision]);
  await verifyToolchain(dir, lock);
}
