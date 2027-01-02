import { describe, expect, it } from 'vitest'

import en from '@/i18n/en'
import { headOf, lostHead } from '@/seo/head'

type Props = Parameters<typeof headOf>[0]

const picture = { alt: 'Ein Bild', height: 630, url: '/share.png', width: 1200 }
const head = (page: Partial<Props['page']> = {}, rest: Partial<Omit<Props, 'page'>> = {}) =>
  headOf({
    draft: false,
    name: 'Site',
    page: {
      description: 'What it is.',
      language: 'de',
      title: 'Hilfe',
      written: ['en', 'de', 'pt', 'zh-hans'],
      ...page,
    },
    picture,
    slug: 'help',
    ...rest,
  })

describe('the head of a page', () => {
  it('names the page, its languages and the address that chooses one', () => {
    expect(head()).toEqual({
      title: 'Hilfe: Site',
      description: 'What it is.',
      robots: undefined,
      alternates: {
        canonical: '/de/help',
        languages: {
          en: '/en/help',
          de: '/de/help',
          pt: '/pt/help',
          'zh-Hans': '/zh-hans/help',
          'x-default': '/help',
        },
      },
      openGraph: {
        type: 'website',
        siteName: 'Site',
        title: 'Hilfe: Site',
        description: 'What it is.',
        url: '/de/help',
        locale: 'de_DE',
        alternateLocale: ['en_US', 'pt_BR', 'zh_CN'],
        images: [picture],
      },
      twitter: { card: 'summary_large_image' },
    })
  })

  it('takes the title written for search results whole', () => {
    expect(head({ searchTitle: 'Hilfe und Kontakt' }).title).toBe('Hilfe und Kontakt')
    expect(head({ title: 'Site' }).title).toBe('Site')
    expect(head({}, { name: '' }).title).toBe('Hilfe')
    expect(head({ title: 'Daten\u00adschutz\u200bseite' }).title).toBe('Datenschutzseite: Site')
  })

  it('gives the first page the address of its language, with a slash', () => {
    const { alternates } = head({}, { slug: 'home' })
    expect(alternates?.canonical).toBe('/de/')
    expect(alternates?.languages?.['x-default']).toBe('/')
  })

  it('keeps a hidden page and a draft out of search engines', () => {
    for (const unlisted of [head({ hidden: true }), head({}, { draft: true })]) {
      expect(unlisted.robots).toEqual({ index: false })
      expect(unlisted.alternates).toBeUndefined()
    }
  })

  it('names no picture where there is none', () => {
    const { openGraph, twitter } = head({}, { picture: null })
    expect(openGraph?.images).toBeUndefined()
    expect(twitter).toEqual({ card: 'summary' })
  })
})

describe('the head of a wrong address', () => {
  it('says so, with the name of the site where there is one', () => {
    const { lost } = en
    expect(lostHead(lost, 'A $& B')).toEqual({
      title: 'No such page: A $& B',
      description: 'This page does not exist.',
      robots: { index: false },
    })
    expect(lostHead(lost, '').title).toBe(lost.title)
  })
})
