import type { Form } from '@/payload-types'

type Base = { name: string; label: string; help: string | null; required: boolean; half: boolean }

// What the form organism draws for each field of the form builder.
export type FormField =
  | (Base & { kind: 'text' | 'email' | 'textarea' | 'checkbox' })
  | (Base & {
      kind: 'select' | 'radio' | 'range' | 'checkboxes'
      options: { label: string; value: string }[]
    })

// Only what the browser needs of a form goes to it.
export const formFields = (form: Form): FormField[] =>
  (form.fields ?? []).map((field) => {
    const base = {
      name: field.name,
      label: field.label || field.name,
      help: field.help || null,
      required: Boolean(field.required),
      // Two fields of half a width share a row.
      half: field.width === 50,
    }
    switch (field.blockType) {
      case 'select':
      case 'radio':
      case 'range':
      case 'checkboxes':
        return {
          ...base,
          kind: field.blockType,
          options: (field.options ?? []).map(({ label, value }) => ({ label, value })),
        }
      default:
        return { ...base, kind: field.blockType }
    }
  })
