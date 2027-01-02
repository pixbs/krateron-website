import { describe, expect, it } from 'vitest'

import { asScript, structuredData } from '@/app/(frontend)/[lang]/[[...path]]/structured'
import { origin } from '@/i18n/address'

type Props = Parameters<typeof structuredData>[0]

const site = origin().href.slice(0, -1)
const picture = { height: 630, url: '/share.png', width: 1200 }
const graph = (structured: Props['page']['structured'], rest: Partial<Props> = {}) =>
  structuredData({
    name: 'Site',
    page: {
      description: 'What the page says.',
      language: 'zh-hant',
      structured,
      title: 'A page',
      written: ['en', 'pt', 'zh-hant'],
    },
    picture,
    slug: 'home',
    ...rest,
  })['@graph'] as Record<string, unknown>[]

const website = {
  '@type': 'WebSite',
  '@id': `${site}/zh-hant/#website`,
  inLanguage: 'zh-Hant',
  name: 'Site',
  url: `${site}/zh-hant/`,
}

describe('the structured data of a page', () => {
  it('names the site on every page, and the way back below the first', () => {
    expect(graph({}, { slug: 'help' })).toEqual([
      website,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Site', item: `${site}/zh-hant/` },
          { '@type': 'ListItem', position: 2, name: 'A page', item: `${site}/zh-hant/help` },
        ],
      },
    ])
  })

  it('describes the site on its first page', () => {
    const author = { kind: 'Organization', name: 'We', url: '/about' } as const
    expect(graph({ kind: 'website', about: 'What the site is.', author })).toEqual([
      {
        ...website,
        description: 'What the site is.',
        image: `${site}/share.png`,
        author: { '@type': 'Organization', name: 'We', url: `${site}/about` },
      },
    ])
    expect(graph(undefined)[0].description).toBe('What the page says.')
  })

  it('describes a game, with every value of the admin', () => {
    const [first, game, ...rest] = graph({
      kind: 'game',
      name: 'Chess',
      about: 'A board of 64 fields.',
      genre: 'Strategy',
      runs: 'MobileApplication',
      category: 'GameApplication',
      systems: ['iOS', 'Android'],
      platforms: ['iPhone', 'Web'],
      playMode: ['SinglePlayer'],
      price: 0,
      currency: 'EUR',
      author: { kind: 'Person', name: 'Ada', url: 'https://example.com' },
    })
    expect(rest).toEqual([])
    expect(first).toEqual(website)
    expect(game).toEqual({
      '@type': ['VideoGame', 'MobileApplication'],
      '@id': `${site}/zh-hant/#game`,
      name: 'Chess',
      url: `${site}/zh-hant/`,
      description: 'A board of 64 fields.',
      image: `${site}/share.png`,
      author: { '@type': 'Person', name: 'Ada', url: 'https://example.com/' },
      genre: 'Strategy',
      applicationCategory: 'GameApplication',
      operatingSystem: 'iOS, Android',
      gamePlatform: ['iPhone', 'Web'],
      playMode: ['https://schema.org/SinglePlayer'],
      inLanguage: ['en', 'pt-BR', 'zh-Hant'],
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
    })
  })

  it('says nothing that is not filled in, nor what belongs to another kind', () => {
    const [, app] = graph(
      { kind: 'app', platforms: ['iPhone'], playMode: ['CoOp'], systems: [], author: {} },
      { picture: null },
    )
    expect(app).toEqual({
      '@type': 'SoftwareApplication',
      '@id': `${site}/zh-hant/#app`,
      name: 'Site',
      url: `${site}/zh-hant/`,
      description: 'What the page says.',
      inLanguage: ['en', 'pt-BR', 'zh-Hant'],
    })
  })

  it('cannot end the script it stands in', () => {
    expect(asScript({ name: '</script>' })).not.toContain('<')
  })
})
