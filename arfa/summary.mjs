// What the portal's Architecture Center shows of ARFA: the five principles, the
// layers, the conformance levels and how each KaririCode package applies the
// principles. It is read from the content of arfa.kariricode.org, so the portal
// and the specification page say the same thing in both languages. Links in the
// texts are made absolute, because the portal serves them from kariricode.org.

import en from './content.en.mjs';
import pt from './content.pt-br.mjs';

export const ARFA_URL = 'https://arfa.kariricode.org';

function section(page, id) {
  // Section ids are translated; both languages keep the same order (arfa.test.mjs).
  const index = en.sections.findIndex(s => s.id === id);
  if (index < 0 || !page.sections[index]) throw new Error('ARFA section not found: ' + id);
  return page.sections[index];
}

function block(sectionValue, kind, n = 0) {
  const value = sectionValue.blocks.filter(b => b[kind])[n]?.[kind];
  if (!value) throw new Error(`ARFA block not found: ${sectionValue.id} ${kind} ${n}`);
  return value;
}

/** The ARFA summary for the portal, in English or Brazilian Portuguese. */
export function arfaSummary(locale = 'en') {
  const page = locale === 'pt-BR' ? pt : en;
  const base = ARFA_URL + page.path;
  const absolute = text => String(text).replace(/\]\((#[^)\s]*)\)/g, `](${base}$1)`).replace(/\]\((\/[^)\s]*)\)/g, `](${ARFA_URL}$1)`);
  const level = label => {
    const m = /^([1-3]), (\S.*)$/.exec(label);
    if (!m) throw new Error('ARFA level label not recognised: ' + label);
    return { level: Number(m[1]), name: m[2] };
  };
  const version = /^ARFA ([0-9]+\.[0-9]+) /.exec(page.eyebrow)?.[1];
  if (!version) throw new Error('ARFA version not found in the eyebrow');

  const principles = section(page, 'principles');
  const architecture = section(page, 'architecture');
  const flow = block(architecture, 'flow');
  const conformance = section(page, 'conformance');
  const kariricode = section(page, 'kariricode');
  const href = s => base + '#' + s.id;

  return {
    version,
    url: base,
    principles: {
      heading: principles.heading,
      href: href(principles),
      items: block(principles, 'principles').map(p => ({ code: p.code, name: p.name, text: absolute(p.text), href: base + '#' + p.code.toLowerCase() })),
    },
    architecture: {
      heading: architecture.heading,
      href: href(architecture),
      label: flow.label,
      layers: flow.layers.map(l => ({ name: l.name, detail: l.detail, role: absolute(l.role) })),
      feedback: absolute(flow.feedback),
    },
    conformance: {
      heading: conformance.heading,
      href: href(conformance),
      levels: block(conformance, 'table').rows.map(([label, adds, runtime, use]) => ({ ...level(label), adds: absolute(adds), runtime: absolute(runtime), use: absolute(use) })),
    },
    packages: {
      heading: kariricode.heading,
      href: href(kariricode),
      items: block(kariricode, 'table').rows.map(([name, label, how]) => {
        const pkg = /^\[(kariricode\/[a-z0-9][a-z0-9-]*)\]\(https:\/\/github\.com\/KaririCode-PHP\/[a-z0-9][a-z0-9-]*\)$/.exec(name)?.[1];
        if (!pkg) throw new Error('ARFA package row not recognised: ' + name);
        return { package: pkg, level: level(label).level, how: absolute(how) };
      }),
    },
  };
}
