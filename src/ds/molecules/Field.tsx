import { useId } from 'react'

import type { FormField } from '@/blocks/form/view'

import { Range } from './FieldRange'

// One field of a form under its label and its line of help. A choice whose options are all seen is a group of them.
export function Field(props: { field: FormField; fault?: string; choose: string }) {
  const { field, fault } = props
  const id = useId()
  const help = field.help && (
    <span className="field__help" id={`${id}-help`}>
      {field.help}
    </span>
  )
  const said = fault && (
    <span className="field__fault" id={`${id}-fault`}>
      {fault}
    </span>
  )
  const frame = {
    className: 'field',
    'data-fault': Boolean(fault) || undefined,
    'data-half': field.half || undefined,
  }
  const described = {
    'aria-describedby':
      [help && `${id}-help`, said && `${id}-fault`].filter(Boolean).join(' ') || undefined,
  }

  if (field.kind === 'radio' || field.kind === 'checkboxes') {
    const one = field.kind === 'radio'
    return (
      <fieldset
        {...frame}
        {...described}
        {...(one && {
          'aria-invalid': Boolean(fault) || undefined,
          'aria-required': field.required || undefined,
          role: 'radiogroup',
        })}
      >
        <legend>{field.label}</legend>
        {help}
        {field.options.map(({ label, value }) => (
          <label className="choice" key={value}>
            <input name={field.name} type={one ? 'radio' : 'checkbox'} value={value} />
            {label}
          </label>
        ))}
        {said}
      </fieldset>
    )
  }

  const shared = {
    ...described,
    'aria-invalid': Boolean(fault) || undefined,
    id,
    name: field.name,
    required: field.required,
  }
  if (field.kind === 'checkbox')
    return (
      <div {...frame}>
        <label className="choice">
          <input {...shared} type="checkbox" />
          {field.label}
        </label>
        {help}
        {said}
      </div>
    )
  return (
    <div {...frame}>
      <label htmlFor={id}>{field.label}</label>
      {help}
      {field.kind === 'textarea' ? (
        <textarea {...shared} rows={3} />
      ) : field.kind === 'select' ? (
        <select {...shared} defaultValue="">
          <option value="">{props.choose}</option>
          {field.options.map(({ label, value }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      ) : field.kind === 'range' ? (
        // A slider knows no `required`.
        <Range {...shared} choose={props.choose} options={field.options} required={undefined} />
      ) : (
        <input
          {...shared}
          autoComplete={field.kind === 'email' ? 'email' : undefined}
          type={field.kind}
        />
      )}
      {said}
    </div>
  )
}
