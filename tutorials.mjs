// What a reader builds and runs from the pinned Examples commit: the tutorials, the applications and labs
// that are ready, and what each skeleton costs. scripts/journal.mjs reads them at build time, so the portal
// types no command, answer or number by hand, and a page that asks for one that is gone stops the build.

import { fitTitle } from './site-identity.mjs'

const LOCALES = ['en', 'pt-BR']
const SLUG = /^[a-z][a-z0-9-]*$/
const REPOSITORY = 'https://github.com/KaririCode-PHP/examples'
const KINDS = new Set(['prose', 'command', 'server', 'log', 'look', 'file', 'edit', 'figure'])

const journal = locale => locale === 'en' ? '/journal/' : '/pt-br/journal/'

/** The pages of a tutorial, in reading order: its landing page and its chapters. */
export const tutorialPages = tutorial => [tutorial, ...tutorial.chapters]

/** Search metadata and trail of a tutorial page, as portal-pages.mjs gives them for the others, or null. */
export function tutorialMetadata(tutorials, path) {
  const tutorial = tutorials.find(item => tutorialPages(item).some(({ url }) => url === path))
  if (!tutorial) return null
  const page = tutorialPages(tutorial).find(({ url }) => url === path)
  const pt = tutorial.locale === 'pt-BR'
  return {
    heading: page.title,
    title: fitTitle((pt ? ['tutorial PHP KaririCode', 'tutorial KaririCode'] : ['KaririCode PHP tutorial', 'KaririCode tutorial']).map(kind => page.title + ': ' + kind)),
    description: page.description,
    lang: tutorial.locale,
    type: 'article',
    crumbs: [
      { name: pt ? 'Início' : 'Home', path: pt ? '/pt-br/' : '/' },
      { name: 'Journal', path: journal(tutorial.locale) },
      ...tutorialPages(tutorial).slice(0, 1).concat(page === tutorial ? [] : page).map(({ title, url }) => ({ name: title, path: url })),
    ],
  }
}

/**
 * Admits the tutorials that journal/build.mjs of Examples exports. Each has the two languages with the same
 * chapters, steps and code, its own addresses, and links that lead to a page of the portal or to the pinned commit.
 */
export function admitTutorials(tutorials, articles, revision) {
  if (!Array.isArray(tutorials) || !tutorials.length) throw Error('No tutorial at the pinned Examples commit')
  const taken = new Set(articles.map(article => article.url))
  for (const tutorial of tutorials) {
    const { name, locale, chapters } = tutorial
    if (!SLUG.test(name ?? '') || !LOCALES.includes(locale) || tutorial.revision !== revision || !chapters?.length) {
      throw Error('Invalid tutorial: ' + name + ' (' + locale + ')')
    }
    const root = journal(locale) + name + '/'
    for (const page of tutorialPages(tutorial)) {
      const url = page === tutorial ? root : root + page.slug + '/'
      if (page.url !== url || taken.has(url)) throw Error('Unexpected or repeated tutorial address: ' + page.url)
      taken.add(url)
      if (!page.title?.trim() || !page.description?.trim() || !page.lead?.trim() || !page.steps?.length) {
        throw Error('Incomplete tutorial page: ' + url)
      }
      if (!page.source.startsWith(REPOSITORY + '/blob/' + revision + '/')) throw Error('Source outside the pinned commit: ' + url)
      for (const { type } of blocks(page)) if (!KINDS.has(type)) throw Error('Unknown block in ' + url + ': ' + type)
    }
  }
  for (const name of new Set(tutorials.map(tutorial => tutorial.name))) {
    const editions = tutorials.filter(tutorial => tutorial.name === name)
    if (LOCALES.some(locale => editions.filter(edition => edition.locale === locale).length !== 1)) {
      throw Error('A tutorial needs one edition in each language: ' + name)
    }
    if (outline(editions[0]) !== outline(editions[1])) throw Error('The editions differ in chapters, steps or code: ' + name)
  }
  for (const tutorial of tutorials) {
    for (const page of tutorialPages(tutorial)) {
      for (const [, path] of html(page).matchAll(/href="(\/[^"#]*)/g)) {
        if (!taken.has(path) || !path.startsWith(journal(tutorial.locale))) throw Error('Unresolved link in ' + page.url + ': ' + path)
      }
    }
  }
  return tutorials
}

const blocks = page => page.steps.flatMap(step => step.blocks)
const html = page => page.lead + blocks(page).map(block => block.html ?? '').join('')

// What the two languages share: everything but the prose, and the comments and messages of the code.
const outline = tutorial => JSON.stringify(tutorialPages(tutorial).map(({ slug, steps }) =>
  [slug, steps.map(step => step.blocks.map(({ type, path, exit }) => [type, path, exit]))]))

/** The one recorded block of a chapter that has the type and every mark. */
export function recorded(tutorial, slug, type, ...marks) {
  const chapter = tutorial.chapters.find(item => item.slug === slug)
  const found = chapter ? blocks(chapter).filter(block => block.type === type && marks.every(mark => JSON.stringify(block).includes(JSON.stringify(mark).slice(1, -1)))) : []
  if (found.length !== 1) throw Error(found.length + ' blocks of ' + slug + ' are "' + type + '" with ' + marks.join(', '))
  return found[0]
}

/** One method of a recorded PHP file, as an excerpt. */
export function method(block, name) {
  const lines = block.code.split('\n')
  const start = lines.findIndex(line => line.includes(' function ' + name + '('))
  const indent = /^ */.exec(lines[start] ?? '')[0]
  const end = lines.indexOf(indent + '}', start)
  if (start < 0 || end < 0) throw Error('No method ' + name + ' in ' + block.path)
  return { type: 'look', lang: block.lang, path: block.path, code: lines.slice(start, end + 1).map(line => line.slice(indent.length)).join('\n') }
}

/** The files that a generator says it created in its recorded output, with the number of lines of each. */
export const created = block => [...(block.output?.code ?? '').matchAll(/^ *CREATED +…\/(\S+) \((\d+) lines\)$/gm)]
  .map(([, path, lines]) => ({ path, lines: Number(lines) }))

/** The lines of a place of an edit, each with its mark: '+' for new, '-' for removed, ' ' for kept. */
export const editLines = place => place.split('\n').map(line => ({ mark: line[0] ?? ' ', text: line.slice(1) }))

/** What a reader pastes from a place of an edit: the new lines when they are together, or the place as it ends up. */
export function editResult(place) {
  const lines = editLines(place)
  const added = lines.flatMap(({ mark }, index) => mark === '+' ? [index] : [])
  const together = added.length > 0 && added.at(-1) - added[0] === added.length - 1
  return lines.filter(({ mark }) => together ? mark === '+' : mark !== '-').map(({ text }) => text).join('\n')
}

/** An HTTP answer in its parts, or null for an output that is not one. */
export function httpAnswer(output) {
  const [, status, reason] = /^HTTP\/[\d.]+ (\d{3}) ([^\n]+)/.exec(output ?? '') ?? []
  if (!status) return null
  const end = output.indexOf('\n\n')
  return { status: Number(status), reason, head: end < 0 ? output : output.slice(0, end), body: end < 0 ? '' : output.slice(end + 2) }
}

/** How a status reads at a glance: done, already the same, or refused. */
export const statusTone = status => status < 300 ? 'done' : status < 400 ? 'same' : 'refused'

/**
 * The applications and labs that docs/journal/runnable.json presents, with their address at the pinned commit.
 * Each command is a line of the README there. read(path) returns the text of a file, or null when it is absent.
 */
export function admitRunnable({ schemaVersion, projects }, revision, read) {
  if (schemaVersion !== '0.1' || !projects?.length) throw Error('Invalid list of runnable projects')
  const paths = new Set()
  return projects.map(project => {
    const { path, kind, run } = project
    if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path ?? '') || paths.has(path) || !['application', 'lab'].includes(kind)) {
      throw Error('Invalid or repeated project: ' + path)
    }
    paths.add(path)
    if (LOCALES.some(locale => !project.title?.[locale]?.trim() || !project.summary?.[locale]?.trim()) || !project.needs?.length || !run?.length) {
      throw Error('Project without a title, a summary, a requirement or a command: ' + path)
    }
    const readme = read(path + '/README.md')
    if (readme == null) throw Error('Project absent from the pinned commit: ' + path)
    const documented = new Set(String(readme).split('\n').map(line => line.replace(/\s+#.*$/, '').trim()))
    const unknown = run.find(command => !documented.has(command))
    if (unknown) throw Error('The README of ' + path + ' does not have the command: ' + unknown)
    return { ...project, url: REPOSITORY + '/tree/' + revision + '/' + path }
  })
}

const FRAMEWORKS = { kariricode: 'KaririCode', symfony: 'Symfony', laravel: 'Laravel' }
const MEASURES = {
  health: 'instructions, `GET /health`',
  accepted: 'instructions, `POST` accepted',
  refused: 'instructions, `POST` refused',
  memory: 'peak memory of a worker, MiB',
}

/** The result of labs/ecosystem-integration/skeletons, read from the table and the paragraph of its README. */
export function skeletonCosts(markdown) {
  const text = markdown.replace(/\s+/g, ' ')
  const [, date, php] = /(\d{4}-\d{2}-\d{2}), PHP-FPM ([\d.]+\d), medians of/.exec(text) ?? []
  const [, cli, kariricode, symfony, laravel] =
    /kcli ([\d.]+\d) with kariricode\/framework ([\d.]+\d), symfony\/framework-bundle ([\d.]+\d) and laravel\/framework ([\d.]+\d)/.exec(text) ?? []
  if (!date || !laravel) throw Error('The skeleton comparison no longer states its date and versions')
  const rows = markdown.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
  const header = rows.find(cells => Object.values(FRAMEWORKS).every(name => cells.includes(name)))
  const costs = Object.fromEntries(Object.entries(MEASURES).map(([key, label]) => {
    const cells = rows.find(([first]) => first === label)
    return [key, Object.fromEntries(Object.entries(FRAMEWORKS).map(([id, name]) => {
      const value = Number(cells?.[header?.indexOf(name) ?? -1]?.replaceAll(',', '') || NaN)
      if (!(value > 0)) throw Error('The skeleton comparison has no "' + label + '" of ' + name)
      return [id, value]
    }))]
  }))
  return { date, php, versions: { cli, kariricode, symfony, laravel }, ...costs }
}

/** The least and the most that KaririCode saves in instructions against another skeleton, in percent. */
export function skeletonSavings(costs, other) {
  const savings = ['health', 'accepted', 'refused'].map(request => Math.round((1 - costs[request].kariricode / costs[request][other]) * 100))
  if (savings.some(saving => saving <= 0)) throw Error('The skeleton no longer costs less than the one of ' + FRAMEWORKS[other])
  return [Math.min(...savings), Math.max(...savings)]
}
