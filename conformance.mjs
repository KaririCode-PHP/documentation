// ARFA conformance that a component declares in its composer.json (ARFA 1.3
// §6.5), in extra.kariricode.arfa, the place errata E-044 of the KaririCode
// Specification sets for gate G4. A declaration left directly under
// extra is rejected rather than shown as "no declaration", and only a
// well-formed declaration reaches the portal: anything else fails closed.

/**
 * Level names of ARFA 1.3 (§6.2 to §6.4). Earlier versions had no levels. The
 * portal keeps no dependency on the fetched specification at run time, so the
 * names stay here and conformance.test.mjs checks them against the manifest of
 * the pinned specification repository (registry/specification.json).
 */
export const ARFA_LEVELS = Object.freeze({ 1: 'Core', 2: 'Reactive', 3: 'Full' });

/** A validated copy {version, level}; throws on anything malformed. */
export function checkArfa(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || typeof value.version !== 'string' || !/^[1-9][0-9]*\.[0-9]+$/.test(value.version)
    || !Number.isInteger(value.level) || !Object.hasOwn(ARFA_LEVELS, value.level)) throw new Error('Malformed ARFA declaration');
  return { version: value.version, level: value.level };
}

/** The declaration of a parsed composer.json, or null when the package declares none. */
export function arfaDeclaration(composer) {
  const extra = composer?.extra;
  if (extra === undefined || extra === null) return null;
  if (typeof extra !== 'object' || Array.isArray(extra)) throw new Error('Malformed composer extra');
  if (Object.hasOwn(extra, 'arfa')) throw new Error('ARFA declaration outside extra.kariricode (errata E-044)');
  const namespaced = extra.kariricode?.arfa;
  return namespaced == null ? null : checkArfa(namespaced);
}

/** "ARFA 1.3, level 1 (Core)"; level names only for the versions that define them. */
export function arfaLabel(declaration) {
  const { version, level } = checkArfa(declaration);
  const name = version === '1.3' ? ARFA_LEVELS[level] : null;
  return `ARFA ${version}, level ${level}` + (name ? ` (${name})` : '');
}
