import test from 'node:test';
import assert from 'node:assert/strict';
import { ARFA_LEVELS, arfaDeclaration, arfaLabel, checkArfa } from './conformance.mjs';
import { loadSpecification } from './scripts/specification.mjs';

test('reads the declaration from extra.kariricode.arfa (errata E-044)', () => {
  assert.deepEqual(arfaDeclaration({ extra: { kariricode: { arfa: { version: '1.3', level: 1 }, spec: '4.3.3' } } }), { version: '1.3', level: 1 });
  assert.deepEqual(arfaDeclaration({ extra: { kariricode: { arfa: { version: '1.3', level: 3 }, asvs: { version: '5.0', level: 2 } } } }), { version: '1.3', level: 3 });
});

test('a declaration left directly under extra is rejected, not shown as missing', () => {
  assert.throws(() => arfaDeclaration({ extra: { arfa: { version: '1.3', level: 2 } } }), /outside extra\.kariricode/);
  assert.throws(() => arfaDeclaration({ extra: { kariricode: { arfa: { version: '1.3', level: 1 } }, arfa: { version: '1.3', level: 1 } } }), /outside extra\.kariricode/);
});

test('a package without a declaration has none, and nothing is guessed', () => {
  assert.equal(arfaDeclaration({}), null);
  assert.equal(arfaDeclaration({ extra: { 'branch-alias': { 'dev-main': '1.0.x-dev' } } }), null);
  assert.equal(arfaDeclaration({ extra: { kariricode: { spec: '4.3.3' } } }), null);
});

test('malformed declarations fail closed', () => {
  for (const arfa of [{ version: 1.3, level: 1 }, { version: '1.3', level: '1' }, { version: '1.3', level: 4 }, { version: '1.3' }, { level: 1 }, { version: 'v1', level: 1 }, [], 'level 1', true]) {
    assert.throws(() => arfaDeclaration({ extra: { kariricode: { arfa } } }), /Malformed ARFA declaration/, JSON.stringify(arfa));
  }
  assert.throws(() => arfaDeclaration({ extra: [] }), /Malformed composer extra/);
});

test('the copy carries only version and level, and the label names 1.3 levels only', () => {
  assert.deepEqual(checkArfa({ version: '1.3', level: 1, note: '<b>' }), { version: '1.3', level: 1 });
  assert.equal(arfaLabel({ version: '1.3', level: 1 }), 'ARFA 1.3, level 1 (Core)');
  assert.equal(arfaLabel({ version: '1.3', level: 3 }), 'ARFA 1.3, level 3 (Full)');
  assert.equal(arfaLabel({ version: '1.4', level: 2 }), 'ARFA 1.4, level 2');
});

test('the ARFA level names are those of the pinned ARFA text', () => {
  const { arfa } = loadSpecification();
  assert.equal(arfa.version, '1.3');
  assert.deepEqual({ ...ARFA_LEVELS }, Object.fromEntries(arfa.levels.map(l => [l.level, l.name])));
});
