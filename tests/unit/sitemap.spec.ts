import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Language } from '@/i18n/address'

const listed: Partial<Record<Language, string[]>> = {}
const further: string[] = []

vi.mock('@/data/pages', () => ({
  getListed: async (language: Language) =>
    (listed[language] ?? []).map((slug) => ({ changed: '2027-01-01T00:00:00.000Z', slug })),
  getSite: async () => ({ sitemap: further }),
}))

const { default: sitemap } = await import('@/app/sitemap')

const path = (url: string | undefined) => new URL(url ?? '').pathname
const urls = async () => (await sitemap()).map(({ url }) => path(url))

beforeEach(() => {
  for (const language of Object.keys(listed)) delete listed[language as Language]
  further.length = 0
})

describe('the sitemap', () => {
  it('names a page only in the languages it is written in, each with the others', async () => {
    Object.assign(listed, { en: ['home', 'help'], 'zh-hant': ['home'] })
    expect(await urls()).toEqual(['/en/', '/en/help', '/zh-hant/'])
    const [home, help] = await sitemap()
    const to = (page: typeof home) =>
      Object.entries(page.alternates?.languages ?? {}).map(([tag, url]) => [tag, path(url)])
    expect(to(home)).toEqual([
      ['en', '/en/'],
      ['zh-Hant', '/zh-hant/'],
      ['x-default', '/'],
    ])
    expect(to(help)).toEqual([
      ['en', '/en/help'],
      ['x-default', '/help'],
    ])
    expect(home.lastModified).toBe('2027-01-01T00:00:00.000Z')
  })

  it('ends with the addresses Site names, without a language', async () => {
    Object.assign(listed, { en: ['home'] })
    further.push('/app/')
    expect(await urls()).toEqual(['/en/', '/app/'])
  })
})
