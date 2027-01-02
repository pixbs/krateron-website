'use client'

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'

import type { FormField } from '@/blocks/form/view'
import { type Language, tagOf } from '@/i18n/address'
import type { Dictionary } from '@/i18n/en'

import { Button } from '../molecules/Button'
import { Field } from '../molecules/Field'

export type FormWords = Dictionary['form']

type Wrong = { missing: string[]; invalid: string[] }
const fine: Wrong = { missing: [], invalid: [] }

// A box alone is ticked or not, several of them are a list, a slider holds the number of its step, and all else is a
// text.
const valueOf = (data: FormData, field: FormField) => {
  const value = data.get(field.name)
  switch (field.kind) {
    case 'checkbox':
      return value === 'on'
    case 'checkboxes':
      return data.getAll(field.name)
    case 'range':
      return field.options[Number(value) - 1]?.value ?? ''
    default:
      return String(value ?? '')
  }
}

// The fields of the form builder in their order. The server checks them, and what was typed stays until it is sent.
// Once it is sent, the answer takes the place of the form.
export function Form(props: {
  form: number
  fields: FormField[]
  submit: string | null
  // What is read before the form is filled in, and no longer once it is sent.
  intro?: ReactNode
  // The form's own words once it is sent, in place of the site's.
  thanks?: ReactNode
  language: Language
  words: FormWords
  privacy?: ReactNode
  children?: ReactNode
}) {
  const { fields, words } = props
  const [state, setState] = useState<'idle' | 'sending' | 'empty' | 'limited' | 'failed' | 'sent'>(
    'idle',
  )
  const [wrong, setWrong] = useState(fine)
  const opened = useRef(0)
  const form = useRef<HTMLFormElement>(null)
  const trap = useRef<HTMLInputElement>(null)
  const answer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    opened.current = performance.now()
  }, [])

  // Focus goes to the answer: the first field at fault, or the words that take the form's place.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[data-fault] :is(input, textarea, select)')?.focus()
  }, [wrong])
  useEffect(() => {
    if (state === 'sent') answer.current?.focus()
  }, [state])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state === 'sending') return
    const data = new FormData(event.currentTarget)
    setState('sending')
    setWrong(fine)
    try {
      const response = await fetch('/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: props.form,
          lang: props.language,
          values: Object.fromEntries(fields.map((field) => [field.name, valueOf(data, field)])),
          // Not by its name, which a field of the form may have too.
          trap: trap.current?.value,
          waited: performance.now() - opened.current,
        }),
      })
      if (response.ok) return setState('sent')
      if (response.status === 422) {
        const { empty, missing, invalid } = (await response.json()) as Wrong & { empty?: true }
        if (empty) return setState('empty')
        setWrong({ missing, invalid })
        return setState('idle')
      }
      setState(response.status === 429 ? 'limited' : 'failed')
    } catch {
      setState('failed')
    }
  }

  const labels = fields.filter(({ name }) => wrong.missing.includes(name)).map(({ label }) => label)
  const list = new Intl.ListFormat(tagOf(props.language), { type: 'conjunction' }).format(labels)
  const status =
    state === 'idle'
      ? [
          labels.length > 0 && words.missing.replace('{list}', list),
          wrong.invalid.length > 0 && words.address,
        ]
          .filter(Boolean)
          .join(' ')
      : state === 'sent'
        ? ''
        : words[state]

  const sending = state === 'sending'

  return (
    <>
      {state !== 'sent' && props.intro}
      {state !== 'sent' && (
        <form
          className="form"
          noValidate
          onChange={() => state === 'empty' && setState('idle')}
          onSubmit={onSubmit}
          ref={form}
        >
          {fields.map((field) => (
            <Field
              choose={words.choose}
              fault={
                wrong.missing.includes(field.name)
                  ? words.required
                  : wrong.invalid.includes(field.name)
                    ? words.incomplete
                    : undefined
              }
              field={field}
              key={field.name}
            />
          ))}
          {/* Only a machine fills what nobody sees. */}
          <input
            aria-hidden
            autoComplete="off"
            className="form__trap"
            name="website"
            ref={trap}
            tabIndex={-1}
            type="text"
          />
          <div className="form__foot">
            <Button aria-disabled={sending} type="submit">
              {props.submit || words.send}
            </Button>
            {props.privacy}
            {props.children}
          </div>
        </form>
      )}
      {/* Once sent, focus reads the answer, so it is not said a second time. */}
      <div className="form__status" role={state === 'sent' ? undefined : 'status'}>
        {state === 'sent' ? (
          <div className="done" ref={answer} tabIndex={-1}>
            {props.thanks ?? (
              <>
                <h2>{words.sentTitle}</h2>
                <p>{words.sent}</p>
              </>
            )}
          </div>
        ) : (
          status && <p>{status}</p>
        )}
      </div>
      {state === 'sent' && props.children}
    </>
  )
}
