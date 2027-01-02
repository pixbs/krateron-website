import { Children, isValidElement, type ReactNode } from 'react'

import { type Language, toAddress } from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'
import type { Page } from '@/payload-types'

import { loadLetters } from '../atoms/letters'
import { Heading } from '../molecules/Heading'
import { Links, type SiteLink } from '../molecules/Links'
import { Opening } from './HeroStage'

type Section = NonNullable<Page['sections']>[number]

const isHero = (part: ReactNode) =>
  isValidElement<{ section?: Section }>(part) && part.props.section?.blockType === 'hero'

// What stands around the sections of a page. Each hero fills a window, all between two of them share a sheet, and
// whatever comes first has the links of the site: a hero at its foot, a sheet above it, beside the name.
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
  loadLetters(language)
  const links = (
    <Links language={language} links={props.links} slug={props.slug} words={props.words} />
  )

  const bands: { hero: boolean; parts: ReactNode[] }[] = hero
    ? []
    : [{ hero: false, parts: [<Heading key="title">{title}</Heading>] }]
  for (const part of Children.toArray(children)) {
    const last = bands.at(-1)
    if (isHero(part)) bands.push({ hero: true, parts: [part] })
    else if (last && !last.hero) last.parts.push(part)
    else bands.push({ hero: false, parts: [part] })
  }

  // A page has one main part, which is the band itself where there is no other.
  const alone = bands.length === 1
  const Main = alone ? 'main' : 'div'
  const drawn = bands.map((band, at) =>
    band.hero ? (
      <div className="home" key={at}>
        <Main className="home__main" lang={lang}>
          {at === 0 ? <Opening>{band.parts}</Opening> : band.parts}
        </Main>
        {at === 0 && <footer>{links}</footer>}
      </div>
    ) : (
      <div className="text" key={at}>
        {at === 0 && (
          <header>
            <a href={toAddress(language, '/')} translate="no">
              {name}
            </a>
            {links}
          </header>
        )}
        <Main className="sheet" lang={lang}>
          {band.parts}
        </Main>
      </div>
    ),
  )
  return alone ? drawn : <main>{drawn}</main>
}
