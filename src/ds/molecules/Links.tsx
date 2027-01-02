import {
  HOME,
  hrefLangOf,
  type Language,
  languages,
  names,
  pathOf,
  tagOf,
  toAddress,
  toHref,
} from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'

export type SiteLink = { id?: null | string; label: string; url: string }

// The links of the site and its languages, which open on a plate.
export function Links(props: {
  language: Language
  links: SiteLink[]
  words: Pick<Dictionary, 'languages' | 'links'>
  // The page they stand on; none for an address that has none.
  slug?: string
}) {
  const { language, links, slug = HOME, words } = props
  return (
    <div className="links">
      {links.length > 0 && (
        <nav aria-label={words.links}>
          {links.map(({ id, label, url }) => (
            <a
              aria-current={props.slug && url === pathOf(slug) ? 'page' : undefined}
              href={toHref(language, url)}
              key={id}
            >
              {label}
            </a>
          ))}
        </nav>
      )}
      <details>
        <summary>{names[language]}</summary>
        <nav aria-label={words.languages}>
          {languages.map((one) => (
            <a
              aria-current={one === language ? 'true' : undefined}
              href={toAddress(one, pathOf(slug))}
              hrefLang={hrefLangOf(one)}
              key={one}
              lang={tagOf(one)}
            >
              {names[one]}
            </a>
          ))}
        </nav>
      </details>
    </div>
  )
}
