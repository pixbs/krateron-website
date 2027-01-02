import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'

import { rowsOf } from '@/collections/Forms'
import { languages } from '@/i18n/address'

const cell = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`

// The newest answer first, a column for each field of the form. Only an anonymous form has such a table, since whoever
// has its address reads it.
export async function answersOf(id: number): Promise<null | string> {
  const payload = await getPayload({ config })
  const read = {
    depth: 0,
    fallbackLocale: false,
    locale: languages[0],
    // The key in the address stands for the admin, who alone is shown it.
    overrideAccess: true,
  } as const
  const form = await payload
    .findByID({ collection: 'forms', disableErrors: true, id, ...read })
    .catch(() => null)
  if (!form?.anonymous) return null
  const { docs } = await payload.find({
    collection: 'form-submissions',
    pagination: false,
    sort: '-id',
    where: { form: { equals: id } },
    ...read,
  })
  const columns = ['day', 'language', ...(form.fields ?? []).map(({ name }) => name)]
  const rows = rowsOf(
    docs.map((answer) => ({ ...answer, form })),
    true,
  ).map((row) => columns.map((name) => cell((row as Record<string, unknown>)[name])))
  return [columns.map(cell), ...rows].map((row) => row.join(',')).join('\r\n')
}
