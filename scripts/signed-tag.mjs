// A release is a signed tag (§32.2 of the KaririCode Specification): an
// annotated tag on the reviewed revision whose SSH signature verifies against
// the keys in registry/allowed_signers (`git verify-tag` with ssh-keygen,
// OpenSSH 8.2 or later). The pinned specification and every component the
// registry pins by tag pass through this one check.
import { fileURLToPath } from 'node:url';
import { git } from './git.mjs';

export const SIGNERS = fileURLToPath(new URL('../registry/allowed_signers', import.meta.url));

/**
 * Throws unless refs/tags/TAG in the repository at DIR is an annotated tag on
 * REVISION whose signature verifies against SIGNERS. A lightweight tag carries
 * no signature, so it fails here even when it names the right commit.
 */
export function verifySignedTag(dir, tag, revision, signers = SIGNERS) {
  const ref = `refs/tags/${tag}`;
  if (git(dir, ['cat-file', '-t', ref]) !== 'tag') throw new Error(`${tag} is not an annotated tag, so it carries no signature`);
  if (git(dir, ['rev-parse', `${ref}^{commit}`]) !== revision) throw new Error(`${tag} does not point at the pinned ${revision}`);
  try {
    git(dir, ['-c', 'gpg.ssh.program=ssh-keygen', '-c', `gpg.ssh.allowedSignersFile=${signers}`, 'verify-tag', ref]);
  } catch (error) {
    throw new Error(`The signature of ${tag} does not verify against registry/allowed_signers: ${error.message}`);
  }
}
