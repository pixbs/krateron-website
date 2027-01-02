import { expect, languages, pages, test } from './visitor'

const still = { maxRedirects: 0 }

test('every page answers in every language, and no two share a title or a description', async ({
  request,
}) => {
  const heads: string[] = []
  const read = async (address: string) => {
    const answer = await request.get(address, still)
    expect(answer.status(), address).toBe(200)
    const html = await answer.text()
    for (const pattern of [/<title>(.+?)<\/title>/, /<meta name="description" content="(.+?)"/])
      heads.push(html.match(pattern)?.[1] ?? `nothing at ${address}`)
  }
  for (const page of pages)
    await Promise.all(languages.map((language) => read(`/${language}${page}`)))
  expect(heads.filter((one, at) => heads.indexOf(one) !== at)).toEqual([])
})

test('an address without a language leads on by the languages of the browser and keeps nothing', async ({
  request,
}) => {
  for (const page of [...pages, '/survey'])
    for (const [asked, language] of [
      ['de-AT,de;q=0.9,en;q=0.8', 'de'],
      ['nl,fr;q=0.7,uk;q=0.8', 'uk'],
      ['pt-PT', 'pt'],
      ['zh-TW', 'zh-hant'],
      ['zh-CN', 'zh-hans'],
      ['fr;q=0,it;q=0.1', 'it'],
      ['nl', 'en'],
    ]) {
      const answer = await request.get(`${page}?a=1`, {
        ...still,
        headers: { 'Accept-Language': asked },
      })
      const { location, vary, ...headers } = answer.headers()
      expect(answer.status(), page).toBe(302)
      expect(new URL(location, answer.url()).href).toBe(
        new URL(`/${language}${page}?a=1`, answer.url()).href,
      )
      expect(headers['cache-control']).toBe('no-store')
      expect(vary.toLowerCase()).toContain('accept-language')
      expect(headers['set-cookie']).toBeUndefined()
    }
})

test('a page has one address: the first page ends in a slash, every other one does not', async ({
  request,
}) => {
  for (const [from, to] of [
    ['/en', '/en/'],
    ['/zh-hans', '/zh-hans/'],
    ['/en/privacy/', '/en/privacy'],
    ['/play', '/play/'],
  ]) {
    const answer = await request.get(from, still)
    expect([301, 308], from).toContain(answer.status())
    expect(new URL(answer.headers().location, answer.url()).pathname).toBe(to)
  }
  expect((await request.get('/en/home', still)).status()).toBe(404)
})

test('the site says what a browser may do with it', async ({ request }) => {
  for (const address of ['/en/', '/de/privacy', '/en/survey', '/en/nothing-here']) {
    const headers = (await request.get(address)).headers()
    expect(headers, address).toMatchObject({
      'cross-origin-opener-policy': 'same-origin',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'strict-transport-security': expect.stringMatching(/max-age=\d{8}/),
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
    })
    for (const rule of ["default-src 'self'", "object-src 'none'", "frame-ancestors 'self'"])
      expect(headers['content-security-policy']).toContain(rule)
    expect(headers['x-powered-by']).toBeUndefined()
    expect(headers['set-cookie']).toBeUndefined()
  }
})

test('the web game answers under /play/', async ({ request }) => {
  const online = await fetch('https://krateron.com/play/', { method: 'HEAD' }).catch(() => null)
  test.skip(!online, 'The files of the game come from the internet.')
  const game = await request.get('/play/', still)
  expect(game.status()).toBe(200)
  expect(await game.text()).toContain('<canvas')
  const code = await request.get('/play/krateron.wasm', still)
  expect(code.headers()['content-type']).toBe('application/wasm')
})
