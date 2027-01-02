import 'server-only'

import config from '@payload-config'
import { revalidateTag, unstable_cache } from 'next/cache'
import { draftMode, headers } from 'next/headers'
import { getPayload, type User, type Where } from 'payload'
import { cache } from 'react'

import type { Media } from '@/payload-types'
import { type Language, languages } from '@/i18n/address'
import { wordsOf } from '@/i18n/words'
import type { Picture } from '@/seo/head'

// One tag covers every page, because each one shows what Site holds.
const TAG = 'pages'

// A cache outlives a build, so what it holds is kept apart by the build that wrote it.
const key = ['pages', process.env.BUILD ?? '']

// The access rules answer the site's own code, which reads what is published.
const site = {
  context: { site: true },
  draft: false,
  fallbackLocale: false,
  overrideAccess: false,
} as const

// Someone signed in reads the latest draft, with their own access.
const drafts = (user: User) =>
  ({ draft: true, fallbackLocale: false, overrideAccess: false, user }) as const

type Reader = ReturnType<typeof drafts> | typeof site

async function read(language: Language, slug: string, reader: Reader) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    depth: 1,
    limit: 1,
    locale: language,
    pagination: false,
    // A draft has no title in a language it is not written in yet.
    where: { slug: { equals: slug }, title: { exists: true } },
    ...reader,
  })
  return docs[0] ?? null
}

// A page in a language, or in English where it is not written in that language yet; null where there is none.
async function page(language: Language, slug: string, reader: Reader) {
  const all = await Promise.all(languages.map((one) => read(one, slug, reader)))
  const own = all[languages.indexOf(language)]
  const found = own ?? all[0]
  return (
    found && {
      ...found,
      language: own ? language : languages[0],
      // The languages it is written in, which are the addresses a search engine is told of.
      written: languages.filter((_, at) => all[at]),
    }
  )
}

// What a guest sees at an address; null where nothing is published.
export const getPublished = unstable_cache(
  (language: Language, slug: string) => page(language, slug, site),
  key,
  { tags: [TAG] },
)

// Who sends the request, by the admin's cookie or an API key; null for a guest.
export const getUser = cache(async () => {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return user
})

// Draft mode, which only the preview route turns on, shows the latest drafts to someone signed in; a guest, and
// every page made ahead, gets what is published without a cookie or a header being read.
export const getEditor = cache(async () => ((await draftMode()).isEnabled ? getUser() : null))

export async function getPage(language: Language, slug: string) {
  const user = await getEditor()
  return user ? page(language, slug, drafts(user)) : getPublished(language, slug)
}

// A shared link asks for one size, so only a picture with that cut is offered.
export const forSharing = (upload: null | number | Media | undefined): null | Picture => {
  if (!upload || typeof upload !== 'object') return null
  const cut = upload.variants?.share
  return cut?.url && cut.width && cut.height
    ? { alt: upload.alt ?? undefined, height: cut.height, url: cut.url, width: cut.width }
    : null
}

// An icon is shown as it was uploaded.
const asIcon = (upload: null | number | Media | undefined) =>
  upload && typeof upload === 'object' && upload.url
    ? {
        sizes: upload.width && upload.height ? `${upload.width}x${upload.height}` : undefined,
        type: upload.mimeType ?? undefined,
        // Under the site's own address, which next.config.ts leads to the store: no visitor's browser asks another host.
        url: upload.url.replace(
          /^https:\/\/[a-z\d]+\.public\.blob\.vercel-storage\.com\//,
          '/files/',
        ),
      }
    : null

export const getSite = unstable_cache(
  async (language: Language) => {
    const payload = await getPayload({ config })
    const { icon, links, name, share, sitemap, touchIcon } = await payload.findGlobal({
      slug: 'site',
      depth: 1,
      locale: language,
      select: {
        icon: true,
        links: true,
        name: true,
        share: true,
        sitemap: true,
        touchIcon: true,
      },
      ...site,
    })
    return {
      // Empty until it is written in the admin.
      name: name ?? '',
      // A row not written in this language yet has no label.
      links: (links ?? []).filter(({ label }) => label),
      share: forSharing(share),
      icon: asIcon(icon),
      touchIcon: asIcon(touchIcon),
      // The addresses beside the pages.
      sitemap: (sitemap ?? []).map(({ url }) => url),
    }
  },
  [...key, 'site'],
  { tags: [TAG] },
)

export const getSpoken = unstable_cache(
  async (language: Language) => {
    const payload = await getPayload({ config })
    return wordsOf(
      await payload.findGlobal({ slug: 'words', depth: 0, locale: language, ...site }),
      language,
    )
  },
  [...key, 'words'],
  { tags: [TAG] },
)

// Only what is published in that language. A draft saved later does not change when a page was last published.
async function publishedIn(language: Language, where?: Where) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    depth: 0,
    locale: language,
    pagination: false,
    select: { slug: true, updatedAt: true },
    where,
    ...site,
  })
  return docs.map(({ slug, updatedAt }) => ({ changed: updatedAt, slug }))
}

// The sitemap names no hidden page.
export const getListed = (language: Language) =>
  publishedIn(language, { hidden: { not_equals: true } })

// The addresses that are made ahead.
export const getSlugs = async (language: Language) =>
  (await publishedIn(language)).map(({ slug }) => slug)

// No page outlives a change.
export function revalidatePages(): void {
  revalidateTag(TAG, { expire: 0 })
}
