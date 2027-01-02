import { type Language, toAddress } from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'

import { loadLetters } from '../atoms/letters'
import { Button } from '../molecules/Button'
import { Heading, wholeOf } from '../molecules/Heading'
import type { SiteLink } from '../molecules/Links'
import { Header } from '../organisms/Header'

// An address that has nothing, or a page that failed. In its text, [{name}] is the link to the first page.
export function Lost(props: {
  labels: Pick<Dictionary, 'languages' | 'links'>
  language: Language
  links: SiteLink[]
  name: string
  words: { retry?: string; text: string; title: string }
  onRetry?: () => void
}) {
  const { labels, language, links, name, onRetry, words } = props
  loadLetters(language)
  const [before, after] = words.text.split('[{name}]')
  return (
    <div className="text">
      <Header language={language} links={links} name={name} words={labels} />
      <main className="sheet">
        <Heading>{words.title}</Heading>
        <p>
          <span className={wholeOf(words.text)}>
            {before}
            {after !== undefined && (
              <>
                <a href={toAddress(language, '/')}>{name}</a>
                {after}
              </>
            )}
          </span>
        </p>
        {onRetry && <Button onClick={onRetry}>{words.retry}</Button>}
      </main>
    </div>
  )
}
