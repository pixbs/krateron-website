import type { MetadataRoute } from 'next'

import { getListedSlugs } from '@/data/pages'
import { hrefLangOf, type Language, languages, origin, pathOf, toAddress } from '@/i18n/address'

// Made at each request, so a page published after the build is in it.
export const dynamic = 'force-dynamic'

// Every page in each language it is written in, with its counterparts.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const written = await Promise.all(languages.map(getListedSlugs))
  const url = (language: Language, slug: string) =>
    new URL(toAddress(language, pathOf(slug)), origin()).href
  return languages.flatMap((language, at) =>
    written[at].map((slug) => ({
      url: url(language, slug),
      alternates: {
        languages: Object.fromEntries(
          languages
            .filter((_, other) => written[other].includes(slug))
            .map((one) => [hrefLangOf(one), url(one, slug)]),
        ),
      },
    })),
  )
}
