// A release tag passes only when it is annotated, sits on the pinned revision and
// carries an SSH signature by a key in the allowed signers file. Each way to fail
// is proved on a throwaway repository with throwaway keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifySignedTag } from './signed-tag.mjs';

const hasSshKeygen = !spawnSync('ssh-keygen', ['-Y', 'sign'], { encoding: 'utf8' }).error;

function run(cwd, command, args) {
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' };
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8' });
  if (result.error || result.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${result.error?.message ?? result.stderr}`);
  return result.stdout.trim();
}

test('release tag: only an annotated tag on the pinned revision, signed by an allowed key, passes', { skip: hasSshKeygen ? false : 'ssh-keygen (OpenSSH 8.2 or later) is not installed' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'kc-signed-tag-'));
  const repo = join(dir, 'repo');
  for (const name of ['author', 'stranger']) run(dir, 'ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', name, '-f', join(dir, name)]);
  const signers = join(dir, 'allowed_signers');
  writeFileSync(signers, `author@example.org namespaces="git" ${readFileSync(join(dir, 'author.pub'), 'utf8').trim()}\n`);

  run(dir, 'git', ['init', '-q', repo]);
  const git = args => run(repo, 'git', ['-c', 'user.name=Author', '-c', 'user.email=author@example.org', '-c', 'gpg.format=ssh', ...args]);
  git(['commit', '-q', '--allow-empty', '-m', 'first']);
  const pinned = git(['rev-parse', 'HEAD']);
  git(['commit', '-q', '--allow-empty', '-m', 'second']);
  const sign = (key, tag, revision) => git(['-c', `user.signingkey=${join(dir, key)}`, 'tag', '-s', '-m', tag, tag, revision]);

  sign('author', 'v1.0.0', pinned);
  git(['tag', 'v1.0.1', pinned]);
  git(['tag', '-a', '-m', 'v1.0.2', 'v1.0.2', pinned]);
  sign('stranger', 'v1.0.3', pinned);
  sign('author', 'v1.0.4', 'HEAD');

  assert.doesNotThrow(() => verifySignedTag(repo, 'v1.0.0', pinned, signers));
  assert.throws(() => verifySignedTag(repo, 'v1.0.1', pinned, signers), /not an annotated tag/, 'a lightweight tag');
  assert.throws(() => verifySignedTag(repo, 'v1.0.2', pinned, signers), /does not verify/, 'an annotated tag without a signature');
  assert.throws(() => verifySignedTag(repo, 'v1.0.3', pinned, signers), /does not verify/, 'a signature by a key not in the file');
  assert.throws(() => verifySignedTag(repo, 'v1.0.4', pinned, signers), /does not point at the pinned/, 'a signed tag on another commit');
});
