import { hasText } from '@payloadcms/richtext-lexical/shared'

import { formFields } from '@/blocks/form/view'
import type { Language } from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'
import type { FormBlock } from '@/payload-types'

import { Form as Fields } from '../organisms/Form'
import { RichText } from '../organisms/RichText'

// A form under its heading and a text, whose every line is a paragraph.
export function Form(props: { language: Language; section: FormBlock; words: Dictionary['form'] }) {
  const { anchor, form, heading, text } = props.section
  // A form that was deleted leaves its bare id.
  if (typeof form !== 'object' || !form) return null
  const thanks = form.confirmationMessage
  return (
    <>
      {heading && <h2 id={anchor ?? undefined}>{heading}</h2>}
      <Fields
        fields={formFields(form)}
        form={form.id}
        intro={text
          ?.split('\n')
          .filter(Boolean)
          .map((line, at) => (
            <p key={at}>{line}</p>
          ))}
        language={props.language}
        submit={form.submitButtonLabel || null}
        thanks={
          thanks && hasText(thanks) ? (
            <RichText data={thanks} language={props.language} />
          ) : undefined
        }
        words={props.words}
      />
    </>
  )
}
