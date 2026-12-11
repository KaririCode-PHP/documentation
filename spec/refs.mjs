// Where each reference of the specification lands on spec.kariricode.org: §N and
// §N.M to the heading that defines the section, E-NNN to its erratum (E-001 to
// E-022 to the carried-forward summary, which defines them in one paragraph),
// and the module file names to their pages.

import { anchorsOf, parse } from './markdown.mjs';
import { INDEX_FILE, MODULES } from './content.mjs';

/** The errata defined only in the carried-forward summary of the changelog. */
export const CARRIED_UP_TO = 22;

export function siteRefs(sources) {
  const sections = new Map();
  const errata = new Map();
  for (const module of MODULES) {
    const anchors = anchorsOf(parse(sources[module.file]), module.path);
    for (const [key, href] of anchors.sections) {
      if (sections.has(key)) throw new Error(`§${key} is defined twice (${sections.get(key)}, ${href})`);
      sections.set(key, href);
    }
    for (const [key, href] of anchors.errata) errata.set(key, href);
  }
  const files = new Map([[INDEX_FILE, '/'], ...MODULES.map(m => [m.file, m.path])]);
  const changelog = MODULES.find(m => m.file.startsWith('07-')).path;
  return { sections, errata, files, carried: changelog + '#carried-forward', carriedUpTo: CARRIED_UP_TO };
}
