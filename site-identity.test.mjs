import test from 'node:test';
import assert from 'node:assert/strict';
import { BRAND, FORBIDDEN_CLAIMS, LIMITS, clean, fitDescription, fitTitle, jsonLdGraph, langOf, sentence, shortenHeading, titleText, translationOf, truncateTitle } from './site-identity.mjs';
import { pageMetadata, withoutLeadingHeading, documentParagraph } from './seo-pages.mjs';
import { markLinkRows, normalizeHeadings } from './safe-markdown.mjs';

test('titles: the brand once and only when it fits, never an em dash', () => {
  assert.equal(fitTitle(['Ecosystem Explorer']), 'Ecosystem Explorer | ' + BRAND);
  assert.equal(fitTitle(['KaririCode Parser: kariricode/parser README']), 'KaririCode Parser: kariricode/parser README');
  assert.equal(fitTitle(['A'.repeat(65), 'Short title for the page']), 'Short title for the page | ' + BRAND);
  assert.equal(fitTitle(['A'.repeat(55)]), 'A'.repeat(55), 'fits without the brand: no brand');
  assert.equal(titleText('Observability Model — Metrics'), 'Observability Model: Metrics');
  assert.equal(clean('Calls to `var_dump()` and `print_r()` in *production* code'), 'Calls to var_dump() and print_r() in production code');
  assert.equal(clean('The `__construct()` of _one_ snake_case **class**'), 'The __construct() of one snake_case class');
  assert.equal(titleText('ADR-006: Observability Model — Metrics'), 'ADR-006: Observability Model, Metrics');
  assert.equal(shortenHeading('ADR-016: Write Contexts and Compile-Time Deprecations, by Target Version', 60), 'ADR-016: Write Contexts and Compile-Time Deprecations');
  assert.equal(shortenHeading('Chapter 1: Scientific Methodology & Deterministic Performance Gates', 40), 'Chapter 1: Scientific Methodology');
  assert.equal(shortenHeading('ADR-024: kcode reads the KaririCode Specification from its manifest'), 'ADR-024: kcode reads the KaririCode Specification');
  assert.equal(truncateTitle('ADR-022: The coverage counts the launcher processes the tests start'), 'ADR-022: The coverage counts the launcher processes');
  assert.equal(truncateTitle('A short title'), 'A short title');
});

test('descriptions: complete sentences inside 120-155, first clause richest first', () => {
  const text = fitDescription([
    ['kariricode/framework: The application kernel boots the service providers in two phases and serves HTTP through a PSR-15 pipeline.', 'kariricode/framework is a KaririCode PHP component.'],
    'Documentation with 8 API pages, 13 decision records and 1 specification.',
  ]);
  assert.ok(text.length >= LIMITS.description[0] && text.length <= LIMITS.description[1], text);
  assert.ok(text.startsWith('kariricode/framework: The application kernel'), 'the summary wins over the generic sentence');
  assert.equal(sentence('Runs fast — always'), 'Runs fast, always.');
  assert.ok(!/…$/.test(sentence('Cut here…')));
});

test('languages and translations follow the path', () => {
  assert.equal(langOf('/pt-br/acessibilidade/'), 'pt-BR');
  assert.equal(langOf('/components/x/'), 'en');
  assert.deepEqual(translationOf('/accessibility/'), { lang: 'pt-BR', path: '/pt-br/acessibilidade/' });
  assert.equal(translationOf('/centers/ecosystem/'), null);
  assert.deepEqual(translationOf('/journal/bookshop/orders/'), { lang: 'pt-BR', path: '/pt-br/journal/bookshop/orders/' });
  assert.deepEqual(translationOf('/pt-br/journal/bookshop/orders/'), { lang: 'en', path: '/journal/bookshop/orders/' });
  assert.equal(translationOf('/journal/bookshop/orders/more/'), null);
  assert.equal(translationOf('/libraries/orm/more/'), null);
});

test('structured data: organization, site, page and the breadcrumb that ends at the page', () => {
  const doc = jsonLdGraph({ path: '/a/b/', heading: 'B', description: 'D', crumbs: [{ name: 'Home', path: '/' }, { name: 'B', path: '/a/b/' }], software: 'kariricode/x' });
  const types = doc['@graph'].map(n => n['@type']);
  assert.deepEqual(types, ['Organization', 'WebSite', 'BreadcrumbList', 'SoftwareSourceCode', 'WebPage']);
  const crumbs = doc['@graph'][2].itemListElement;
  assert.equal(crumbs.at(-1).item, 'https://kariricode.org/a/b/');
  assert.ok(!JSON.stringify(doc).includes('aggregateRating'));
});

test('claims the portal never makes', () => {
  const hit = text => FORBIDDEN_CLAIMS.some(([, re]) => re.test(text));
  assert.ok(hit('The best PHP framework'));
  assert.ok(hit('Fully traceable components'));
  assert.ok(hit('Blazing fast pipelines'));
  assert.ok(!hit('Linked to the source'));
  assert.ok(!hit('Declared links are not proof of compliance.'));
});

function bundlePages() {
  const pkg = 'kariricode/demo';
  const version = 'a'.repeat(40);
  const base = `/components/${pkg}/${version}/`;
  const page = (path, kind, title, content, extra = {}) => ({ route: { path: base + path, package: pkg, version, kind, title, source: null, sha256: null, line: null, locale: null, ...extra }, content });
  const readme = '# Demo Component\n\nDemo boots providers in two phases and serves HTTP through a pipeline that validates every request.\n\n## Usage\n\nText.';
  const adr = '# ADR-001: Two-Phase Boot — Enforced\n\n**Status:** Accepted\n**Date:** 2025-02-28\n\n## Context\n\nThe kernel must boot providers in two phases so that deferred bindings resolve only after every provider registered.';
  return [
    page('', 'overview', pkg, { format: 'navigation' }),
    page('api/', 'api', 'Api', { format: 'navigation' }),
    page('api/' + '1'.repeat(64) + '/', 'api-explicit-api', 'Demo\\One\\ConfigurationException', { format: 'api-reference', name: 'Demo\\One\\ConfigurationException', kind: 'class', phpDoc: '/** Thrown when configuration is invalid. */', methods: [], members: [] }),
    page('api/' + '2'.repeat(64) + '/', 'api-candidate', 'Demo\\Two\\ConfigurationException', { format: 'api-reference', name: 'Demo\\Two\\ConfigurationException', kind: 'class', phpDoc: '', methods: [{}], members: [] }),
    page('documents/' + '3'.repeat(64) + '/', 'overview', 'README.md', { format: 'markdown', text: readme }, { source: 'README.md' }),
    page('documents/' + '4'.repeat(64) + '/', 'decision', 'docs/adr/ADR-001.md', { format: 'markdown', text: adr }, { source: 'docs/adr/ADR-001.md' }),
  ];
}

test('generated pages: unique titles, descriptions in range, the document heading and an answer-first lead', () => {
  const meta = pageMetadata(bundlePages());
  const all = [...meta.values()];
  assert.equal(new Set(all.map(m => m.title)).size, all.length, 'titles are unique (namespace disambiguates)');
  for (const m of all) {
    assert.ok(m.title.length <= LIMITS.title[1], m.title);
    assert.ok(m.description.length >= LIMITS.description[0] && m.description.length <= LIMITS.description[1], m.description);
    assert.ok(!/—/.test(m.title + m.description), 'no em dash');
  }
  const adr = all.find(m => m.kind === 'decision');
  assert.equal(adr.heading, 'ADR-001: Two-Phase Boot — Enforced', 'the visible heading is the document’s own');
  assert.ok(adr.description.startsWith('The kernel must boot providers'), 'metadata header skipped: ' + adr.description);
  const api = all.find(m => m.kind === 'api-explicit-api');
  assert.ok(api.lead.startsWith('ConfigurationException is a PHP class in the Demo\\One namespace'));
  assert.equal(all.find(m => m.format === 'navigation' && m.kind === 'overview').crumbs.length, 2);
});

test('the page renders the document title, so the body loses its first heading and never skips a level', () => {
  assert.equal(withoutLeadingHeading('# Title\n\nBody\n\n## A'), 'Body\n\n## A');
  assert.equal(documentParagraph('# X\n\nVersion: 1.0\nStatus: Normative\n\nThis specification defines how DevKit detects the project type.'), 'This specification defines how DevKit detects the project type.');
  const tree = { type: 'root', children: [{ type: 'heading', depth: 3 }, { type: 'heading', depth: 1 }, { type: 'heading', depth: 4 }, { type: 'heading', depth: 6 }] };
  normalizeHeadings(tree);
  assert.deepEqual(tree.children.map(h => h.depth), [2, 2, 3, 4]);
});

test('a paragraph made only of links is a link row (badge rows get 24 px targets)', () => {
  const link = text => ({ type: 'link', url: '/x', children: [{ type: 'text', value: text }] });
  const tree = { type: 'root', children: [
    { type: 'paragraph', children: [link('CI'), { type: 'text', value: ' ' }, link('PHP 8.4'), { type: 'text', value: ' · ' }, link('License')] },
    { type: 'paragraph', children: [{ type: 'text', value: 'Read the ' }, link('guide'), { type: 'text', value: ' first.' }] },
  ] };
  markLinkRows(tree);
  assert.deepEqual(tree.children[0].data.hProperties.className, ['kc-link-row']);
  assert.equal(tree.children[1].data, undefined, 'a sentence with a link stays a sentence');
});
