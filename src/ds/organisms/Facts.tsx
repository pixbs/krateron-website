import type { Language } from '@/i18n/address'
import type { FactsBlock } from '@/payload-types'

import { RichText } from './RichText'

// Names, each with what there is to say about it.
export const Facts = (props: { items: FactsBlock['items']; language: Language }) => (
  <dl>
    {props.items.map(({ id, name, text }) => (
      <div key={id}>
        <dt>{name}</dt>
        <dd>
          <RichText data={text} language={props.language} />
        </dd>
      </div>
    ))}
  </dl>
)
