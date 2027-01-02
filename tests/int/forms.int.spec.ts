import config from '@payload-config'
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { dayOf } from '@/collections/Forms'
import { cleanup } from '@/data/cleanup'
import { send } from '@/data/send'
import type { Form } from '@/payload-types'

let payload: Payload

const trusted = { depth: 0, fallbackLocale: false, locale: 'en', overrideAccess: true } as const
const DAY = 24 * 60 * 60 * 1000
const MARK = 'forms-test'
const SENDER = '203.0.113.7'

const options = ['one', 'two', 'three'].map((value) => ({ label: value.toUpperCase(), value }))
const fields = [
  { blockType: 'radio', name: 'single', label: 'Single', options },
  { blockType: 'checkboxes', name: 'several', label: 'Several', help: 'More than one.', options },
  { blockType: 'textarea', name: 'text', label: 'Text' },
  { blockType: 'range', name: 'step', label: 'Step', options },
] as Form['fields']

const make = (data: Partial<Form>) =>
  payload.create({
    collection: 'forms',
    data: { title: MARK, fields, ...data } as Form,
    ...trusted,
  })

const answersOf = async ({ id }: Form) =>
  (
    await payload.find({
      collection: 'form-submissions',
      where: { form: { equals: id } },
      sort: 'day',
      ...trusted,
    })
  ).docs

const fill = (form: Form, values: Record<string, unknown>, more = {}) =>
  send({
    form: form.id,
    lang: 'de',
    values,
    trap: '',
    waited: 5000,
    sender: SENDER,
    ...more,
  })

const senders = async () => (await payload.count({ collection: 'senders', ...trusted })).totalDocs

const clean = async () => {
  const { docs } = await payload.find({
    collection: 'forms',
    pagination: false,
    where: { title: { equals: MARK } },
    ...trusted,
  })
  const ids = docs.map(({ id }) => id)
  await payload.delete({ collection: 'form-submissions', where: { form: { in: ids } }, ...trusted })
  await payload.delete({ collection: 'forms', where: { id: { in: ids } }, ...trusted })
  await payload.delete({ collection: 'senders', where: { id: { exists: true } }, ...trusted })
}

beforeAll(async () => {
  payload = await getPayload({ config })
  await clean()
})

afterAll(clean)

describe('an answer', () => {
  // Site names an address, so that only the form decides whether a mail goes out.
  const watched = () => {
    vi.spyOn(payload, 'findGlobal').mockResolvedValue({ email: 'owner@example.test' } as never)
    return vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
  }
  afterEach(() => vi.restoreAllMocks())

  it('to an anonymous form holds the form, the language, the day and what was typed, and nothing else', async () => {
    const mail = watched()
    const form = await make({ anonymous: true })
    const before = await senders()
    expect(
      await fill(form, { single: 'two', several: ['three', 'one'], text: ' Hi ', step: 'one' }),
    ).toEqual({
      ok: true,
    })
    const [answer, ...others] = await answersOf(form)
    expect(others).toEqual([])
    const { id, submissionData, ...rest } = answer
    expect(id).toBeTypeOf('number')
    expect(rest).toEqual({ form: form.id, language: 'de', day: dayOf(Date.now()) })
    expect(submissionData?.map(({ field, value }) => [field, value])).toEqual([
      ['single', 'two'],
      ['several', 'one, three'],
      ['text', 'Hi'],
      ['step', 'one'],
    ])
    // An id that Payload makes begins with the second it was made, which rows made together share.
    expect(new Set(submissionData?.map((row) => row.id?.slice(0, 8))).size).toBe(4)
    expect(await senders()).toBe(before)
    expect(mail).not.toHaveBeenCalled()
  })

  it('to another form is mailed, and its sender counts against the limit', async () => {
    const mail = watched()
    const form = await make({})
    const before = await senders()
    expect(await fill(form, { text: 'Hi' })).toEqual({ ok: true })
    expect(await senders()).toBe(before + 1)
    expect(mail).toHaveBeenCalledOnce()
  })

  it('is not kept when it is empty, too quick, caught in the trap or not among the options', async () => {
    const form = await make({ anonymous: true })
    expect(await fill(form, { text: '  ', several: [] })).toEqual({ ok: false, empty: true })
    expect(await fill(form, { single: 'four', step: '1' })).toEqual({ ok: false, empty: true })
    expect(await fill(form, { text: 'Hi' }, { waited: 100 })).toEqual({ ok: true })
    expect(await fill(form, { text: 'Hi' }, { trap: 'x' })).toEqual({ ok: true })
    expect(await answersOf(form)).toEqual([])
  })
})

describe('a form', () => {
  it('that is anonymous asks for no email address', async () => {
    const email = [{ blockType: 'email', name: 'mail', label: 'Mail' }] as Form['fields']
    await expect(make({ anonymous: true, fields: email })).rejects.toThrow(/Anonymous/i)
    const form = await make({ fields: email })
    await expect(
      payload.update({ collection: 'forms', id: form.id, data: { anonymous: true }, ...trusted }),
    ).rejects.toThrow(/Anonymous/i)
  })

  it('takes its help in every language and its rows from English', async () => {
    const form = await make({})
    const write = (rows: unknown) =>
      payload.update({
        collection: 'forms',
        id: form.id,
        data: { fields: rows } as Partial<Form>,
        ...trusted,
        locale: 'de',
      })
    const german = fields!.map((field) => ({ ...field, help: `Hilfe ${field.name}` }))
    const { fields: written } = await write(german)
    expect(written?.map((field) => field.help)).toEqual(german.map(({ help }) => help))
    const { fields: english } = await payload.findByID({
      collection: 'forms',
      id: form.id,
      ...trusted,
    })
    expect(english?.map((field) => field.help ?? null)).toEqual([
      null,
      'More than one.',
      null,
      null,
    ])
    await expect(write(german.slice(1))).rejects.toThrow()
  })
})

it('the cleanup keeps answers as many days as their form says', async () => {
  const keep = async (data: Partial<Form>, ages: number[]) => {
    const form = await make(data)
    for (const age of ages)
      await payload.create({
        collection: 'form-submissions',
        data: {
          form: form.id,
          language: 'en',
          day: dayOf(Date.now() - age * DAY),
          submissionData: [{ field: 'text', value: String(age) }],
        },
        ...trusted,
      })
    return form
  }
  const ages = [0, 7, 8, 90, 91, 4000]
  const week = await keep({ anonymous: true, keepDays: 7 }, ages)
  const ever = await keep({ anonymous: true }, ages)
  const usual = await keep({}, ages)
  await cleanup({ payload } as PayloadRequest)
  const left = async (form: Form) =>
    (await answersOf(form))
      .map(({ submissionData }) => Number(submissionData?.[0].value))
      .sort((a, b) => a - b)
  expect(await left(week)).toEqual([0, 7])
  expect(await left(ever)).toEqual(ages)
  expect(await left(usual)).toEqual([0, 7, 8, 90])
})
