import { answersOf } from '@/data/answers'
import { opens } from '@/sheet'

const closed = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

// The answers of an anonymous form as a table, for the spreadsheet that knows its address.
export async function GET(_: Request, { params }: RouteContext<'/answers/[form]/[key]'>) {
  const { form, key } = await params
  const table = opens(form, key) ? await answersOf(Number(form)) : null
  return table === null
    ? new Response(null, { headers: closed, status: 404 })
    : new Response(table, { headers: { ...closed, 'Content-Type': 'text/csv; charset=utf-8' } })
}
