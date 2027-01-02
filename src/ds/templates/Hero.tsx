import { Fragment } from 'react'

import { type Language, toHref } from '@/i18n/address'
import type { HeroBlock } from '@/payload-types'

import { wholeOf } from '../molecules/Heading'
import { fit } from './HeroFit'
import { HeroIcon } from './HeroIcon'
import { highOf, piecesOf, sizesOf } from './HeroLetters'
import { HeroHeading, HeroStage } from './HeroStage'

// A screen with a heading in the largest letters, lines under it, links on plates and a scene behind it all. Frame.tsx
// stands around it.
export function Hero(props: {
  language: Language
  name: string
  section: HeroBlock
  title: string
}) {
  const { language, name, section, title } = props
  const { anchor } = section
  // A draft has rows that are not written yet.
  const lines = (section.lines ?? []).filter(({ text }) => text)
  const links = (section.links ?? []).filter(({ label }) => label)
  const heading = section.heading?.trim() || title
  // The letters are drawn as capitals, so the name may be written in them too.
  const isName = heading.toLowerCase() === name.toLowerCase()
  const pieces = piecesOf(heading, language)
  const scene = !section.scene || section.scene === 'none' ? null : section.scene

  return (
    <>
      <HeroStage key={scene} scene={scene} />
      <HeroHeading
        high={highOf(pieces)}
        isName={isName}
        id={anchor ?? undefined}
        label={isName ? name : heading.replace(/[\u00ad\u200b]/g, '')}
        pieces={pieces}
        sizes={sizesOf(pieces)}
      />
      {lines.length > 0 && (
        <div className="home__words">
          {lines.map(({ id, text }) => (
            <p key={id}>
              {/* The sign for a place to break would move the letters after it by a part of a pixel. */}
              <span className={wholeOf(text)}>
                {text.split('\u200b').map((part, at) => (
                  <Fragment key={at}>
                    {at > 0 && <wbr />}
                    {part}
                  </Fragment>
                ))}
              </span>
            </p>
          ))}
        </div>
      )}
      <div className="home__room" data-scene={scene} />
      {links.length > 0 && (
        <div className="home__links">
          {links.map(({ icon, id, label, note, url }) => (
            <a className="badge" href={toHref(language, url)} key={id}>
              <span>
                {icon && icon !== 'none' && <HeroIcon name={icon} />}
                <span>
                  <b>{label}</b>
                  {note && <i>{note}</i>}
                </span>
              </span>
            </a>
          ))}
        </div>
      )}
      <style dangerouslySetInnerHTML={{ __html: '' }} suppressHydrationWarning />
      <script
        dangerouslySetInnerHTML={{
          __html: `(${fit.toString()})(document.currentScript.closest('.home'))`,
        }}
      />
    </>
  )
}
