import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { expect, languages, pages, PLANET, test } from './visitor'

// How a language is written in a page, where that is not its address.
const written: Record<string, string> = { pt: 'pt-BR', 'zh-hans': 'zh-Hans', 'zh-hant': 'zh-Hant' }
// Search engines read Portuguese for every country.
const hrefLang = (language: string) => (language === 'pt' ? 'pt' : (written[language] ?? language))

// What the site calls itself, wherever it is looked at.
const origin = ({ baseURL }: { baseURL?: string }) =>
  process.env.SITE ? 'https://krateron.com' : baseURL!

const headOf = (page: Page) =>
  page.evaluate(() => {
    const meta = (name: string) =>
      document.querySelector<HTMLMetaElement>(`meta[name="${name}"], meta[property="${name}"]`)
        ?.content
    const links = (rel: string) => [
      ...document.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`),
    ]
    return {
      lang: document.documentElement.lang,
      title: document.title,
      description: meta('description') ?? '',
      robots: meta('robots'),
      canonical: links('canonical').map(({ href }) => href),
      alternates: links('alternate').map(({ href, hreflang }) => [hreflang, href]),
      shared: Object.fromEntries(
        ['url', 'title', 'description', 'locale', 'site_name', 'image', 'image:alt'].map((name) => [
          name,
          meta(`og:${name}`),
        ]),
      ),
      titles: document.querySelectorAll('h1').length,
      structured: [...document.querySelectorAll('script[type="application/ld+json"]')].map(
        ({ textContent }) => JSON.parse(textContent),
      ),
      questionnaire: document.querySelectorAll('a[href*="survey"]').length,
    }
  })

for (const language of languages)
  test(`${language}: each page says what it is, for readers and for search engines`, async ({
    baseURL,
    page,
  }) => {
    for (const path of pages) {
      const address = `/${language}${path}`
      await page.goto(address)
      const head = await headOf(page)
      expect.soft(head.lang, address).toBe(written[language] ?? language)
      expect.soft(head.titles, `${address} has one h1`).toBe(1)
      expect.soft(head.title, address).not.toBe('')
      expect.soft([...head.title].length, head.title).toBeLessThanOrEqual(60)
      // A character of Chinese says as much as two or three letters.
      const [least, most] = /^(ja|ko|zh)/.test(language) ? [30, 95] : [70, 160]
      const { length } = [...head.description]
      expect.soft(length >= least && length <= most, `${address}: ${head.description}`).toBe(true)
      expect.soft(head.robots ?? '', address).not.toContain('noindex')

      const at = (one: string) => `${origin({ baseURL })}/${one}${path}`
      expect.soft(head.canonical, address).toEqual([at(language)])
      // Each page names all languages, itself too, and the address that chooses: only then search engines believe it.
      expect
        .soft(head.alternates, address)
        .toEqual([
          ...languages.map((one) => [hrefLang(one), at(one)]),
          ['x-default', origin({ baseURL }) + path],
        ])
      expect.soft(head.shared, address).toMatchObject({
        url: at(language),
        title: head.title,
        description: head.description,
        locale: expect.stringMatching(/^[a-z]{2}_[A-Z]{2}$/),
        site_name: 'Krateron',
        image: expect.stringMatching(/^https?:/),
        'image:alt': expect.stringMatching(/./),
      })
      expect.soft(JSON.stringify(head.structured), address).toContain('"name":"Krateron"')
      expect.soft(head.questionnaire, `${address} leads to the questionnaire`).toBe(0)
    }
  })

test('the questionnaire is hidden from search engines', async ({ page }) => {
  for (const language of languages) {
    expect((await page.goto(`/${language}/survey`))?.status()).toBe(200)
    const head = await headOf(page)
    expect(head.lang).toBe(written[language] ?? language)
    expect(head.titles).toBe(1)
    expect(head.robots).toContain('noindex')
    expect([...head.canonical, ...head.alternates]).toEqual([])
  }
})

test('the sitemap names every page in every language, the game, and nothing else', async ({
  baseURL,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  const named = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, address]) => address)
  const meant = languages.flatMap((language) => pages.map((page) => `/${language}${page}`))
  expect(named.sort()).toEqual([...meant, '/play/'].map((one) => origin({ baseURL }) + one).sort())
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain(`Sitemap: ${origin({ baseURL })}/sitemap.xml`)
  expect(robots).not.toMatch(/^Disallow: \/$/m)
})

test('the icons, the manifest and the picture to share are there', async ({ page, request }) => {
  await page.goto('/en/')
  const files = await page
    .locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
    .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href))
  expect(files.length).toBeGreaterThanOrEqual(3)
  const { image } = (await headOf(page)).shared
  for (const file of [...files, image!]) {
    const { pathname, search } = new URL(file)
    expect((await request.get(pathname + search)).status(), file).toBe(200)
  }
})

test('an address that has nothing says so, in its language', async ({ page }) => {
  const titles = new Set<string>()
  for (const language of ['en', 'de', 'ja']) {
    expect((await page.goto(`/${language}/nothing-here`))?.status()).toBe(404)
    const head = await headOf(page)
    expect(head.lang).toBe(language)
    expect(head.titles).toBe(1)
    expect(head.robots).toContain('noindex')
    expect([...head.canonical, ...head.alternates]).toEqual([])
    titles.add(head.title)
    await expect(page.locator(`main a[href="/${language}/"]`)).toBeVisible()
  }
  expect(titles.size).toBe(3)
})

for (const address of ['/en/', '/en/privacy', '/en/survey', '/en/nothing-here'])
  for (const width of [390, 1440])
    test(`axe finds no fault at ${address}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto(address)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (address === '/en/') await expect(page.locator('canvas')).toBeVisible(PLANET)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(
        violations.map(({ id, nodes }) => [id, ...nodes.map(({ target }) => target.join(' '))]),
      ).toEqual([])
    })

// A strip over the whole width of the sheet, whose foot is blank.
const strip = async (page: Page, bottom: number) => {
  const { x, width } = (await page.locator('.sheet').boundingBox())!
  return page.screenshot({ clip: { x, y: bottom - 8, width, height: 8 } })
}

for (const address of ['/en/support', '/en/imprint', '/en/nothing-here'])
  for (const width of [390, 1440])
    test(`the sheet of ${address} reaches the foot of a higher window, ${width} px`, async ({
      page,
    }) => {
      const height = 2400
      await page.setViewportSize({ width, height })
      await page.goto(address)
      const { y, height: own } = (await page.locator('.sheet').boundingBox())!
      expect(await strip(page, height)).toEqual(await strip(page, y + own))
      const long = await page.evaluate(() => document.documentElement.scrollHeight)
      expect(long, 'no scrollbar').toBe(height)
    })

test('the sheet of a long page ends above the foot of the page, with the sky under it', async ({
  page,
}) => {
  await page.goto('/en/privacy')
  const under = await page.evaluate(
    () =>
      document.documentElement.scrollHeight -
      scrollY -
      document.querySelector('.sheet')!.getBoundingClientRect().bottom,
  )
  expect(under).toBeCloseTo(48)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('a page of text can be read whole', async ({ page }) => {
    for (const path of ['/en/privacy', '/en/imprint', '/de/support']) {
      await page.goto(path)
      const lines = page.locator('main').locator('h1, h2, p, dt, dd')
      expect(await lines.count(), path).toBeGreaterThan(3)
      await expect(lines.filter({ visible: false }), path).toHaveCount(0)
    }
  })
})
