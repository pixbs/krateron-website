import type { Page } from '@playwright/test'

import { cases, controls, type Spoken, words } from './content'
import { expect, PLANET, test } from './test'

// Each text and control that stands outside the window at its side, and the page itself where it scrolls that way.
const outside = (page: Page) =>
  page.evaluate(() => {
    const wide = document.documentElement.clientWidth
    const beyond = ({ left, right, width }: DOMRect) => width > 1 && (left < -1 || right > wide + 1)
    const found: string[] = []
    if (document.documentElement.scrollWidth > wide) found.push('the page scrolls sideways')
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      if (!text.textContent?.trim() || !text.parentElement?.checkVisibility()) continue
      const range = document.createRange()
      range.selectNodeContents(text)
      if ([...range.getClientRects()].some(beyond)) found.push(text.textContent)
    }
    for (const control of document.querySelectorAll('main :is(a, button, input, select, textarea)'))
      if (!control.matches('[aria-hidden]') && beyond(control.getBoundingClientRect()))
        found.push(control.outerHTML.slice(0, 80))
    return found
  })

for (const [slug, { links }] of Object.entries(cases))
  for (const language of Object.keys(words) as Spoken[])
    for (const width of [320, 1440])
      test(`${slug} in ${language} at ${width} px: all parts are drawn and stay in the window`, async ({
        page,
      }) => {
        const { label, text, title } = words[language]
        await page.setViewportSize({ width, height: 800 })
        expect((await page.goto(`/${language}/${slug}`))?.status()).toBe(200)
        await page.evaluate(() => document.fonts.ready)

        const heading = page.getByRole('heading', { level: 1 })
        await expect(heading).toHaveCount(1)
        await expect(heading).toContainText(title)
        const main = page.locator('main')
        await expect(main.getByRole('link', { name: label })).toHaveCount(links)
        for (const link of await main.getByRole('link').all()) await expect(link).toBeVisible()
        // In the two texts the sentence stands twice each, and once over the form.
        for (const line of await main.locator('p', { hasText: text }).all())
          await expect(line).toBeVisible()
        for (const [role, count] of Object.entries(controls))
          await expect(main.getByRole(role as keyof typeof controls)).toHaveCount(count)
        await expect(main.getByRole('button')).toBeVisible()
        expect(await outside(page)).toEqual([])
        // The scene is fetched once its screen is in sight, and moves nothing out of the window.
        await main.getByRole('link').first().scrollIntoViewIfNeeded()
        await expect(main.locator('canvas')).toBeVisible(PLANET)
        expect(await outside(page)).toEqual([])
      })
