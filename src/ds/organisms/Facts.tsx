import type { Language } from '@/i18n/address'
import type { FactsBlock } from '@/payload-types'

import { wholeOf } from '../molecules/Heading'
import { RichText } from './RichText'

// Names, each with what there is to say about it.
export const Facts = (props: { items: FactsBlock['items']; language: Language }) => (
  <dl className="facts">
    {props.items.map(({ id, name, text }) => (
      <div key={id}>
        <dt className={wholeOf(name)}>{name}</dt>
        <dd>
          <RichText data={text} language={props.language} />
        </dd>
      </div>
    ))}
  </dl>
)
