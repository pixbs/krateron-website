import type { Metadata } from 'next'

import { hrefLangOf, type Language, openGraphLocales, pathOf, toAddress } from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'

export type Picture = { alt?: string; height: number; url: string; width: number }

export type Headed = {
  description?: null | string
  hidden?: boolean | null
  // The language the page is shown in, English where it is not written in the one of the address.
  language: Language
  searchTitle?: null | string
  title: string
  // The languages it is written in.
  written: Language[]
}

const unseen = { index: false } as const

// A title without the places where its heading may break.
export const plain = (title: string) => title.replace(/[\u00ad\u200b]/g, '')

// A title in a tab and a search result, followed by the name of the site.
const named = (title: string, name: string) =>
  name && title !== name ? `${title}: ${name}` : title

// What search engines and shared links read of a page.
export function headOf(props: {
  // A draft is for whoever is signed in, so nothing keeps it.
  draft: boolean
  name: string
  page: Headed
  picture: null | Picture
  slug: string
}): Metadata {
  const { draft, name, page, picture, slug } = props
  const { language, written } = page
  const address = (one: Language) => toAddress(one, pathOf(slug))
  const title = page.searchTitle || named(plain(page.title), name)
  const description = page.description || undefined
  const listed = !page.hidden && !draft
  return {
    title,
    description,
    robots: listed ? undefined : unseen,
    alternates: listed
      ? {
          canonical: address(language),
          languages: {
            ...Object.fromEntries(written.map((one) => [hrefLangOf(one), address(one)])),
            // The address without a language is for all who speak none of them.
            'x-default': pathOf(slug),
          },
        }
      : undefined,
    openGraph: {
      type: 'website',
      siteName: name || undefined,
      title,
      description,
      url: address(language),
      locale: openGraphLocales[language],
      alternateLocale: written
        .filter((one) => one !== language)
        .map((one) => openGraphLocales[one]),
      images: picture ? [picture] : undefined,
    },
    // The large card is a frame for a picture.
    twitter: { card: picture ? 'summary_large_image' : 'summary' },
  }
}

type Lost = Dictionary['lost']

export const lostTitle = ({ tab, title }: Pick<Lost, 'tab' | 'title'>, name: string) =>
  name ? tab.replace('{name}', () => name) : title

export const lostHead = (lost: Lost, name: string): Metadata => ({
  title: lostTitle(lost, name),
  description: lost.description,
  robots: unseen,
})
