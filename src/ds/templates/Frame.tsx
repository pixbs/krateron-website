import type { ReactNode } from 'react'

import { type Language, toAddress } from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'

import { Heading } from '../molecules/Heading'
import { Links, type SiteLink } from '../molecules/Links'

// What stands around the sections of a page: a first screen fills the window and has the links at its foot, a page
// of text is a sheet under the name of the site.
export function Frame(props: {
  children: ReactNode
  hero: boolean
  language: Language
  links: SiteLink[]
  name: string
  slug: string
  title: string
  words: Pick<Dictionary, 'languages' | 'links'>
  // The language of the sections, where it is another.
  lang?: string
}) {
  const { children, hero, lang, language, name, title } = props
  const links = (
    <Links language={language} links={props.links} slug={props.slug} words={props.words} />
  )
  if (hero)
    return (
      <div className="home">
        <main lang={lang}>{children}</main>
        <footer>{links}</footer>
      </div>
    )
  return (
    <div className="text">
      <header>
        <a href={toAddress(language, '/')} translate="no">
          {name}
        </a>
        {links}
      </header>
      <main lang={lang}>
        <Heading>{title}</Heading>
        {children}
      </main>
    </div>
  )
}
