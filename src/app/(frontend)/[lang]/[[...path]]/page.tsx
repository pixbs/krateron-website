import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { forSharing, getPage, getSite, getSlugs, getSpoken } from '@/data/pages'
import { Frame } from '@/ds/templates/Frame'
import { Lost } from '@/ds/templates/Lost'
import { Section } from '@/ds/templates/Section'
import {
  hasLanguage,
  HOME,
  hrefLangOf,
  type Language,
  languages,
  openGraphLocales,
  pathOf,
  tagOf,
  toAddress,
} from '@/i18n/address'

import { asScript, structuredData } from './structured'

// A title in a tab and a search result, followed by the name of the site.
const named = (title: string, name: string) =>
  name && title !== name ? `${title}: ${name}` : title

// Pages are static and made at each request in draft mode alone, so no `dynamic` is set: force-static would hide who
// is signed in, and even naming 'auto' makes every page dynamic.
export async function generateStaticParams() {
  const slugs = await Promise.all(languages.map(getSlugs))
  return languages.flatMap((lang, at) =>
    slugs[at].map((slug) => ({ lang, path: slug === HOME ? [] : [slug] })),
  )
}

// What an address shows; the first page has one address, which ends in the language.
async function show(lang: string, path: string[] = []) {
  if (!hasLanguage(lang) || path.length > 1 || path[0] === HOME) return null
  const slug = path[0] ?? HOME
  const page = await getPage(lang, slug)
  return page && { language: lang, page, slug }
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/[[...path]]'>): Promise<Metadata> {
  const { lang, path } = await params
  const shown = await show(lang, path)
  if (!shown) {
    const language = hasLanguage(lang) ? lang : languages[0]
    const [{ lost }, { name }] = await Promise.all([getSpoken(language), getSite(language)])
    return { title: named(lost.title, name), robots: { index: false } }
  }
  const { page, slug } = shown
  // A page not written in this language shows the English one, which is also the one to share.
  const shownIn = page.language
  const { name, share } = await getSite(shownIn)
  const written = page.written
  const address = (one: Language) => toAddress(one, pathOf(slug))
  const title = page.searchTitle || named(page.title, name)
  const description = page.description ?? undefined
  const picture = forSharing(page.image) ?? share
  return {
    title,
    description,
    robots: page.hidden ? { index: false } : undefined,
    alternates: page.hidden
      ? undefined
      : {
          canonical: address(shownIn),
          languages: {
            ...Object.fromEntries(written.map((one) => [hrefLangOf(one), address(one)])),
            // The address without a language is for all who speak none of them.
            'x-default': pathOf(slug),
          },
        },
    openGraph: {
      type: 'website',
      siteName: name || undefined,
      title,
      description,
      url: address(shownIn),
      locale: openGraphLocales[shownIn],
      alternateLocale: written.filter((one) => one !== shownIn).map((one) => openGraphLocales[one]),
      images: picture ? [picture] : undefined,
    },
    twitter: { card: 'summary_large_image' },
  }
}

export default async function Page({ params }: PageProps<'/[lang]/[[...path]]'>) {
  const { lang, path } = await params
  const shown = await show(lang, path)
  if (!shown) return <Gone lang={lang} />
  const { language, page, slug } = shown
  const [words, site] = await Promise.all([getSpoken(language), getSite(language)])
  const sections = page.sections ?? []
  const shownIn = page.language
  const data = structuredData({ language: shownIn, name: site.name, page, slug })

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: asScript(data) }} type="application/ld+json" />
      <Frame
        hero={sections[0]?.blockType === 'hero'}
        lang={shownIn === language ? undefined : tagOf(shownIn)}
        language={language}
        links={site.links}
        name={site.name}
        slug={slug}
        title={page.title}
        words={words}
      >
        {sections.map((section) => (
          <Section
            key={section.id}
            language={language}
            name={site.name}
            section={section}
            title={page.title}
            words={words}
          />
        ))}
      </Frame>
    </>
  )
}

// Next.js draws a not-found file only in the browser, so the page draws it, and a 404 thrown where the browser never renders sets the status.
async function Gone({ lang }: { lang: string }) {
  // A page made at each request, in draft mode or in development, sends its status before the boundary below fails.
  if (process.env.NODE_ENV === 'development' || (await draftMode()).isEnabled) notFound()
  const language = hasLanguage(lang) ? lang : languages[0]
  const [{ lost }, { name }] = await Promise.all([getSpoken(language), getSite(language)])
  return (
    <>
      <Lost home={toAddress(language, '/')} name={name} words={lost} />
      <noscript>
        <Suspense>
          <Missing />
        </Suspense>
      </noscript>
    </>
  )
}

function Missing(): never {
  notFound()
}
