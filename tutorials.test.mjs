import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { admitRunnable, admitTutorials, created, editLines, editResult, httpAnswer, method, recorded, skeletonCosts, skeletonSavings, statusTone, tutorialMetadata } from './tutorials.mjs'

const REVISION = 'a'.repeat(40)
const source = path => 'https://github.com/KaririCode-PHP/examples/blob/' + REVISION + '/' + path
const answer = 'HTTP/1.1 422 Unprocessable Content\nContent-Type: application/problem+json\n\n{"status":422}'

function edition(locale, change = () => {}) {
  const root = (locale === 'en' ? '' : '/pt-br') + '/journal/shop/'
  const chapter = (slug, blocks) => ({ slug, url: root + slug + '/', title: slug, description: slug, lead: '<p>Lead.</p>', source: source(slug + '.md'), steps: [{ title: 'Step', blocks }] })
  const tutorial = {
    name: 'shop', locale, revision: REVISION, url: root, title: 'Shop', description: 'A shop.', lead: '<p>Lead.</p>', source: source('README.md'),
    steps: [{ title: 'Chapters', blocks: [{ type: 'prose', html: '<ol><li><a href="' + root + 'rule/">Rule</a></li></ol>' }] }],
    chapters: [
      chapter('rule', [
        { type: 'command', code: 'curl /orders', exit: 0, output: { lang: 'http', code: answer } },
        { type: 'command', code: 'curl /books', exit: 0, output: { lang: 'http', code: 'HTTP/1.1 200 OK' } },
      ]),
      chapter('orders', [{ type: 'edit', path: 'config/routes.php', places: ['-old\n+new'] }]),
    ],
  }
  change(tutorial)
  return tutorial
}
const pair = change => [edition('en', change), edition('pt-BR')]

test('admits a tutorial with its two editions', () => {
  const tutorials = pair()
  assert.equal(admitTutorials(tutorials, [{ url: '/journal/checkout/' }], REVISION), tutorials)
})

test('refuses a tutorial that the reader could not follow in both languages', () => {
  const refusals = [
    [[], /No tutorial/],
    [[edition('en')], /one edition in each language/],
    [pair(t => { t.revision = 'b'.repeat(40) }), /Invalid tutorial/],
    [pair(t => { t.url = '/journal/other/' }), /tutorial address/],
    [pair(t => { t.chapters[1].slug = 'rule'; t.chapters[1].url = '/journal/shop/rule/' }), /tutorial address/],
    [pair(t => { t.chapters[0].description = ' ' }), /Incomplete tutorial page/],
    [pair(t => { t.chapters[0].source = 'https://github.com/KaririCode-PHP/examples/blob/main/1.md' }), /outside the pinned commit/],
    [pair(t => { t.chapters[0].steps[0].blocks[0].type = 'video' }), /Unknown block/],
    [pair(t => { t.chapters[0].steps[0].blocks.pop() }), /editions differ/],
    [pair(t => { t.chapters[0].steps[0].blocks[1].exit = 1 }), /editions differ/],
    [pair(t => { t.chapters[1].lead = '<a href="/journal/gone/">Gone</a>' }), /Unresolved link .*gone/],
    [pair(t => { t.chapters[1].lead = '<a href="/pt-br/journal/shop/">Outra língua</a>' }), /Unresolved link/],
  ]
  for (const [tutorials, error] of refusals) assert.throws(() => admitTutorials(tutorials, [], REVISION), error)
  assert.throws(() => admitTutorials(pair(), [{ url: '/journal/shop/' }], REVISION), /repeated tutorial address/)
})

test('a chapter has its own title and the trail that leads to it', () => {
  const tutorials = pair()
  assert.deepEqual(tutorialMetadata(tutorials, '/pt-br/journal/shop/rule/'), {
    heading: 'rule', title: 'rule: tutorial PHP KaririCode', description: 'rule', lang: 'pt-BR', type: 'article',
    crumbs: [{ name: 'Início', path: '/pt-br/' }, { name: 'Journal', path: '/pt-br/journal/' }, { name: 'Shop', path: '/pt-br/journal/shop/' }, { name: 'rule', path: '/pt-br/journal/shop/rule/' }],
  })
  assert.equal(tutorialMetadata(tutorials, '/journal/shop/').crumbs.length, 3)
  assert.equal(tutorialMetadata(tutorials, '/journal/checkout/'), null)
})

test('a page takes a recorded block, and stops the build when it is gone or is no longer one', () => {
  const shop = edition('en')
  assert.equal(recorded(shop, 'rule', 'command', '422', '"status"').code, 'curl /orders')
  assert.throws(() => recorded(shop, 'rule', 'command', '404'), /^Error: 0 blocks/)
  assert.throws(() => recorded(shop, 'rule', 'command', 'curl'), /^Error: 2 blocks/)
  assert.throws(() => recorded(shop, 'gone', 'command'), /^Error: 0 blocks/)
})

test('a page shows one method of a recorded file, and stops the build when it is gone', () => {
  const file = { type: 'file', lang: 'php', path: 'src/Rule.php', code: 'final class Rule\n{\n    public function handle(int $n): int\n    {\n        if ($n > 1) {\n            return 2;\n        }\n\n        return 1;\n    }\n\n    private function handleLater(): void {}\n}' }
  assert.deepEqual(method(file, 'handle'), {
    type: 'look', lang: 'php', path: 'src/Rule.php', code: 'public function handle(int $n): int\n{\n    if ($n > 1) {\n        return 2;\n    }\n\n    return 1;\n}',
  })
  assert.throws(() => method(file, 'execute'), /^Error: No method execute in src\/Rule\.php/)
})

test('the size of what a generator writes comes from its recorded output', () => {
  const output = '  CREATED  …/src/Flow/Order.php (27 lines)\n  CREATED  …/tests/OrderTest.php (43 lines)\n  UPDATED  …/config/commands.php'
  assert.deepEqual(created({ output: { code: output } }), [{ path: 'src/Flow/Order.php', lines: 27 }, { path: 'tests/OrderTest.php', lines: 43 }])
  assert.deepEqual(created({}), [])
})

test('an edit is copied as what the reader pastes', () => {
  assert.deepEqual(editLines(' kept\n+new'), [{ mark: ' ', text: 'kept' }, { mark: '+', text: 'new' }])
  assert.equal(editResult(' kept\n-old\n+new\n+newer'), 'new\nnewer')
  assert.equal(editResult('-old\n+new\n kept\n+last'), 'new\nkept\nlast')
  assert.equal(editResult(' kept\n-old'), 'kept')
})

test('an HTTP answer is read in its parts', () => {
  assert.deepEqual(httpAnswer(answer), {
    status: 422, reason: 'Unprocessable Content', head: 'HTTP/1.1 422 Unprocessable Content\nContent-Type: application/problem+json', body: '{"status":422}',
  })
  assert.equal(httpAnswer('HTTP/1.1 204 No Content').body, '')
  assert.equal(httpAnswer('{"status":422}'), null)
  assert.equal(httpAnswer(undefined), null)
  assert.deepEqual([200, 204, 304, 404, 500].map(statusTone), ['done', 'done', 'same', 'refused', 'refused'])
})

test('each project that the Journal presents exists at the pinned commit', () => {
  const list = JSON.parse(readFileSync(new URL('./docs/journal/runnable.json', import.meta.url), 'utf8'))
  const readme = list.projects.flatMap(project => project.run).map(command => command + '   # what it does').join('\n')
  const admitted = admitRunnable(list, REVISION, () => readme)
  assert.equal(admitted[0].url, 'https://github.com/KaririCode-PHP/examples/tree/' + REVISION + '/' + admitted[0].path)
  assert.throws(() => admitRunnable(list, REVISION, path => path === admitted[1].path + '/README.md' ? null : readme), /absent from the pinned commit/)
  const [first] = list.projects
  assert.throws(() => admitRunnable({ ...list, projects: [first, first] }, REVISION, () => readme), /repeated/)
  assert.throws(() => admitRunnable({ ...list, projects: [{ ...first, summary: { en: 'Only one' } }] }, REVISION, () => readme), /without a title/)
  assert.throws(() => admitRunnable({ ...list, projects: [{ ...first, run: ['kcli start'] }] }, REVISION, () => readme), /does not have the command: kcli start/)
})

const comparison = `2026-12-23, PHP-FPM 8.4.29, medians of five rounds. The columns are the application of kcli 5.6.0 with
kariricode/framework 6.5.0, symfony/framework-bundle 8.2.2 and laravel/framework 13.49.0; every version is there.

| | KaririCode | KaririCode, \`src/\` scanned | Symfony | Laravel |
|---|---:|---:|---:|---:|
| instructions, \`GET /health\` | 1,382,523 | 1,623,396 | 1,799,469 | 4,900,558 |
| instructions, \`POST\` accepted | 2,421,851 | 2,655,940 | 3,392,233 | 6,039,969 |
| instructions, \`POST\` refused | 2,394,890 | 2,629,710 | 4,204,505 | 6,715,367 |
| peak memory of a worker, MiB | 23.3 | 23.4 | 28.4 | 39.8 |
`

test('the cost of each skeleton comes from the measured table', () => {
  assert.deepEqual(skeletonCosts(comparison), {
    date: '2026-12-23', php: '8.4.29', versions: { cli: '5.6.0', kariricode: '6.5.0', symfony: '8.2.2', laravel: '13.49.0' },
    health: { kariricode: 1382523, symfony: 1799469, laravel: 4900558 },
    accepted: { kariricode: 2421851, symfony: 3392233, laravel: 6039969 },
    refused: { kariricode: 2394890, symfony: 4204505, laravel: 6715367 },
    memory: { kariricode: 23.3, symfony: 28.4, laravel: 39.8 },
  })
  assert.throws(() => skeletonCosts(comparison.replace('PHP-FPM 8.4.29', 'PHP-FPM')), /date and versions/)
  assert.throws(() => skeletonCosts(comparison.replace('| 1,799,469 ', '')), /no "instructions, `GET \/health`" of Laravel/)
  assert.throws(() => skeletonCosts(comparison.replace('peak memory of a worker', 'memory')), /no "peak memory/)
})

test('the page says that the skeleton costs less only while the table says it', () => {
  const costs = skeletonCosts(comparison)
  assert.deepEqual(skeletonSavings(costs, 'symfony'), [23, 43])
  assert.deepEqual(skeletonSavings(costs, 'laravel'), [60, 72])
  assert.throws(() => skeletonSavings({ ...costs, health: { ...costs.health, symfony: costs.health.kariricode } }, 'symfony'), /no longer costs less than the one of Symfony/)
})
