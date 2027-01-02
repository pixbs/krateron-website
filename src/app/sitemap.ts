import type { MetadataRoute } from 'next'

import { getListed, getSite } from '@/data/pages'
import { hrefLangOf, type Language, languages, origin, pathOf, toAddress } from '@/i18n/address'

// Made at each request, so a page published after the build is in it.
export const dynamic = 'force-dynamic'

const absolute = (path: string) => new URL(path, origin()).href

// Every page in each language it is written in, with its counterparts, then what Site names beside the pages.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [further, ...listed] = await Promise.all([
    getSite(languages[0]).then((site) => site.sitemap),
    ...languages.map(getListed),
  ])
  const url = (language: Language, slug: string) => absolute(toAddress(language, pathOf(slug)))
  return [
    ...languages.flatMap((language, at) =>
      listed[at].map(({ changed, slug }) => ({
        url: url(language, slug),
        lastModified: changed,
        alternates: {
          languages: {
            ...Object.fromEntries(
              languages
                .filter((_, other) => listed[other].some((page) => page.slug === slug))
                .map((one) => [hrefLangOf(one), url(one, slug)]),
            ),
            'x-default': absolute(pathOf(slug)),
          },
        },
      })),
    ),
    ...further.map((path) => ({ url: absolute(path) })),
  ]
}
