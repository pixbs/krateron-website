import type { Language } from '@/i18n/address'
import type { TextBlock } from '@/payload-types'

import { RichText } from '../organisms/RichText'

// Running text, whose parts stand in the sheet one under the other.
export function Text({ language, section }: { language: Language; section: TextBlock }) {
  const { anchor, body, heading, note } = section
  return (
    <>
      {heading && <h2 id={anchor ?? undefined}>{heading}</h2>}
      {note && (
        <p className="aside" id={heading ? undefined : (anchor ?? undefined)}>
          {note}
        </p>
      )}
      {/* A draft may have no text yet. */}
      {body && <RichText data={body} language={language} />}
    </>
  )
}
