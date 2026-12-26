import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { git } from './git.mjs';
import { validateToolchain, verifyToolchain } from './toolchain.mjs';

test('signed producer lock rejects incomplete or malformed identity', async () => {
  const lock = JSON.parse(await readFile(new URL('../registry/toolchain.json', import.meta.url)));
  assert.equal(validateToolchain(lock), lock);
  for (const change of [
    {tagObject: undefined}, {tagObject: lock.tagObject + '\n'}, {revision: lock.revision + '\n'},
    {tag: 'v1.12.1\n'}, {tag: 'refs/tags/v1.12.1'}, {status: 'preview'},
    {repository: 'example/devkit'}, {php: '8.5'},
  ]) assert.throws(() => validateToolchain({...lock, ...change}), /Invalid signed DevKit toolchain lock/);
});

test('signed producer refuses alternate tag objects and concealed source changes', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'kc-toolchain-')));
  try {
    const repo = join(root, 'repo'), key = join(root, 'key'), signers = join(root, 'signers');
    const result = spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', key]);
    assert.equal(result.status, 0, result.stderr?.toString());
    await writeFile(signers, 'owner@example.invalid namespaces="git" ' + (await readFile(key + '.pub', 'utf8')).trim() + '\n');
    await mkdir(repo);
    git(repo, ['init', '--quiet']);
    git(repo, ['remote', 'add', 'origin', 'https://github.com/KaririCode-PHP/devkit.git']);
    const path = join(repo, 'source.php'), original = '<?php echo "fixture";\n';
    await writeFile(path, original);
    git(repo, ['add', '.']);
    const identity = ['-c', 'user.name=Owner', '-c', 'user.email=owner@example.invalid', '-c', 'commit.gpgsign=false'];
    git(repo, [...identity, 'commit', '--quiet', '-m', 'fixture']);
    const revision = git(repo, ['rev-parse', 'HEAD']);
    const tag = 'v1.0.0', ref = 'refs/tags/' + tag;
    const signed = message => git(repo, [...identity, '-c', 'gpg.format=ssh', '-c', 'user.signingkey=' + key, 'tag', '-f', '-s', '-m', message, tag, revision]);
    signed('original');
    const tagObject = git(repo, ['rev-parse', ref]);
    const lock = {schemaVersion: '1.0', repository: 'KaririCode-PHP/devkit', status: 'release', php: '8.4', revision, tag, tagObject};
    await verifyToolchain(repo, lock, signers);

    signed('alternate, still valid signature');
    await assert.rejects(verifyToolchain(repo, lock, signers), /tag object mismatch/);
    git(repo, ['update-ref', ref, revision]);
    await assert.rejects(verifyToolchain(repo, lock, signers), /not an annotated tag/);
    git(repo, [...identity, 'tag', '-f', '-a', '-m', 'unsigned', tag, revision]);
    await assert.rejects(verifyToolchain(repo, lock, signers), /does not verify/);
    git(repo, ['update-ref', ref, tagObject]);

    for (const [hide, restore] of [['--assume-unchanged','--no-assume-unchanged'],['--skip-worktree','--no-skip-worktree']]) {
      git(repo, ['update-index', hide, 'source.php']);
      await writeFile(path, original + '// altered\n');
      assert.equal(git(repo, ['status', '--porcelain', '--untracked-files=all', '--ignored']), '');
      await assert.rejects(verifyToolchain(repo, lock, signers), /source bytes mismatch/);
      await writeFile(path, original);
      git(repo, ['update-index', restore, 'source.php']);
    }
    // A matching file outside its trusted path is not an acceptable substitute.
    git(repo, ['update-index', '--assume-unchanged', 'source.php']);
    await rm(path);
    const replacement = join(root, 'replacement.php');
    await writeFile(replacement, original);
    await symlink(replacement, path);
    await assert.rejects(verifyToolchain(repo, lock, signers), /Unsafe DevKit source path|cleanliness mismatch/);
    await rm(path);
    await writeFile(path, original);
    git(repo, ['update-index', '--no-assume-unchanged', 'source.php']);
    await verifyToolchain(repo, lock, signers);
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});
