import { type Language, toHref } from '@/i18n/address'
import type { HeroBlock } from '@/payload-types'

// The first screen. A plain stand-in: issue 24 draws it as the site of today does.
export function Hero(props: { language: Language; section: HeroBlock; title: string }) {
  const { heading, lines, links } = props.section
  return (
    <>
      <h1>{heading || props.title}</h1>
      <div className="words">
        {lines?.map(({ id, text }) => (
          <p key={id}>{text}</p>
        ))}
      </div>
      <div className="badges">
        {links?.map(({ id, label, note, url }) => (
          <a className="badge" href={toHref(props.language, url)} key={id}>
            <span>
              <span>
                <b>{label}</b>
                {note && <i>{note}</i>}
              </span>
            </span>
          </a>
        ))}
      </div>
    </>
  )
}
