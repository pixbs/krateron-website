import { HOME, origin, pathOf, tagOf, toAddress } from '@/i18n/address'
import type { Page } from '@/payload-types'
import { type Headed, type Picture, plain } from '@/seo/head'

type Value = null | number | string | string[] | Thing | Thing[] | undefined
type Thing = { [key: string]: Value }

// A value nobody filled in is not said at all.
const filled = (thing: Thing): Thing =>
  Object.fromEntries(
    Object.entries(thing).filter(([, value]) =>
      Array.isArray(value) ? value.length : value !== null && value !== undefined && value !== '',
    ),
  )

const absolute = (address: string) => new URL(address, origin()).href

// What search engines read of a page, in the words of schema.org: the site, the way back to its first page, and the
// thing the page is about, as the admin describes it.
export function structuredData(props: {
  name: string
  page: Pick<Headed, 'description' | 'language' | 'title' | 'written'> & Pick<Page, 'structured'>
  picture: null | Picture
  slug: string
}): Thing {
  const { name, page, picture, slug } = props
  const told = page.structured ?? {}
  const at = (one: string) => absolute(toAddress(page.language, pathOf(one)))

  const common = {
    description: told.about || page.description,
    image: picture && absolute(picture.url),
    author: told.author?.name
      ? filled({
          '@type': told.author.kind || 'Person',
          name: told.author.name,
          url: told.author.url && absolute(told.author.url),
        })
      : null,
  }

  const product = told.kind === 'app' || told.kind === 'game'
  const game = told.kind === 'game'
  const website = filled({
    '@type': 'WebSite',
    '@id': `${at(HOME)}#website`,
    inLanguage: tagOf(page.language),
    name,
    url: at(HOME),
    // The first page is the site's own, and describes it unless it describes a product.
    ...(slug === HOME && !product ? common : {}),
  })
  const way = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name, item: at(HOME) },
      { '@type': 'ListItem', position: 2, name: plain(page.title), item: at(slug) },
    ],
  }
  const runs = told.runs || 'SoftwareApplication'
  const thing = filled({
    // Google shows a game only where it is named as an app too.
    '@type': game ? ['VideoGame', runs] : runs,
    '@id': `${at(slug)}#${told.kind}`,
    name: told.name || name || plain(page.title),
    url: at(slug),
    ...common,
    genre: told.genre,
    applicationCategory: told.category,
    operatingSystem: told.systems?.join(', '),
    ...(game && {
      gamePlatform: told.platforms,
      playMode: told.playMode?.map((mode) => `https://schema.org/${mode}`),
    }),
    inLanguage: page.written.map(tagOf),
    offers:
      typeof told.price === 'number'
        ? filled({ '@type': 'Offer', price: told.price, priceCurrency: told.currency })
        : null,
  })
  return {
    '@context': 'https://schema.org',
    '@graph': [website, ...(slug === HOME || !name ? [] : [way]), ...(product ? [thing] : [])],
  }
}

// Text from the admin may hold </script>, which must not end the script it stands in.
export const asScript = (thing: Thing) => JSON.stringify(thing).replace(/</g, '\\u003c')
