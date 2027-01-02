import config from '@payload-config'
import { getPayload } from 'payload'
import { expect, it, vi } from 'vitest'

import { GET } from '@/app/(frontend)/answers/[form]/[key]/route'
import { formulaOf } from '@/sheet'

vi.stubEnv('SHEET_SECRET', 'a secret for this test')

const own = { depth: 0, fallbackLocale: false, locale: 'en', overrideAccess: true } as const
const ask = (path: string) => {
  const [form, key] = path.split('/')
  return GET(new Request('http://localhost'), { params: Promise.resolve({ form, key }) })
}
const pathOf = (form: number) => formulaOf(form, 'http://localhost')!.match(/answers\/(.+)"/)![1]

it('gives the answers of an anonymous form to whoever has its address, and to nobody else', async () => {
  const payload = await getPayload({ config })
  const make = (anonymous: boolean) =>
    payload.create({
      collection: 'forms',
      data: {
        title: 'A form',
        anonymous,
        fields: [{ blockType: 'text', name: 'said', label: 'Said' }],
      },
      ...own,
    })
  const [form, open] = [await make(true), await make(false)]
  for (const value of ['First, "quoted"', '=1+1'])
    await payload.create({
      collection: 'form-submissions',
      data: {
        form: form.id,
        language: 'ja',
        day: '2027-01-02T12:00:00.000Z',
        submissionData: [{ field: 'said', value }],
      },
      ...own,
    })

  const answer = await ask(pathOf(form.id))
  expect(answer.headers.get('x-robots-tag')).toContain('noindex')
  expect(await answer.text()).toBe(
    [
      '"day","language","said"',
      '"2027-01-02","ja","\'=1+1"',
      '"2027-01-02","ja","First, ""quoted"""',
    ].join('\r\n'),
  )
  expect((await ask(`${form.id}/${'0'.repeat(64)}`)).status).toBe(404)
  expect((await ask(`${open.id}/${pathOf(form.id).split('/')[1]}`)).status).toBe(404)
  // A form whose senders can be known has no such table, not even with its right key.
  expect((await ask(pathOf(open.id))).status).toBe(404)
  for (const { id } of [form, open]) {
    await payload.delete({
      collection: 'form-submissions',
      where: { form: { equals: id } },
      ...own,
    })
    await payload.delete({ collection: 'forms', id, ...own })
  }
})
