import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { forSharing, getEditor, getPage, getSite, getSlugs, getSpoken } from '@/data/pages'
import { Frame } from '@/ds/templates/Frame'
import { Lost } from '@/ds/templates/Lost'
import { Section } from '@/ds/templates/Section'
import { hasLanguage, HOME, languages, tagOf } from '@/i18n/address'
import { headOf, lostHead } from '@/seo/head'

import { asScript, structuredData } from './structured'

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

// The name of the site and the picture to share, in the language the page is shown in, which is also the one to share.
async function shared({ image, language }: NonNullable<Awaited<ReturnType<typeof getPage>>>) {
  const { name, share } = await getSite(language)
  return { name, picture: forSharing(image) ?? share }
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/[[...path]]'>): Promise<Metadata> {
  const { lang, path } = await params
  const shown = await show(lang, path)
  if (!shown) {
    const language = hasLanguage(lang) ? lang : languages[0]
    const [{ lost }, { name }] = await Promise.all([getSpoken(language), getSite(language)])
    return lostHead(lost, name)
  }
  const { page, slug } = shown
  const [{ name, picture }, editor] = await Promise.all([shared(page), getEditor()])
  return headOf({ draft: Boolean(editor), name, page, picture, slug })
}

export default async function Page({ params }: PageProps<'/[lang]/[[...path]]'>) {
  const { lang, path } = await params
  const shown = await show(lang, path)
  if (!shown) return <Gone lang={lang} />
  const { language, page, slug } = shown
  const [words, site, { picture }] = await Promise.all([
    getSpoken(language),
    getSite(language),
    shared(page),
  ])
  const sections = page.sections ?? []
  const shownIn = page.language
  const data = structuredData({ name: site.name, page, picture, slug })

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
  const [words, { links, name }] = await Promise.all([getSpoken(language), getSite(language)])
  return (
    <>
      <Lost labels={words} language={language} links={links} name={name} words={words.lost} />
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
