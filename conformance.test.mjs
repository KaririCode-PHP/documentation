import test from 'node:test';
import assert from 'node:assert/strict';
import { arfaDeclaration, arfaLabel, checkArfa } from './conformance.mjs';

test('reads the namespaced declaration and the one kariricode/contract uses', () => {
  assert.deepEqual(arfaDeclaration({ extra: { kariricode: { arfa: { version: '1.3', level: 1 }, spec: '4.3.3' } } }), { version: '1.3', level: 1 });
  assert.deepEqual(arfaDeclaration({ extra: { arfa: { version: '1.3', level: 2 } } }), { version: '1.3', level: 2 });
  assert.deepEqual(arfaDeclaration({ extra: { kariricode: { arfa: { version: '1.3', level: 3 } }, arfa: { version: '1.3', level: 3 } } }), { version: '1.3', level: 3 });
});

test('a package without a declaration has none, and nothing is guessed', () => {
  assert.equal(arfaDeclaration({}), null);
  assert.equal(arfaDeclaration({ extra: { 'branch-alias': { 'dev-main': '1.0.x-dev' } } }), null);
  assert.equal(arfaDeclaration({ extra: { kariricode: { spec: '4.3.3' } } }), null);
});

test('malformed or conflicting declarations fail closed', () => {
  for (const arfa of [{ version: 1.3, level: 1 }, { version: '1.3', level: '1' }, { version: '1.3', level: 4 }, { version: '1.3' }, { level: 1 }, { version: 'v1', level: 1 }, [], 'level 1', true]) {
    assert.throws(() => arfaDeclaration({ extra: { kariricode: { arfa } } }), /Malformed ARFA declaration/, JSON.stringify(arfa));
  }
  assert.throws(() => arfaDeclaration({ extra: { kariricode: { arfa: { version: '1.3', level: 1 } }, arfa: { version: '1.3', level: 2 } } }), /Conflicting/);
  assert.throws(() => arfaDeclaration({ extra: [] }), /Malformed composer extra/);
});

test('the copy carries only version and level, and the label names 1.3 levels only', () => {
  assert.deepEqual(checkArfa({ version: '1.3', level: 1, note: '<b>' }), { version: '1.3', level: 1 });
  assert.equal(arfaLabel({ version: '1.3', level: 1 }), 'ARFA 1.3, level 1 (Core)');
  assert.equal(arfaLabel({ version: '1.3', level: 3 }), 'ARFA 1.3, level 3 (Full)');
  assert.equal(arfaLabel({ version: '1.4', level: 2 }), 'ARFA 1.4, level 2');
});
