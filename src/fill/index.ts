import { fileURLToPath } from 'node:url'
import type { Payload } from 'payload'

import { type Language, languages } from '@/i18n/address'
import type { Page } from '@/payload-types'

import { homePage } from './home'
import { textPage } from './text'
import { read, wordsOf } from './words'

const [english, ...others] = languages

// All of it or nothing: what a stopped run left half done would count as written by somebody the next time.
async function whole(
  payload: Payload,
  write: (req: { transactionID: number | string }) => Promise<void>,
) {
  const transactionID = await payload.db.beginTransaction()
  if (transactionID === null) throw new Error('The database has no transactions.')
  try {
    await write({ transactionID })
    await payload.db.commitTransaction(transactionID)
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID)
    throw error
  }
}

// Writes a page in every language, unless there is one at its address.
async function page(
  payload: Payload,
  slug: string,
  write: (language: Language) => Partial<Page>,
): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: 'pages',
    overrideAccess: true,
    where: { slug: { equals: slug } },
  })
  if (totalDocs) return false
  await whole(payload, async (req) => {
    const shared = { depth: 0, overrideAccess: true, req } as const
    const { id } = await payload.create({
      ...shared,
      collection: 'pages',
      data: { ...write(english), slug, _status: 'published' } as Page,
      locale: english,
    })
    for (const locale of others)
      await payload.update({
        ...shared,
        id,
        collection: 'pages',
        data: { ...write(locale), _status: 'published' },
        locale,
      })
  })
  return true
}

// The links at the foot of every page of today.
const links = [
  ...read('today/parts/links.html').matchAll(/href="\{\{root\}\}(.+?)">\{\{(.+?)\}\}</g),
].map(([, url, word]) => ({ url, word }))

// Writes the values every page shares, unless somebody has: the admin saves none without a name.
async function site(payload: Payload): Promise<boolean> {
  const before = await payload.findGlobal({
    slug: 'site',
    depth: 0,
    locale: english,
    overrideAccess: true,
  })
  if (before.name) return false
  const name = homePage(english).title
  await whole(payload, async (req) => {
    const shared = { depth: 0, overrideAccess: true, req } as const
    const picture = async (file: string, alt: (language: Language) => string) => {
      const { id } = await payload.create({
        ...shared,
        collection: 'media',
        data: { alt: alt(english) },
        filePath: fileURLToPath(new URL(`../../public/assets/${file}`, import.meta.url)),
        locale: english,
      })
      for (const locale of others)
        await payload.update({
          ...shared,
          id,
          collection: 'media',
          data: { alt: alt(locale) },
          locale,
        })
      return id
    }
    const labelled = (language: Language) =>
      links.map(({ url, word }) => ({ label: wordsOf(language)(word), url }))
    const { links: rows } = await payload.updateGlobal({
      ...shared,
      slug: 'site',
      data: {
        name,
        links: labelled(english),
        share: await picture('share.png', (language) => wordsOf(language)('share.picture')),
        icon: await picture('icon.png', () => name),
        touchIcon: await picture('icon-apple.png', () => name),
        // The web game, which is no page of the admin.
        sitemap: [{ url: '/play/' }],
      },
      locale: english,
    })
    // The rows are shared by the languages, so each keeps its id.
    for (const locale of others)
      await payload.updateGlobal({
        ...shared,
        slug: 'site',
        data: { links: labelled(locale).map((link, at) => ({ ...link, id: rows?.[at].id })) },
        locale,
      })
  })
  return true
}

// Fills an empty database with the site of today, in every language, and leaves alone what is there. Says what it wrote.
export async function fill(payload: Payload): Promise<string[]> {
  const written: string[] = []
  if (await site(payload)) written.push('site')
  if (await page(payload, 'home', homePage)) written.push('home')
  for (const name of ['privacy', 'imprint', 'support'])
    if (await page(payload, name, (language) => textPage(name, language))) written.push(name)
  return written
}
