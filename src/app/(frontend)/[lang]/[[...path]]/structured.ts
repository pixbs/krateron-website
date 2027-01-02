import { HOME, type Language, origin, pathOf, tagOf, toAddress } from '@/i18n/address'

type Thing = { [key: string]: null | number | string | Thing | Thing[] | undefined }

// What search engines read of a page: the site, and the way back to its first page.
export function structuredData(props: {
  language: Language
  name: string
  slug: string
  page: { description?: null | string; title: string }
}): Thing {
  const { language, name, page, slug } = props
  const absolute = (one: string) => new URL(toAddress(language, pathOf(one)), origin()).href
  const website = {
    '@type': 'WebSite',
    '@id': `${absolute(HOME)}#website`,
    inLanguage: tagOf(language),
    name,
    url: absolute(HOME),
  }
  const way = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name, item: absolute(HOME) },
      { '@type': 'ListItem', position: 2, name: page.title, item: absolute(slug) },
    ],
  }
  return {
    '@context': 'https://schema.org',
    '@graph': slug === HOME || !name ? [website] : [website, way],
  }
}

// Text from the admin may hold </script>, which must not end the script it stands in.
export const asScript = (thing: Thing) => JSON.stringify(thing).replace(/</g, '\\u003c')
