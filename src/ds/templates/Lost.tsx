import { Heading, wholeOf } from '../molecules/Heading'

// An address that has nothing, or a page that failed. In its text, [{name}] is the link to the first page.
export function Lost(props: {
  home: string
  name: string
  words: { retry?: string; text: string; title: string }
  onRetry?: () => void
}) {
  const { home, name, onRetry, words } = props
  const [before, after] = words.text.split('[{name}]')
  return (
    <div className="text">
      <header>
        <a href={home} translate="no">
          {name}
        </a>
      </header>
      <main>
        <Heading>{words.title}</Heading>
        <p>
          <span className={wholeOf(words.text)}>
            {before}
            {after !== undefined && (
              <>
                <a href={home}>{name}</a>
                {after}
              </>
            )}
          </span>
        </p>
        {onRetry && (
          <p>
            <button onClick={onRetry} type="button">
              {words.retry}
            </button>
          </p>
        )}
      </main>
    </div>
  )
}
