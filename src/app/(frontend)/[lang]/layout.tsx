import '@/ds/index.css'

import type { Metadata, Viewport } from 'next'

import { getEditor, getSite, getSpoken } from '@/data/pages'
import { theme } from '@/ds/atoms/browser'
import { hasLanguage, languages, origin, tagOf } from '@/i18n/address'
import { Speak } from '@/i18n/Spoken'
import { wordsOf } from '@/i18n/words'

import { Editing } from './editing'

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params
  const site = await getSite(hasLanguage(lang) ? lang : languages[0]).catch(() => null)
  return {
    metadataBase: origin(),
    icons: { icon: site?.icon ?? undefined, apple: site?.touchIcon ?? undefined },
  }
}
export const viewport: Viewport = { themeColor: theme }

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  const language = hasLanguage(lang) ? lang : languages[0]
  // The frame stands without the admin, so that a failure there reaches the page of an error.
  const [words, site, editor] = await Promise.all([
    getSpoken(language).catch(() => wordsOf(null, language)),
    getSite(language).catch(() => null),
    getEditor().catch(() => null),
  ])

  return (
    <html lang={tagOf(language)}>
      <body>
        <Speak
          links={(site?.links ?? []).map(({ id, label, url }) => ({ id, label, url }))}
          name={site?.name ?? ''}
          words={{
            error: words.error,
            languages: words.languages,
            links: words.links,
            lost: words.lost,
          }}
        >
          {children}
        </Speak>
        {/* Only a render in draft mode for someone signed in has it, never a page made ahead. */}
        {editor && <Editing words={words.draft} />}
      </body>
    </html>
  )
}
