import { fields as blocks } from '@payloadcms/plugin-form-builder'
import type { FieldConfig, PluginConfig } from '@payloadcms/plugin-form-builder/types'
import type {
  ExportBeforeHook,
  ImportExportPluginConfig,
} from '@payloadcms/plugin-import-export/types'
import {
  HeadingFeature,
  InlineToolbarFeature,
  lexicalEditor,
  ParagraphFeature,
} from '@payloadcms/richtext-lexical'
import { type Block, type CollectionBeforeValidateHook, type Field, ValidationError } from 'payload'

import { isAdmin, isSite, signedIn, signedInOrSite } from '@/access'
import { origin } from '@/i18n/address'
import type { Form, FormSubmission } from '@/payload-types'
import { revalidateChange, revalidateDelete } from '@/hooks/revalidate'
import { forAgents } from '@/mcp'
import { formulaOf } from '@/sheet'

// An answer takes the place of every form and Site's address gets the mail, so a form has no say in these.
const owned = ['confirmationType', 'redirect', 'emails']

// How long an answer is kept on a form that says nothing of it and is not anonymous.
export const KEEP_DAYS = 90

// An answer carries the day alone, in UTC and always at noon, so that it is the same day in every time zone.
export const dayOf = (time: number) => `${new Date(time).toISOString().slice(0, 10)}T12:00:00.000Z`

const help: Field = {
  name: 'help',
  type: 'text',
  localized: true,
  admin: { description: 'A line under the label. Empty: none.' },
}

// The plugin's own block, with a line of help after its name and label.
const helped = (slug: 'checkbox' | 'email' | 'radio' | 'select' | 'text' | 'textarea') => {
  const [names, ...rest] = (blocks[slug] as Block).fields
  return { fields: [names, help, ...rest] } as FieldConfig
}

// The plugin has no choice of several and no slider: its email's name, label, width and required with the options of its
// radio.
const [names, ...rest] = (blocks.email as Block).fields
const options = (blocks.radio as Block).fields.find(
  (one) => 'name' in one && one.name === 'options',
)
const checkboxes: Block = {
  slug: 'checkboxes',
  labels: { singular: 'Checkboxes', plural: 'Checkboxes' },
  fields: [names, help, ...rest, { ...options, label: 'Checkbox Options' } as Field],
}
const range: Block = {
  slug: 'range',
  labels: { singular: 'Range', plural: 'Ranges' },
  fields: [
    names,
    help,
    ...rest,
    { ...options, label: 'Range Steps', required: true, minRows: 2, maxRows: 10 } as Field,
  ],
}

type Row = NonNullable<Form['fields']>[number]
type Words = { label?: string; help?: string; defaultValue?: unknown }
type Option = { id?: null | string; value: string }
const optionsOf = (row: Row): Option[] => ('options' in row && row.options) || []
const shape = (rows: Row[]) =>
  JSON.stringify(rows.map((row) => [row.blockType, row.name, optionsOf(row).map((o) => o.value)]))

// A row whose id is not one of those it may have keeps the one of the same name; the hooks of its fields, which run
// before this one, give a row sent without an id a new one.
const keep = <T extends { id?: null | string }>(
  row: T,
  ids: (null | string | undefined)[],
  id?: null | string,
) => {
  if (id && !ids.includes(row.id)) row.id = id
}

// The rows are shared by the languages and only their words are not, so a row sent without its id would replace the
// row of every language: it takes the id of the row of its name, and only English may change which rows there are.
const keepRows: CollectionBeforeValidateHook<Form> = ({ data, originalDoc, req }) => {
  const before = originalDoc?.fields
  if (!data?.fields || !before) return data
  const { localization } = req.payload.config
  const other = localization && req.locale !== localization.defaultLocale
  const refuse = (message: string) => {
    throw new ValidationError({ collection: 'forms', errors: [{ path: 'fields', message }] })
  }
  const names = data.fields.map(({ name }) => name)
  if (new Set(names).size < names.length) refuse('Each field of a form needs a name of its own.')
  if (other && shape(data.fields) !== shape(before))
    refuse(
      `In ${req.locale}, send the same fields with the same names and option values, in the same order, and change only their words. Add, remove or reorder fields in English.`,
    )
  for (const [at, sent] of data.fields.entries()) {
    let row = sent
    const same = before.find((one) => one.blockType === row.blockType && one.name === row.name)
    if (!same) continue
    // Outside English only the words change, so what a write leaves out keeps the value every language shares.
    if (other) {
      const { label, help, defaultValue } = row as Words
      const options = optionsOf(row)
      data.fields[at] = row = { ...same, label, help, defaultValue } as Row
      if (options.length)
        Object.assign(row, {
          options: optionsOf(same).map((one, n) => ({
            ...one,
            label: (options[n] as { label?: string }).label,
          })),
        })
    }
    keep(
      row,
      before.map(({ id }) => id),
      same.id,
    )
    const options = optionsOf(same)
    for (const option of optionsOf(row))
      keep(
        option,
        options.map(({ id }) => id),
        options.find(({ value }) => value === option.value)?.id,
      )
  }
  return data
}

// What nobody can be told by has no place for an address.
const noAddress: CollectionBeforeValidateHook<Form> = ({ data, originalDoc }) => {
  const { anonymous, fields } = { ...originalDoc, ...data }
  if (anonymous && fields?.some(({ blockType }) => blockType === 'email'))
    throw new ValidationError({
      collection: 'forms',
      errors: [{ path: 'anonymous', message: 'An anonymous form asks for no email address.' }],
    })
  return data
}

// One row for each answer with a column for each field, and not one for each place in the list of what was typed. A
// spreadsheet would run a text that starts as a formula, so in its file such a text starts with an apostrophe.
export function rowsOf(answers: FormSubmission[], csv: boolean) {
  const safe = (value: string) => (csv && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value)
  // A field may have the name of one of the first three columns.
  const column = (name: string) =>
    ['form', 'language', 'day'].includes(name) ? `${name} (field)` : name
  const columns = answers.flatMap(({ form }) =>
    form && typeof form === 'object' ? (form.fields ?? []).map(({ name }) => column(name)) : [],
  )
  return answers.map(({ day, form, language, submissionData }) => ({
    form: form && typeof form === 'object' ? safe(form.title) : form,
    language,
    day: day?.slice(0, 10),
    ...Object.fromEntries(columns.map((name) => [name, ''])),
    ...Object.fromEntries(
      (submissionData ?? []).map(({ field, value }) => [column(field), safe(value)]),
    ),
  }))
}

const asTable: ExportBeforeHook = ({ format, originalData }) =>
  rowsOf(originalData as FormSubmission[], format === 'csv')

// Payload's own export, for answers alone. A file is only downloaded: one kept here would outlive the days of its form.
export const answers: ImportExportPluginConfig = {
  collections: [
    {
      slug: 'form-submissions',
      // The columns are those of the first batch, so one batch holds all.
      export: { batchSize: 10_000, disableSave: true, hooks: { before: asTable } },
      import: false,
    },
  ],
  overrideExportCollection: ({ collection }) => ({
    ...collection,
    // Without the right to create, the settings of an export are locked, a download's too.
    access: { create: isAdmin, read: isAdmin, update: () => false, delete: isAdmin },
    admin: { ...collection.admin, hidden: true },
  }),
  overrideImportCollection: ({ collection }) => ({
    ...collection,
    access: { create: () => false, read: () => false, update: () => false, delete: () => false },
    admin: { ...collection.admin, hidden: true },
  }),
}

export const forms: PluginConfig = {
  // Each field the form organism draws.
  fields: {
    text: helped('text'),
    email: helped('email'),
    textarea: helped('textarea'),
    select: helped('select'),
    checkbox: helped('checkbox'),
    radio: helped('radio'),
    checkboxes: checkboxes as FieldConfig,
    range: range as FieldConfig,
    number: false,
    date: false,
    message: false,
    country: false,
    state: false,
    payment: false,
    upload: false,
  },
  formOverrides: {
    access: { read: signedInOrSite, create: signedIn, update: signedIn, delete: signedIn },
    admin: { group: 'Content' },
    authorship: false,
    hooks: {
      afterChange: [revalidateChange],
      afterDelete: [revalidateDelete],
      beforeValidate: [keepRows, noAddress],
    },
    llmInstructions: forAgents(
      'Forms',
      '',
      '- A form holds its title, which only the admin shows and which is the same in every language, its fields, submitButtonLabel, the words on its button, and confirmationMessage, the thanks after a send: a heading (tag h2) and paragraphs. Without it the site’s own words stand there.',
      '- The fields drawn are text, email, textarea, select (one of a list), radio (one of several, all seen), range (one of 2 to 10 steps in an order, as a slider: from very good to very bad), checkbox (one box) and checkboxes (several of several).',
      '- help is a line under a field’s label, per language. An option’s value is what is kept of an answer: short words in small letters, the same in every language, without a comma.',
      '- anonymous true keeps an answer with the form, the language and the day alone and mails nobody; such a form has no email field. keepDays is how many days answers are kept.',
      '- A field’s name is the key a message is sent under: small letters, the same in every language. Its label is a noun of one to three words, or a question.',
      '- width 50 sets a field beside the next one of width 50; without it a field takes the full width.',
    ),
    versions: false,
    fields: ({ defaultFields }) => [
      ...defaultFields
        .filter((field) => !('name' in field) || !owned.includes(field.name))
        .map((field) =>
          'name' in field && field.name === 'confirmationMessage'
            ? ({
                ...field,
                required: false,
                admin: { description: 'The thanks after a send. Empty: the words of the site.' },
                editor: lexicalEditor({
                  features: [
                    ParagraphFeature(),
                    HeadingFeature({ enabledHeadingSizes: ['h2'] }),
                    InlineToolbarFeature(),
                  ],
                }),
              } as Field)
            : field,
        ),
      {
        name: 'anonymous',
        type: 'checkbox',
        defaultValue: false,
        admin: {
          description:
            'Keeps an answer with the form, the language and the day alone: no time, no address, no sender, and no mail goes out.',
          position: 'sidebar',
        },
      },
      {
        name: 'keepDays',
        type: 'number',
        label: 'Days to keep answers',
        min: 1,
        admin: {
          description: `Older answers are deleted every night. Empty: after ${KEEP_DAYS} days, or never on an anonymous form.`,
          position: 'sidebar',
          step: 1,
        },
        validate: (value: null | number | undefined) =>
          value == null || (Number.isInteger(value) && value > 0) || 'A whole number of days.',
      },
      {
        name: 'sheet',
        type: 'text',
        label: 'For Google Sheets',
        virtual: true,
        access: { create: () => false, read: isAdmin, update: () => false },
        admin: {
          condition: (data) => Boolean(data.anonymous),
          description:
            'Put into the first cell of a sheet, it shows all answers and looks for new ones about once an hour. Whoever has it can read them.',
          position: 'sidebar',
          readOnly: true,
        },
        hooks: {
          afterRead: [
            ({ data }) => (data?.anonymous && data.id ? formulaOf(data.id, origin().href) : null),
          ],
        },
      },
    ],
  },
  formSubmissionOverrides: {
    // Written by the site's own code alone, read by the admin alone, and never changed.
    access: { create: isSite, read: isAdmin, update: () => false, delete: isAdmin },
    admin: {
      group: 'Records',
      // An export begins with the columns and the number of rows of the list.
      defaultColumns: ['form', 'language', 'day', 'submissionData'],
      pagination: { defaultLimit: 100 },
    },
    authorship: false,
    defaultSort: '-day',
    fields: ({ defaultFields: [form, ...rest] }) => [
      form,
      { name: 'language', type: 'text', required: true },
      {
        name: 'day',
        type: 'date',
        required: true,
        index: true,
        admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'yyyy-MM-dd' } },
      },
      ...rest,
    ],
    // No moment is kept, only the day.
    timestamps: false,
    versions: false,
  },
}
