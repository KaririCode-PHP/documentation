// ARFA conformance that a component declares in its composer.json (ARFA 1.3
// §6.5). The KaririCode convention is extra.kariricode.arfa; kariricode/contract
// declares extra.arfa, the path its own conformance test reads, so both are
// accepted and must agree when both are present. Only a well-formed declaration
// reaches the portal: anything else fails closed.

/** Level names of ARFA 1.3 (§6.2 to §6.4). Earlier versions had no levels. */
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
  const namespaced = extra.kariricode?.arfa;
  const direct = extra.arfa;
  if (namespaced == null && direct == null) return null;
  const declared = [namespaced, direct].filter(v => v != null).map(checkArfa);
  if (declared.length === 2 && (declared[0].version !== declared[1].version || declared[0].level !== declared[1].level)) throw new Error('Conflicting ARFA declarations');
  return declared[0];
}

/** "ARFA 1.3, level 1 (Core)"; level names only for the versions that define them. */
export function arfaLabel(declaration) {
  const { version, level } = checkArfa(declaration);
  const name = version === '1.3' ? ARFA_LEVELS[level] : null;
  return `ARFA ${version}, level ${level}` + (name ? ` (${name})` : '');
}
