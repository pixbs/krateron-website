import { createHmac, timingSafeEqual } from 'node:crypto'

// The key in the address of a form's answers as a table, or null where the feature is off.
const keyOf = (form: number | string) =>
  process.env.SHEET_SECRET
    ? createHmac('sha256', process.env.SHEET_SECRET).update(`answers:${form}`).digest('hex')
    : null

export function opens(form: string, key: string): boolean {
  const own = keyOf(form)
  return Boolean(
    own && own.length === key.length && timingSafeEqual(Buffer.from(own), Buffer.from(key)),
  )
}

// What Google Sheets is given to show the answers of a form: it fetches the table about once an hour.
export function formulaOf(form: number | string, origin: string): null | string {
  const key = keyOf(form)
  return key && `=IMPORTDATA("${new URL(`/answers/${form}/${key}`, origin).href}")`
}
